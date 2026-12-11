# V7 local verification

- `node --check public/assets/app.js` and `node --check public/assets/chat-v7.js` passed.
- `node setup/test_chat_v7.cjs`: 12 tests passed with mocked API and DOM (package display, escaping, guest login resume, publication, price validation, role-specific chat, Realtime event callback, draft preservation and legacy payment route).
- `node setup/test_booking_v51.cjs`: 19 regression tests passed using mocked API (publication, schedule, privacy, booking ranges).
- SQL reviewed statically; no PostgreSQL/Supabase server credentials or live instance were available. SQL, real database RLS and actual Realtime WebSocket behavior must be verified after deployment. The mocked data and RLS behavior do not establish live security or availability.
