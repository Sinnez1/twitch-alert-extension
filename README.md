# Token caching and retrival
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


# General architecture
Extension installed
        │
        ▼
Resolve usernames → /users
        │
        ▼
Store Twitch IDs in chrome.storage.sync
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

# APIs called
background.js
│
├── getToken()
│
├── fetchFromTwitch()
│
├── checkStreams()
│
└── alarm listener

# Import system
User clicks Import
        │
        ▼
Hidden file input is clicked
        │
        ▼
User selects wanted-channels.json
        │
        ▼
change event fires
        │
        ▼
Get selected file
        │
        ▼
Read file as text
        │
        ▼
JSON.parse(text)
        │
        ▼
JavaScript object/array
        │
        ▼
Use the imported data

