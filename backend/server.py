from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import uuid
import logging
import bcrypt
import random
from jose import jwt 
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Literal
from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, status, BackgroundTasks
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr
from sendgrid import SendGridAPIClient
from sendgrid.helpers.mail import Mail

# --- Config ---
MONGO_URL = os.environ['MONGO_URL']
DB_NAME = os.environ['DB_NAME']
JWT_SECRET = os.environ['JWT_SECRET']
SENDGRID_API_KEY = os.environ.get('SENDGRID_API_KEY', '')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'noreply@mivolunteer.app')
JWT_ALG = "HS256"
ACCESS_TTL_MIN = 60 * 24 * 7  # 7 days for mobile convenience

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


def send_verification_email(to: str, name: str, code: str) -> bool:
    """Best-effort send. Always logs the code so dev/QA can verify without inbox."""
    logger.info(f"[VERIFICATION] {to} — code: {code}")
    if not SENDGRID_API_KEY:
        return False
    try:
        html = f"""
        <div style="font-family: -apple-system, sans-serif; max-width: 520px; margin: 0 auto; padding: 32px; background:#F5FAFE; border-radius: 16px;">
          <h1 style="color:#1B4A6F; margin:0 0 8px;">Welcome to MI Volunteer, {name}!</h1>
          <p style="color:#4A5965; font-size:16px;">Confirm your email to start tracking hours.</p>
          <div style="background:#FFFFFF; border-radius:12px; padding:24px; margin:24px 0; text-align:center;">
            <div style="color:#8392A0; font-size:12px; letter-spacing:1px;">YOUR CODE</div>
            <div style="font-size:40px; font-weight:900; letter-spacing:8px; color:#1B4A6F; margin-top:8px;">{code}</div>
          </div>
          <p style="color:#8392A0; font-size:13px;">This code expires in 30 minutes. If you didn't sign up, ignore this email.</p>
        </div>
        """
        msg = Mail(from_email=SENDER_EMAIL, to_emails=to, subject="Confirm your MI Volunteer account", html_content=html)
        sg = SendGridAPIClient(SENDGRID_API_KEY)
        resp = sg.send(msg)
        return resp.status_code in (200, 201, 202)
    except Exception as e:
        logger.warning(f"SendGrid send failed: {e}")
        return False

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

api = APIRouter(prefix="/api")



# --- Helpers ---
def hash_password(p: str) -> str:
    return bcrypt.hashpw(p.encode(), bcrypt.gensalt()).decode()


def verify_password(p: str, h: str) -> bool:
    try:
        return bcrypt.checkpw(p.encode(), h.encode())
    except Exception:
        return False


def create_token(user_id: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TTL_MIN),
        "iat": datetime.now(timezone.utc),
    }
    token = jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)
    if isinstance(token, bytes):
        token = token.decode("utf-8")
    return token


def clean(doc: dict) -> dict:
    if not doc:
        return doc
    doc = dict(doc)
    doc.pop("_id", None)
    doc.pop("password_hash", None)
    return doc


async def get_current_user(request: Request) -> dict:
    auth = request.headers.get("Authorization", "")
    if not auth.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = auth[7:]
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = await db.users.find_one({"id": payload["sub"]})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return clean(user)


async def require_volunteer(user: dict = Depends(get_current_user)) -> dict:
    if user["role"] != "volunteer":
        raise HTTPException(status_code=403, detail="Volunteers only")
    return user


async def require_nonprofit(user: dict = Depends(get_current_user)) -> dict:
    if user["role"] != "nonprofit":
        raise HTTPException(status_code=403, detail="Nonprofits only")
    return user


# --- Models ---
class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: str
    role: Literal["volunteer", "nonprofit"]
    city: Optional[str] = None
    county: Optional[str] = None
    org_name: Optional[str] = None
    org_description: Optional[str] = None


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class OpportunityIn(BaseModel):
    title: str
    description: str
    category: str
    city: str
    county: str
    address: Optional[str] = ""
    date: str
    start_time: str
    end_time: str
    volunteers_needed: int = 10
    image_url: Optional[str] = None


class HourLogIn(BaseModel):
    opportunity_id: str
    hours: float
    note: Optional[str] = ""


class FriendRequestIn(BaseModel):
    target_email: EmailStr


class InviteIn(BaseModel):
    opportunity_id: str
    target_email: EmailStr


# --- Auth ---
@api.post("/auth/register")
async def register(body: RegisterIn, background: BackgroundTasks):
    email = body.email.lower().strip()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": email,
        "password_hash": hash_password(body.password),
        "name": body.name,
        "role": body.role,
        "city": body.city or "",
        "county": body.county or "",
        "state": "Michigan",
        "total_hours": 0.0,
        "email_verified": False,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    if body.role == "nonprofit":
        user_doc["org_name"] = body.org_name or body.name
        user_doc["org_description"] = body.org_description or ""
    await db.users.insert_one(user_doc)
    # Generate verification code, store with 30-min expiry
    code = f"{random.randint(100000, 999999)}"
    await db.verification_codes.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "email": email,
        "code": code,
        "expires_at": (datetime.now(timezone.utc) + timedelta(minutes=30)).isoformat(),
        "used": False,
    })
    # Send email in background (non-blocking)
    background.add_task(send_verification_email, email, body.name, code)
    token = create_token(user_id, body.role)
    return {"token": token, "user": clean(user_doc), "needs_verification": True}


@api.post("/auth/verify")
async def verify_email(body: dict, user: dict = Depends(get_current_user)):
    code = str(body.get("code", "")).strip()
    if not code:
        raise HTTPException(status_code=400, detail="Code is required")
    record = await db.verification_codes.find_one({
        "user_id": user["id"], "code": code, "used": False,
    })
    if not record:
        raise HTTPException(status_code=400, detail="Invalid or expired code")
    expires_at = datetime.fromisoformat(record["expires_at"])
    if datetime.now(timezone.utc) > expires_at:
        raise HTTPException(status_code=400, detail="Code expired — resend a new one")
    await db.verification_codes.update_one({"id": record["id"]}, {"$set": {"used": True}})
    await db.users.update_one({"id": user["id"]}, {"$set": {"email_verified": True}})
    return {"ok": True}


@api.post("/auth/resend-code")
async def resend_code(background: BackgroundTasks, user: dict = Depends(get_current_user)):
    code = f"{random.randint(100000, 999999)}"
    await db.verification_codes.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "email": user["email"],
        "code": code,
        "expires_at": (datetime.now(timezone.utc) + timedelta(minutes=30)).isoformat(),
        "used": False,
    })
    background.add_task(send_verification_email, user["email"], user["name"], code)
    return {"ok": True}


@api.post("/auth/login")
async def login(body: LoginIn):
    try:
        email = body.email.lower().strip()
        user = await db.users.find_one({"email": email})
        password_hash = user.get("password_hash") if user else None
        if not user or not password_hash or not verify_password(body.password, password_hash):
            raise HTTPException(status_code=401, detail="Invalid email or password")
        token = create_token(user["id"], user["role"])
        return {"token": token, "user": clean(user)}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Login error: {type(e).__name__}: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error "+str(e))


@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return user


# --- Opportunities ---
@api.get("/opportunities")
async def list_opportunities(
    city: Optional[str] = None,
    county: Optional[str] = None,
    category: Optional[str] = None,
):
    q: dict = {}
    if city:
        q["city"] = city
    if county:
        q["county"] = county
    if category:
        q["category"] = category
    items = await db.opportunities.find(q).sort("date", 1).to_list(500)
    return [clean(i) for i in items]


@api.get("/opportunities/{opp_id}")
async def get_opportunity(opp_id: str):
    opp = await db.opportunities.find_one({"id": opp_id})
    if not opp:
        raise HTTPException(status_code=404, detail="Not found")
    signups = await db.signups.find({"opportunity_id": opp_id}).to_list(500)
    signup_users = []
    for s in signups:
        u = await db.users.find_one({"id": s["user_id"]})
        if u:
            signup_users.append({"id": u["id"], "name": u["name"], "city": u.get("city", "")})
    result = clean(opp)
    result["signups"] = signup_users
    return result


@api.post("/opportunities")
async def create_opportunity(body: OpportunityIn, user: dict = Depends(require_nonprofit)):
    opp = {
        "id": str(uuid.uuid4()),
        "nonprofit_id": user["id"],
        "nonprofit_name": user.get("org_name") or user["name"],
        "title": body.title,
        "description": body.description,
        "category": body.category,
        "city": body.city,
        "county": body.county,
        "address": body.address or "",
        "date": body.date,
        "start_time": body.start_time,
        "end_time": body.end_time,
        "volunteers_needed": body.volunteers_needed,
        "image_url": body.image_url or "",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.opportunities.insert_one(opp)
    return clean(opp)


@api.get("/opportunities/mine/list")
async def my_opportunities(user: dict = Depends(require_nonprofit)):
    items = await db.opportunities.find({"nonprofit_id": user["id"]}).sort("date", 1).to_list(500)
    return [clean(i) for i in items]


@api.delete("/opportunities/{opp_id}")
async def delete_opp(opp_id: str, user: dict = Depends(require_nonprofit)):
    opp = await db.opportunities.find_one({"id": opp_id})
    if not opp or opp["nonprofit_id"] != user["id"]:
        raise HTTPException(status_code=404, detail="Not found")
    await db.opportunities.delete_one({"id": opp_id})
    return {"ok": True}


# --- Signups / RSVP ---
@api.post("/opportunities/{opp_id}/signup")
async def signup_opp(opp_id: str, user: dict = Depends(require_volunteer)):
    opp = await db.opportunities.find_one({"id": opp_id})
    if not opp:
        raise HTTPException(status_code=404, detail="Opportunity not found")
    existing = await db.signups.find_one({"opportunity_id": opp_id, "user_id": user["id"]})
    if existing:
        return {"ok": True, "already": True}
    await db.signups.insert_one({
        "id": str(uuid.uuid4()),
        "opportunity_id": opp_id,
        "user_id": user["id"],
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    return {"ok": True}


@api.delete("/opportunities/{opp_id}/signup")
async def cancel_signup(opp_id: str, user: dict = Depends(require_volunteer)):
    await db.signups.delete_one({"opportunity_id": opp_id, "user_id": user["id"]})
    return {"ok": True}


@api.get("/my/signups")
async def my_signups(user: dict = Depends(require_volunteer)):
    signups = await db.signups.find({"user_id": user["id"]}).to_list(500)
    result = []
    for s in signups:
        opp = await db.opportunities.find_one({"id": s["opportunity_id"]})
        if opp:
            result.append(clean(opp))
    return result


# --- Co-Volunteer / Friends ---
@api.get("/friends")
async def list_friends(user: dict = Depends(require_volunteer)):
    rels = await db.friendships.find({
        "$or": [{"user_id": user["id"]}, {"target_id": user["id"]}],
        "status": "accepted",
    }).to_list(500)
    friend_ids = set()
    for r in rels:
        friend_ids.add(r["target_id"] if r["user_id"] == user["id"] else r["user_id"])
    friends = []
    for fid in friend_ids:
        u = await db.users.find_one({"id": fid})
        if u:
            friends.append({
                "id": u["id"], "name": u["name"], "email": u["email"],
                "city": u.get("city", ""), "total_hours": u.get("total_hours", 0.0)
            })
    return friends


@api.get("/friends/requests")
async def pending_requests(user: dict = Depends(require_volunteer)):
    rels = await db.friendships.find({"target_id": user["id"], "status": "pending"}).to_list(500)
    result = []
    for r in rels:
        u = await db.users.find_one({"id": r["user_id"]})
        if u:
            result.append({"request_id": r["id"], "from_id": u["id"], "from_name": u["name"], "from_email": u["email"]})
    return result


@api.post("/friends/request")
async def send_friend_request(body: FriendRequestIn, user: dict = Depends(require_volunteer)):
    target = await db.users.find_one({"email": body.target_email.lower().strip(), "role": "volunteer"})
    if not target:
        raise HTTPException(status_code=404, detail="No volunteer found with that email")
    if target["id"] == user["id"]:
        raise HTTPException(status_code=400, detail="Cannot friend yourself")
    existing = await db.friendships.find_one({
        "$or": [
            {"user_id": user["id"], "target_id": target["id"]},
            {"user_id": target["id"], "target_id": user["id"]},
        ]
    })
    if existing:
        raise HTTPException(status_code=400, detail="Friendship already exists")
    await db.friendships.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "target_id": target["id"],
        "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    return {"ok": True}


@api.post("/friends/accept/{request_id}")
async def accept_friend(request_id: str, user: dict = Depends(require_volunteer)):
    rel = await db.friendships.find_one({"id": request_id, "target_id": user["id"], "status": "pending"})
    if not rel:
        raise HTTPException(status_code=404, detail="Request not found")
    await db.friendships.update_one({"id": request_id}, {"$set": {"status": "accepted"}})
    return {"ok": True}


@api.get("/opportunities/{opp_id}/co-volunteers")
async def co_volunteers(opp_id: str, user: dict = Depends(require_volunteer)):
    rels = await db.friendships.find({
        "$or": [{"user_id": user["id"]}, {"target_id": user["id"]}],
        "status": "accepted",
    }).to_list(500)
    friend_ids = set()
    for r in rels:
        friend_ids.add(r["target_id"] if r["user_id"] == user["id"] else r["user_id"])
    if not friend_ids:
        return []
    signups = await db.signups.find({
        "opportunity_id": opp_id,
        "user_id": {"$in": list(friend_ids)},
    }).to_list(500)
    result = []
    for s in signups:
        u = await db.users.find_one({"id": s["user_id"]})
        if u:
            result.append({"id": u["id"], "name": u["name"]})
    return result


@api.post("/opportunities/{opp_id}/invite")
async def invite_friend(opp_id: str, body: InviteIn, user: dict = Depends(require_volunteer)):
    target = await db.users.find_one({"email": body.target_email.lower().strip(), "role": "volunteer"})
    if not target:
        raise HTTPException(status_code=404, detail="No volunteer found with that email")
    await db.invites.insert_one({
        "id": str(uuid.uuid4()),
        "opportunity_id": opp_id,
        "from_id": user["id"],
        "from_name": user["name"],
        "to_id": target["id"],
        "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    return {"ok": True}


@api.get("/my/invites")
async def my_invites(user: dict = Depends(require_volunteer)):
    invs = await db.invites.find({"to_id": user["id"], "status": "pending"}).to_list(500)
    result = []
    for iv in invs:
        opp = await db.opportunities.find_one({"id": iv["opportunity_id"]})
        if opp:
            result.append({
                "invite_id": iv["id"],
                "from_name": iv["from_name"],
                "opportunity": clean(opp),
            })
    return result


# --- Hours ---
@api.post("/hours/submit")
async def submit_hours(body: HourLogIn, user: dict = Depends(require_volunteer)):
    opp = await db.opportunities.find_one({"id": body.opportunity_id})
    if not opp:
        raise HTTPException(status_code=404, detail="Opportunity not found")
    log = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "user_name": user["name"],
        "opportunity_id": body.opportunity_id,
        "opportunity_title": opp["title"],
        "nonprofit_id": opp["nonprofit_id"],
        "hours": float(body.hours),
        "note": body.note or "",
        "status": "pending",
        "submitted_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.hour_logs.insert_one(log)
    return clean(log)


@api.get("/hours/mine")
async def my_hours(user: dict = Depends(require_volunteer)):
    logs = await db.hour_logs.find({"user_id": user["id"]}).sort("submitted_at", -1).to_list(500)
    return [clean(l) for l in logs]


@api.get("/hours/pending")
async def pending_hours(user: dict = Depends(require_nonprofit)):
    logs = await db.hour_logs.find({"nonprofit_id": user["id"], "status": "pending"}).sort("submitted_at", -1).to_list(500)
    return [clean(l) for l in logs]


@api.post("/hours/{log_id}/approve")
async def approve_hours(log_id: str, user: dict = Depends(require_nonprofit)):
    log = await db.hour_logs.find_one({"id": log_id, "nonprofit_id": user["id"]})
    if not log:
        raise HTTPException(status_code=404, detail="Not found")
    if log["status"] != "pending":
        raise HTTPException(status_code=400, detail="Already processed")
    await db.hour_logs.update_one({"id": log_id}, {"$set": {"status": "approved", "approved_at": datetime.now(timezone.utc).isoformat()}})
    await db.users.update_one({"id": log["user_id"]}, {"$inc": {"total_hours": log["hours"]}})
    return {"ok": True}


@api.post("/hours/{log_id}/reject")
async def reject_hours(log_id: str, user: dict = Depends(require_nonprofit)):
    log = await db.hour_logs.find_one({"id": log_id, "nonprofit_id": user["id"]})
    if not log:
        raise HTTPException(status_code=404, detail="Not found")
    if log["status"] != "pending":
        raise HTTPException(status_code=400, detail="Already processed")
    await db.hour_logs.update_one({"id": log_id}, {"$set": {"status": "rejected"}})
    return {"ok": True}


# --- Leaderboards ---
async def _leaderboard(filter_q: dict, limit: int = 50):
    users = await db.users.find({"role": "volunteer", **filter_q}).sort("total_hours", -1).limit(limit).to_list(limit)
    return [
        {
            "id": u["id"], "name": u["name"], "city": u.get("city", ""),
            "county": u.get("county", ""), "total_hours": round(u.get("total_hours", 0.0), 1),
        }
        for u in users
    ]


@api.get("/leaderboard/state")
async def lb_state():
    return await _leaderboard({})


@api.get("/leaderboard/city")
async def lb_city(user: dict = Depends(require_volunteer)):
    if not user.get("city"):
        return []
    return await _leaderboard({"city": user["city"]})


@api.get("/leaderboard/county")
async def lb_county(user: dict = Depends(require_volunteer)):
    if not user.get("county"):
        return []
    return await _leaderboard({"county": user["county"]})


@api.get("/leaderboard/friends")
async def lb_friends(user: dict = Depends(require_volunteer)):
    rels = await db.friendships.find({
        "$or": [{"user_id": user["id"]}, {"target_id": user["id"]}],
        "status": "accepted",
    }).to_list(500)
    friend_ids = set([user["id"]])
    for r in rels:
        friend_ids.add(r["target_id"] if r["user_id"] == user["id"] else r["user_id"])
    users = await db.users.find({"id": {"$in": list(friend_ids)}}).to_list(500)
    users.sort(key=lambda u: u.get("total_hours", 0.0), reverse=True)
    return [
        {"id": u["id"], "name": u["name"], "city": u.get("city", ""), "total_hours": round(u.get("total_hours", 0.0), 1)}
        for u in users
    ]


# --- Meta ---
@api.get("/meta/michigan")
async def mi_meta():
    return {
        "counties": [
            "Wayne", "Oakland", "Macomb", "Washtenaw", "Kent", "Genesee", "Ingham",
            "Ottawa", "Kalamazoo", "Saginaw", "Muskegon", "Livingston", "Jackson",
            "Berrien", "Monroe", "St. Clair", "Allegan", "Eaton", "Calhoun",
        ],
        "cities": [
            "Detroit", "Grand Rapids", "Warren", "Sterling Heights", "Ann Arbor",
            "Lansing", "Flint", "Dearborn", "Livonia", "Troy", "Westland",
            "Farmington Hills", "Kalamazoo", "Wyoming", "Southfield", "Rochester Hills",
            "Taylor", "Pontiac", "Saint Clair Shores", "Royal Oak", "Novi",
        ],
        "categories": ["Food", "Environment", "Education", "Animals", "Community", "Health", "Youth"],
    }


# --- Chat (Opportunity Thread) ---
class MessageIn(BaseModel):
    text: str = Field(min_length=1, max_length=2000)


async def _can_access_chat(opp_id: str, user: dict) -> dict:
    opp = await db.opportunities.find_one({"id": opp_id})
    if not opp:
        raise HTTPException(status_code=404, detail="Opportunity not found")
    if user["role"] == "nonprofit":
        if opp["nonprofit_id"] != user["id"]:
            raise HTTPException(status_code=403, detail="Only the hosting nonprofit can chat here")
    else:  # volunteer
        signed_up = await db.signups.find_one({"opportunity_id": opp_id, "user_id": user["id"]})
        if not signed_up:
            raise HTTPException(status_code=403, detail="Sign up first to join the chat")
    return opp


@api.get("/opportunities/{opp_id}/messages")
async def list_messages(opp_id: str, user: dict = Depends(get_current_user)):
    await _can_access_chat(opp_id, user)
    msgs = await db.messages.find({"opportunity_id": opp_id}).sort("created_at", 1).to_list(500)
    return [clean(m) for m in msgs]


@api.post("/opportunities/{opp_id}/messages")
async def post_message(opp_id: str, body: MessageIn, user: dict = Depends(get_current_user)):
    await _can_access_chat(opp_id, user)
    display_name = user.get("org_name") if user["role"] == "nonprofit" else user["name"]
    msg = {
        "id": str(uuid.uuid4()),
        "opportunity_id": opp_id,
        "user_id": user["id"],
        "user_name": display_name,
        "user_role": user["role"],
        "text": body.text.strip(),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.messages.insert_one(msg)
    return clean(msg)


# --- Streak (2-week rolling) ---
@api.get("/streak/mine")
async def my_streak(user: dict = Depends(require_volunteer)):
    """A streak unit = a 14-day window with at least 1 APPROVED hour log."""
    logs = await db.hour_logs.find({
        "user_id": user["id"], "status": "approved",
    }).to_list(1000)
    dates = []
    for l in logs:
        ts = l.get("approved_at") or l.get("submitted_at")
        if ts:
            try:
                dates.append(datetime.fromisoformat(ts))
            except Exception:
                pass
    if not dates:
        return {"streak": 0, "windows": [], "next_deadline": None}
    now = datetime.now(timezone.utc)
    streak = 0
    windows: list = []
    while True:
        window_end = now - timedelta(days=14 * streak)
        window_start = now - timedelta(days=14 * (streak + 1))
        hits = [d for d in dates if window_start <= d <= window_end]
        if hits:
            streak += 1
            windows.append({
                "index": streak,
                "start": window_start.isoformat(),
                "end": window_end.isoformat(),
                "logs": len(hits),
            })
        else:
            break
        if streak > 200:
            break
    next_deadline = (now + timedelta(days=14)).isoformat()
    return {"streak": streak, "windows": windows[:8], "next_deadline": next_deadline}


# --- Seed ---
async def seed():
    count = await db.users.count_documents({})
    if count > 0:
        return
    logger.info("Seeding MI Volunteer database...")

    nonprofits = [
        { 
            "email": "nonprofit@test.com", "name": "Operations Lead",
            "org_name": "Forgotten Harvest Detroit",
            "org_description": "Rescuing surplus food and delivering it to emergency food providers across Metro Detroit.",
            "city": "Detroit", "county": "Wayne",
        },
        {
            "email": "habitat-gr@test.com", "name": "Program Manager",
            "org_name": "Habitat for Humanity Grand Rapids",
            "org_description": "Building homes, communities and hope across Kent County.",
            "city": "Grand Rapids", "county": "Kent",
        },
        {
            "email": "annarborshelter@test.com", "name": "Shelter Coordinator",
            "org_name": "Humane Society of Huron Valley",
            "org_description": "Caring for animals in Washtenaw County since 1896.",
            "city": "Ann Arbor", "county": "Washtenaw",
        },
    ]
    nonprofit_ids = {}
    for n in nonprofits:
        uid = str(uuid.uuid4())
        nonprofit_ids[n["org_name"]] = uid
        await db.users.insert_one({
            "id": uid, "email": n["email"], "password_hash": hash_password("password123"),
            "name": n["name"], "role": "nonprofit",
            "org_name": n["org_name"], "org_description": n["org_description"],
            "city": n["city"], "county": n["county"], "state": "Michigan",
            "total_hours": 0.0,
            "created_at": datetime.now(timezone.utc).isoformat(),
        })

    volunteers = [
        {"email": "alex@test.com", "name": "Alex Johnson", "city": "Detroit", "county": "Wayne", "hours": 42.5},
        {"email": "jamie@test.com", "name": "Jamie Chen", "city": "Ann Arbor", "county": "Washtenaw", "hours": 28.0},
        {"email": "taylor@test.com", "name": "Taylor Reeves", "city": "Grand Rapids", "county": "Kent", "hours": 65.0},
        {"email": "morgan@test.com", "name": "Morgan Price", "city": "Detroit", "county": "Wayne", "hours": 18.0},
        {"email": "sam@test.com", "name": "Sam Rodriguez", "city": "Lansing", "county": "Ingham", "hours": 74.0},
        {"email": "riley@test.com", "name": "Riley Kim", "city": "Ann Arbor", "county": "Washtenaw", "hours": 52.5},
        {"email": "casey@test.com", "name": "Casey Brooks", "city": "Detroit", "county": "Wayne", "hours": 33.0},
        {"email": "jordan@test.com", "name": "Jordan Patel", "city": "Flint", "county": "Genesee", "hours": 21.0},
    ]
    volunteer_ids = {}
    for v in volunteers:
        uid = str(uuid.uuid4())
        volunteer_ids[v["email"]] = uid
        await db.users.insert_one({
            "id": uid, "email": v["email"], "password_hash": hash_password("password123"),
            "name": v["name"], "role": "volunteer",
            "city": v["city"], "county": v["county"], "state": "Michigan",
            "total_hours": v["hours"],
            "created_at": datetime.now(timezone.utc).isoformat(),
        })

    pairs = [
        ("alex@test.com", "jamie@test.com"),
        ("alex@test.com", "morgan@test.com"),
        ("jamie@test.com", "riley@test.com"),
    ]
    for a, b in pairs:
        await db.friendships.insert_one({
            "id": str(uuid.uuid4()),
            "user_id": volunteer_ids[a], "target_id": volunteer_ids[b],
            "status": "accepted",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })

    opps = [
        {
            "nonprofit": "Forgotten Harvest Detroit", "title": "Mobile Pantry Volunteer",
            "description": "Help distribute fresh produce and groceries to families in need at our weekly mobile pantry in Detroit's east side.",
            "category": "Food", "city": "Detroit", "county": "Wayne",
            "address": "Mack Ave & Moross Rd, Detroit, MI",
            "date": "2026-03-15", "start_time": "09:00", "end_time": "13:00",
            "volunteers_needed": 25,
            "image_url": "https://images.pexels.com/photos/6646926/pexels-photo-6646926.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
        },
        {
            "nonprofit": "Forgotten Harvest Detroit", "title": "Warehouse Sorting Shift",
            "description": "Sort rescued food donations in our Oak Park warehouse. Perfect for groups and first-time volunteers.",
            "category": "Food", "city": "Detroit", "county": "Wayne",
            "address": "21800 Greenfield Rd, Oak Park, MI",
            "date": "2026-03-22", "start_time": "10:00", "end_time": "12:30",
            "volunteers_needed": 15,
            "image_url": "https://images.unsplash.com/photo-1758599668280-317754ffe1aa?crop=entropy&cs=srgb&fm=jpg&q=85&w=940",
        },
        {
            "nonprofit": "Habitat for Humanity Grand Rapids", "title": "Build Day — Wealthy Street",
            "description": "Framing, siding, and painting on a new build with a partner family. Tools and training provided — no experience required.",
            "category": "Community", "city": "Grand Rapids", "county": "Kent",
            "address": "1327 Wealthy St SE, Grand Rapids, MI",
            "date": "2026-03-18", "start_time": "08:00", "end_time": "15:00",
            "volunteers_needed": 12,
            "image_url": "https://images.pexels.com/photos/1216589/pexels-photo-1216589.jpeg?auto=compress&cs=tinysrgb&w=940",
        },
        {
            "nonprofit": "Habitat for Humanity Grand Rapids", "title": "ReStore Donation Sorter",
            "description": "Help receive and organize donated building materials at our ReStore. A fun, low-impact volunteer shift.",
            "category": "Community", "city": "Grand Rapids", "county": "Kent",
            "address": "5701 Division Ave S, Grand Rapids, MI",
            "date": "2026-03-25", "start_time": "13:00", "end_time": "16:00",
            "volunteers_needed": 8,
            "image_url": "https://images.pexels.com/photos/3993212/pexels-photo-3993212.jpeg?auto=compress&cs=tinysrgb&w=940",
        },
        {
            "nonprofit": "Humane Society of Huron Valley", "title": "Dog Walker — Saturday Shift",
            "description": "Walk, socialize, and spend time with shelter dogs awaiting their forever homes. Must be 16+.",
            "category": "Animals", "city": "Ann Arbor", "county": "Washtenaw",
            "address": "3100 Cherry Hill Rd, Ann Arbor, MI",
            "date": "2026-03-21", "start_time": "10:00", "end_time": "13:00",
            "volunteers_needed": 10,
            "image_url": "https://images.pexels.com/photos/1108099/pexels-photo-1108099.jpeg?auto=compress&cs=tinysrgb&w=940",
        },
        {
            "nonprofit": "Humane Society of Huron Valley", "title": "Cat Cuddler & Socializer",
            "description": "Give shy cats the gentle interaction they need to thrive. Great for quiet volunteers who love cats.",
            "category": "Animals", "city": "Ann Arbor", "county": "Washtenaw",
            "address": "3100 Cherry Hill Rd, Ann Arbor, MI",
            "date": "2026-03-28", "start_time": "14:00", "end_time": "16:00",
            "volunteers_needed": 6,
            "image_url": "https://images.pexels.com/photos/104827/cat-pet-animal-domestic-104827.jpeg?auto=compress&cs=tinysrgb&w=940",
        },
        {
            "nonprofit": "Forgotten Harvest Detroit", "title": "Belle Isle Park Cleanup",
            "description": "Join us for a shoreline cleanup along the Detroit River. Gloves, bags, and snacks provided.",
            "category": "Environment", "city": "Detroit", "county": "Wayne",
            "address": "Belle Isle Park, Detroit, MI",
            "date": "2026-04-05", "start_time": "09:00", "end_time": "12:00",
            "volunteers_needed": 30,
            "image_url": "https://images.pexels.com/photos/6591154/pexels-photo-6591154.jpeg?auto=compress&cs=tinysrgb&w=940",
        },
    ]
    opp_ids = []
    for o in opps:
        oid = str(uuid.uuid4())
        opp_ids.append(oid)
        await db.opportunities.insert_one({
            "id": oid,
            "nonprofit_id": nonprofit_ids[o["nonprofit"]],
            "nonprofit_name": o["nonprofit"],
            **{k: v for k, v in o.items() if k != "nonprofit"},
            "created_at": datetime.now(timezone.utc).isoformat(),
        })

    for email in ["alex@test.com", "jamie@test.com", "riley@test.com"]:
        await db.signups.insert_one({
            "id": str(uuid.uuid4()),
            "opportunity_id": opp_ids[0],
            "user_id": volunteer_ids[email],
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
    for email in ["alex@test.com", "taylor@test.com"]:
        await db.signups.insert_one({
            "id": str(uuid.uuid4()),
            "opportunity_id": opp_ids[4],
            "user_id": volunteer_ids[email],
            "created_at": datetime.now(timezone.utc).isoformat(),
        })

    logger.info("Seed complete.")



app = FastAPI()

@app.on_event("startup")
async def on_startup():
    await db.users.create_index([("email", 1)], unique=True)
    await db.opportunities.create_index([("city", 1)])
    await db.opportunities.create_index([("county", 1)])
    await db.friendships.create_index([("user_id", 1), ("target_id", 1)])
    await seed()


@app.on_event("shutdown")
def on_shutdown():
    client.close()

app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)
