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


background.js
│
├── getToken()
│
├── fetchFromTwitch()
│
├── checkStreams()
│
└── alarm listener

