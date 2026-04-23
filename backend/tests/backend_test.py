"""
MI Volunteer - Backend API tests
Covers: auth (register/login/me), opportunities CRUD & filtering, signups,
friends, co-volunteers & invites, hours submit/approve/reject (with total_hours
increment), leaderboards, meta, role guards, seed data presence.
"""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://impact-tracker-mi.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ALEX = {"email": "alex@test.com", "password": "password123"}
JAMIE = {"email": "jamie@test.com", "password": "password123"}
NP = {"email": "nonprofit@test.com", "password": "password123"}


# ---------- helpers ----------
def _login(creds):
    r = requests.post(f"{API}/auth/login", json=creds, timeout=30)
    assert r.status_code == 200, f"Login failed: {r.status_code} {r.text}"
    data = r.json()
    assert "token" in data and "user" in data
    return data["token"], data["user"]


def _h(token):
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture(scope="module")
def alex_auth():
    return _login(ALEX)


@pytest.fixture(scope="module")
def jamie_auth():
    return _login(JAMIE)


@pytest.fixture(scope="module")
def np_auth():
    return _login(NP)


# ---------- module: auth ----------
class TestAuth:
    def test_login_alex(self):
        token, user = _login(ALEX)
        assert user["email"] == "alex@test.com"
        assert user["role"] == "volunteer"
        assert "password_hash" not in user
        assert "_id" not in user

    def test_login_nonprofit(self):
        token, user = _login(NP)
        assert user["role"] == "nonprofit"
        assert user.get("org_name") == "Forgotten Harvest Detroit"

    def test_login_bad_password(self):
        r = requests.post(f"{API}/auth/login", json={"email": "alex@test.com", "password": "wrong"})
        assert r.status_code == 401

    def test_me_with_token(self, alex_auth):
        token, _ = alex_auth
        r = requests.get(f"{API}/auth/me", headers=_h(token))
        assert r.status_code == 200
        assert r.json()["email"] == "alex@test.com"

    def test_me_no_token(self):
        r = requests.get(f"{API}/auth/me")
        assert r.status_code == 401

    def test_me_invalid_token(self):
        r = requests.get(f"{API}/auth/me", headers={"Authorization": "Bearer garbage"})
        assert r.status_code == 401

    def test_register_volunteer_and_nonprofit(self):
        # volunteer
        ve = f"test_vol_{uuid.uuid4().hex[:8]}@example.com"
        r = requests.post(f"{API}/auth/register", json={
            "email": ve, "password": "password123", "name": "Test Vol",
            "role": "volunteer", "city": "Detroit", "county": "Wayne",
        })
        assert r.status_code == 200, r.text
        assert r.json()["user"]["role"] == "volunteer"

        # duplicate email
        r2 = requests.post(f"{API}/auth/register", json={
            "email": ve, "password": "password123", "name": "Dup",
            "role": "volunteer",
        })
        assert r2.status_code == 400

        # nonprofit
        ne = f"test_np_{uuid.uuid4().hex[:8]}@example.com"
        r3 = requests.post(f"{API}/auth/register", json={
            "email": ne, "password": "password123", "name": "Coord",
            "role": "nonprofit", "org_name": "Test Org",
            "org_description": "Desc", "city": "Ann Arbor", "county": "Washtenaw",
        })
        assert r3.status_code == 200
        assert r3.json()["user"]["org_name"] == "Test Org"


# ---------- module: meta ----------
class TestMeta:
    def test_mi_meta(self):
        r = requests.get(f"{API}/meta/michigan")
        assert r.status_code == 200
        data = r.json()
        assert "Wayne" in data["counties"]
        assert "Detroit" in data["cities"]
        assert "Food" in data["categories"]


# ---------- module: opportunities ----------
class TestOpportunities:
    def test_list_opportunities_seed(self):
        r = requests.get(f"{API}/opportunities")
        assert r.status_code == 200
        items = r.json()
        assert isinstance(items, list)
        assert len(items) >= 7, f"Expected >=7 seeded opps, got {len(items)}"
        # no _id leaks
        for it in items:
            assert "_id" not in it
            assert "id" in it

    def test_filter_by_city(self):
        r = requests.get(f"{API}/opportunities", params={"city": "Detroit"})
        assert r.status_code == 200
        items = r.json()
        assert all(i["city"] == "Detroit" for i in items)
        assert len(items) >= 1

    def test_filter_by_county(self):
        r = requests.get(f"{API}/opportunities", params={"county": "Kent"})
        assert r.status_code == 200
        assert all(i["county"] == "Kent" for i in r.json())

    def test_filter_by_category(self):
        r = requests.get(f"{API}/opportunities", params={"category": "Animals"})
        assert r.status_code == 200
        assert all(i["category"] == "Animals" for i in r.json())

    def test_get_opportunity_detail_with_signups(self):
        items = requests.get(f"{API}/opportunities").json()
        # mobile pantry has 3 seeded signups
        mobile = next((i for i in items if i["title"] == "Mobile Pantry Volunteer"), None)
        assert mobile is not None
        r = requests.get(f"{API}/opportunities/{mobile['id']}")
        assert r.status_code == 200
        data = r.json()
        assert "signups" in data
        assert len(data["signups"]) >= 3

    def test_get_opp_not_found(self):
        r = requests.get(f"{API}/opportunities/does-not-exist")
        assert r.status_code == 404

    def test_nonprofit_create_delete_opportunity(self, np_auth):
        token, _ = np_auth
        payload = {
            "title": "TEST_Temp Opp", "description": "temp",
            "category": "Food", "city": "Detroit", "county": "Wayne",
            "date": "2026-05-01", "start_time": "09:00", "end_time": "12:00",
            "volunteers_needed": 5,
        }
        r = requests.post(f"{API}/opportunities", json=payload, headers=_h(token))
        assert r.status_code == 200, r.text
        opp = r.json()
        oid = opp["id"]
        # verify GET
        g = requests.get(f"{API}/opportunities/{oid}")
        assert g.status_code == 200
        # mine
        mine = requests.get(f"{API}/opportunities/mine/list", headers=_h(token))
        assert mine.status_code == 200
        assert any(x["id"] == oid for x in mine.json())
        # delete cleanup
        d = requests.delete(f"{API}/opportunities/{oid}", headers=_h(token))
        assert d.status_code == 200
        # 404 after delete
        g2 = requests.get(f"{API}/opportunities/{oid}")
        assert g2.status_code == 404

    def test_volunteer_cannot_create_opportunity(self, alex_auth):
        token, _ = alex_auth
        r = requests.post(f"{API}/opportunities", headers=_h(token), json={
            "title": "X", "description": "y", "category": "Food",
            "city": "Detroit", "county": "Wayne",
            "date": "2026-06-01", "start_time": "09:00", "end_time": "10:00",
        })
        assert r.status_code == 403


# ---------- module: signups / RSVP ----------
class TestSignups:
    def test_volunteer_signup_cycle(self, alex_auth):
        token, _ = alex_auth
        items = requests.get(f"{API}/opportunities").json()
        # choose one alex is not already signed up for (cat cuddler)
        cat = next(i for i in items if i["title"] == "Cat Cuddler & Socializer")
        oid = cat["id"]
        # fresh cancel first (idempotent)
        requests.delete(f"{API}/opportunities/{oid}/signup", headers=_h(token))
        r = requests.post(f"{API}/opportunities/{oid}/signup", headers=_h(token))
        assert r.status_code == 200
        assert r.json()["ok"] is True
        # idempotent: already
        r2 = requests.post(f"{API}/opportunities/{oid}/signup", headers=_h(token))
        assert r2.status_code == 200
        # appears in my signups
        mine = requests.get(f"{API}/my/signups", headers=_h(token))
        assert mine.status_code == 200
        assert any(o["id"] == oid for o in mine.json())
        # cancel
        d = requests.delete(f"{API}/opportunities/{oid}/signup", headers=_h(token))
        assert d.status_code == 200

    def test_nonprofit_cannot_signup(self, np_auth):
        token, _ = np_auth
        items = requests.get(f"{API}/opportunities").json()
        oid = items[0]["id"]
        r = requests.post(f"{API}/opportunities/{oid}/signup", headers=_h(token))
        assert r.status_code == 403


# ---------- module: friends / co-volunteers / invites ----------
class TestFriends:
    def test_list_friends_alex(self, alex_auth):
        token, _ = alex_auth
        r = requests.get(f"{API}/friends", headers=_h(token))
        assert r.status_code == 200
        friends = r.json()
        emails = {f["email"] for f in friends}
        # seeded: alex<->jamie, alex<->morgan
        assert "jamie@test.com" in emails
        assert "morgan@test.com" in emails

    def test_friend_request_flow(self):
        # Register two fresh volunteers, then request/accept
        e1 = f"fr1_{uuid.uuid4().hex[:6]}@example.com"
        e2 = f"fr2_{uuid.uuid4().hex[:6]}@example.com"
        t1 = requests.post(f"{API}/auth/register", json={
            "email": e1, "password": "password123", "name": "F1", "role": "volunteer",
        }).json()["token"]
        t2 = requests.post(f"{API}/auth/register", json={
            "email": e2, "password": "password123", "name": "F2", "role": "volunteer",
        }).json()["token"]
        # send
        r = requests.post(f"{API}/friends/request", json={"target_email": e2}, headers=_h(t1))
        assert r.status_code == 200, r.text
        # duplicate
        rd = requests.post(f"{API}/friends/request", json={"target_email": e2}, headers=_h(t1))
        assert rd.status_code == 400
        # unknown email
        r404 = requests.post(f"{API}/friends/request",
                             json={"target_email": "nobody_xyz@example.com"}, headers=_h(t1))
        assert r404.status_code == 404
        # pending on t2 side
        pr = requests.get(f"{API}/friends/requests", headers=_h(t2))
        assert pr.status_code == 200
        reqs = pr.json()
        assert len(reqs) >= 1
        req_id = reqs[0]["request_id"]
        # accept
        a = requests.post(f"{API}/friends/accept/{req_id}", headers=_h(t2))
        assert a.status_code == 200
        # friends list
        fl = requests.get(f"{API}/friends", headers=_h(t1)).json()
        assert any(f["email"] == e2 for f in fl)

    def test_co_volunteers_alex_jamie_on_mobile_pantry(self, alex_auth):
        token, _ = alex_auth
        items = requests.get(f"{API}/opportunities").json()
        mobile = next(i for i in items if i["title"] == "Mobile Pantry Volunteer")
        r = requests.get(f"{API}/opportunities/{mobile['id']}/co-volunteers", headers=_h(token))
        assert r.status_code == 200
        names = {x["name"] for x in r.json()}
        # Jamie is friend and signed up → must appear
        assert "Jamie Chen" in names

    def test_invite_flow(self, alex_auth, jamie_auth):
        token_a, _ = alex_auth
        token_j, _ = jamie_auth
        items = requests.get(f"{API}/opportunities").json()
        opp = next(i for i in items if i["title"] == "Belle Isle Park Cleanup")
        # unknown email
        r404 = requests.post(f"{API}/opportunities/{opp['id']}/invite",
                             json={"opportunity_id": opp["id"], "target_email": "nope_xyz@example.com"},
                             headers=_h(token_a))
        assert r404.status_code == 404
        # invite jamie
        r = requests.post(f"{API}/opportunities/{opp['id']}/invite",
                          json={"opportunity_id": opp["id"], "target_email": "jamie@test.com"},
                          headers=_h(token_a))
        assert r.status_code == 200
        # jamie sees invite
        inv = requests.get(f"{API}/my/invites", headers=_h(token_j))
        assert inv.status_code == 200
        assert any(i["opportunity"]["id"] == opp["id"] for i in inv.json())


# ---------- module: hours workflow ----------
class TestHours:
    def test_submit_approve_increments_total_hours(self, alex_auth, np_auth):
        vol_token, alex_user = alex_auth
        np_token, _ = np_auth

        # baseline total_hours
        me_before = requests.get(f"{API}/auth/me", headers=_h(vol_token)).json()
        before = me_before.get("total_hours", 0.0)

        # pick an opp owned by Forgotten Harvest Detroit (mobile pantry)
        items = requests.get(f"{API}/opportunities").json()
        opp = next(i for i in items if i["title"] == "Mobile Pantry Volunteer")
        assert opp["nonprofit_name"] == "Forgotten Harvest Detroit"

        # submit
        s = requests.post(f"{API}/hours/submit",
                          json={"opportunity_id": opp["id"], "hours": 3.5, "note": "pytest"},
                          headers=_h(vol_token))
        assert s.status_code == 200
        log = s.json()
        assert log["status"] == "pending"
        log_id = log["id"]

        # volunteer sees in /hours/mine
        mine = requests.get(f"{API}/hours/mine", headers=_h(vol_token)).json()
        assert any(l["id"] == log_id for l in mine)

        # nonprofit sees pending
        pend = requests.get(f"{API}/hours/pending", headers=_h(np_token)).json()
        assert any(l["id"] == log_id for l in pend)

        # approve
        a = requests.post(f"{API}/hours/{log_id}/approve", headers=_h(np_token))
        assert a.status_code == 200

        # double approve -> 400
        a2 = requests.post(f"{API}/hours/{log_id}/approve", headers=_h(np_token))
        assert a2.status_code == 400

        # total_hours incremented
        me_after = requests.get(f"{API}/auth/me", headers=_h(vol_token)).json()
        assert round(me_after["total_hours"] - before, 2) == 3.5

    def test_submit_reject(self, alex_auth, np_auth):
        vol_token, _ = alex_auth
        np_token, _ = np_auth
        items = requests.get(f"{API}/opportunities").json()
        opp = next(i for i in items if i["title"] == "Warehouse Sorting Shift")
        s = requests.post(f"{API}/hours/submit",
                          json={"opportunity_id": opp["id"], "hours": 2.0},
                          headers=_h(vol_token)).json()
        log_id = s["id"]
        r = requests.post(f"{API}/hours/{log_id}/reject", headers=_h(np_token))
        assert r.status_code == 200

    def test_nonprofit_cannot_submit_hours(self, np_auth):
        token, _ = np_auth
        items = requests.get(f"{API}/opportunities").json()
        r = requests.post(f"{API}/hours/submit",
                          json={"opportunity_id": items[0]["id"], "hours": 1.0},
                          headers=_h(token))
        assert r.status_code == 403


# ---------- module: leaderboards ----------
class TestLeaderboards:
    def test_state_leaderboard_sorted(self):
        r = requests.get(f"{API}/leaderboard/state")
        assert r.status_code == 200
        lb = r.json()
        assert len(lb) >= 8
        hours = [x["total_hours"] for x in lb]
        assert hours == sorted(hours, reverse=True)

    def test_city_leaderboard(self, alex_auth):
        token, _ = alex_auth
        r = requests.get(f"{API}/leaderboard/city", headers=_h(token))
        assert r.status_code == 200
        lb = r.json()
        # all Detroit entries
        assert all(x["city"] == "Detroit" for x in lb)

    def test_county_leaderboard(self, alex_auth):
        token, _ = alex_auth
        r = requests.get(f"{API}/leaderboard/county", headers=_h(token))
        assert r.status_code == 200
        # sorted desc
        hours = [x["total_hours"] for x in r.json()]
        assert hours == sorted(hours, reverse=True)

    def test_friends_leaderboard(self, alex_auth):
        token, _ = alex_auth
        r = requests.get(f"{API}/leaderboard/friends", headers=_h(token))
        assert r.status_code == 200
        lb = r.json()
        names = {x["name"] for x in lb}
        # includes self + friends jamie & morgan
        assert "Alex Johnson" in names
        assert "Jamie Chen" in names
        assert "Morgan Price" in names


# ---------- module: seed data presence ----------
class TestSeed:
    def test_seed_counts(self):
        # 7 opportunities
        opps = requests.get(f"{API}/opportunities").json()
        assert len(opps) >= 7
        # state leaderboard proves >=8 volunteers
        lb = requests.get(f"{API}/leaderboard/state").json()
        assert len(lb) >= 8
        # 3 nonprofits via distinct nonprofit_name on opps
        nps = {o["nonprofit_name"] for o in opps}
        assert "Forgotten Harvest Detroit" in nps
        assert "Habitat for Humanity Grand Rapids" in nps
        assert "Humane Society of Huron Valley" in nps
