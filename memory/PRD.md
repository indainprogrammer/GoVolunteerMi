# MI Volunteer — Product Requirements (MVP)

## Vision
A mobile-first volunteering platform exclusively for Michigan. Real opportunities from real nonprofits. Tracked hours that mean something. Leaderboards that make showing up a little bit competitive — in a good way.

## Users
- **Volunteer** — finds opportunities, signs up, logs hours, invites friends, climbs leaderboards.
- **Nonprofit** — posts real opportunities, approves or rejects hour submissions, manages their listings.

## MVP Features (shipped)

### Auth
- Email/password JWT (Bearer token, stored in AsyncStorage — mobile-native)
- Two separate signup flows (Volunteer / Nonprofit)
- Role-based guards on every endpoint

### Volunteer side
- **Discover** feed with 7 categories (Food, Environment, Education, Animals, Community, Health, Youth)
- **Opportunity detail** — image hero, full details, RSVP, co-volunteer avatars, friend invite
- **Co-volunteer** page — friend request flow, accept pending, see invites
- **Leaderboard** — 4 scopes: Friends / City / County / State (Michigan)
- **Hour tracker** — log hours against signed-up opportunities; shows pending + approved + shift count
- **Profile** — tier system (Getting Started → Mitten Maker → Pure Michigan → Great Lakes Legend)

### Nonprofit side
- **Dashboard** — stats, list/delete own opportunities, quick post CTA
- **Post opportunity** — title, description, category, city/county, date/time, image, volunteers needed
- **Approvals** — pending hour submissions, one-tap approve/reject (approval increments volunteer's `total_hours`)
- **Profile** — org info, logout

### Backend
- FastAPI + MongoDB (Motor)
- Collections: `users`, `opportunities`, `signups`, `hour_logs`, `friendships`, `invites`
- `/api/meta/michigan` — counties + cities + categories
- Idempotent seed on startup: 3 real MI nonprofits, 8 volunteers, 7 opportunities, friendships, signups

### Design System
- Typography: Outfit (headlines) + Plus Jakarta Sans (body)
- Palette: Superior Blue (`#0F2537`), Michigan Pine, Sandstone, Cherry Red
- Mobile-native: StyleSheet only, no HTML/CSS, SafeArea, KeyboardAvoidingView, pull-to-refresh

## Smart Business Enhancement
**Tiered volunteer profile + Leaderboards** drive retention and word-of-mouth. Every approved hour moves users toward their next tier ("Pure Michigan" at 50h, "Great Lakes Legend" at 100h). This converts one-time volunteers into repeat ones and makes the app sharable when friends see each other climb the board.

## Future (not in MVP)
- Push notifications for invites and approvals
- Nonprofit messaging to signed-up volunteers
- Geolocation-based discovery radius
- Photo verification on hour submission
- CSV export for school/work service-hour requirements
