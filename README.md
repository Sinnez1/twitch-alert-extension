get cached token
      ↓
make request
      ↓
401?
      ↓
invalidate cache
      ↓
get new token
      ↓
retry once


Extension installed
        │
        ▼
Resolve usernames → /users
        │
        ▼
Store Twitch IDs in chrome.storage.local
        │
        ▼
Every minute
        │
        ▼
Query /streams?user_id=...
        │
        ▼
Compare stream IDs
        │
        ▼
Notify if stream ID changed

background.js
│
├── getToken()
│
├── fetchFromTwitch()
│
├── checkStreams()
│
└── alarm listener

