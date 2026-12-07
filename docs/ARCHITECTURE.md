# Architecture

Twitch Live Pinger is a Manifest V3 extension with three parts: a background service worker, a popup and
an options page. They never call each other directly. They share data through `chrome.storage`, and the
popup sends messages to the background for actions.

## Overview

```mermaid
flowchart TD
    subgraph UI["Extension pages"]
        Options["options.html / options.js<br/>edit channel list"]
        Popup["popup.html / src/popup/<br/>live list, login, refresh"]
    end

    subgraph Storage["chrome.storage"]
        Sync[("sync<br/>channels")]
        Local[("local<br/>twitchUsers, resolvedLogins,<br/>liveStreams, notifiedStreamIds,<br/>lastChecked, authState, token")]
    end

    subgraph BG["Background service worker"]
        Background["src/background/background.js<br/>alarm, checks, notifications, badge"]
        TwitchJs["src/twitch.js<br/>batched API requests"]
        Auth["src/auth/auth.js<br/>OAuth + token validation"]
    end

    subgraph Twitch["Twitch"]
        Helix["Helix API<br/>/users, /streams"]
        OAuth["id.twitch.tv<br/>authorize, validate, revoke"]
    end

    Options -- writes --> Sync
    Popup -- reads --> Local
    Popup -- "LOGIN / LOGOUT / MANUAL_REFRESH" --> Background
    Background -. "{ success }" .-> Popup

    Background -- reads --> Sync
    Background -- "reads / writes" --> Local
    Background -- "getUserIds / getStreams" --> TwitchJs
    TwitchJs -. "users / live streams" .-> Background
    TwitchJs -- "getToken()" --> Auth
    Auth -. "token or NotLoggedInError" .-> TwitchJs
    TwitchJs -- "GET /users, /streams" --> Helix
    Helix -. "JSON data" .-> TwitchJs
    Auth -- "authorize / validate / revoke" --> OAuth
    OAuth -. "token / token info" .-> Auth
    Auth -- "saves token" --> Local

    Background -- "chrome.notifications" --> Notif["Desktop notification"]
    Notif -- click --> Tab["Opens twitch.tv/&lt;login&gt;"]
```

Solid arrows are requests or writes; dotted arrows are what comes back.

## Live check

Runs every minute from the `checkLive` alarm, on install/browser start, after login, and on manual refresh.

```mermaid
sequenceDiagram
    participant A as Alarm / popup
    participant BG as background.js
    participant S as chrome.storage
    participant T as twitch.js
    participant API as Twitch Helix

    A->>BG: runCheck()
    BG->>S: getAuthState()
    S-->>BG: authState
    alt logged out
        BG-->>A: return early (no check)
    end
    BG->>S: get channels (sync), twitchUsers, resolvedLogins
    S-->>BG: channels, cached users, resolvedLogins
    opt channel list changed
        BG->>T: getUserIds(channels)
        T->>API: GET /users (100 per request)
        API-->>T: user data
        T-->>BG: [{ id, login, displayName }]
        BG->>S: save twitchUsers, resolvedLogins
    end
    BG->>T: getStreams(userIds)
    T->>API: GET /streams (100 per request)
    API-->>T: live streams
    T-->>BG: live streams (offline channels excluded)
    BG->>S: get notifiedStreamIds
    S-->>BG: { userId: streamId }
    loop each live stream
        opt stream id not notified yet
            BG->>BG: chrome.notifications.create("live-<login>")
        end
    end
    BG->>S: save notifiedStreamIds, liveStreams, lastChecked
    BG-->>A: done (manual refresh replies { success })
```

## Auth

```mermaid
flowchart TD
    Req["getToken()"] --> Shared{"Request already<br/>in progress?"}
    Shared -- yes --> Reuse["Reuse the same promise"]
    Shared -- no --> UserOut{"loggedOutByUser?"}
    UserOut -- yes --> Err["NotLoggedInError"]
    UserOut -- no --> Fresh{"Stored token<br/>not expired?"}
    Fresh -- yes --> Hour{"Validated in<br/>last hour?"}
    Hour -- yes --> Use["Use token"]
    Hour -- no --> Validate["GET /oauth2/validate"]
    Validate -- valid --> Use
    Validate -- invalid --> Silent
    Fresh -- no --> Silent["Silent login<br/>launchWebAuthFlow(interactive=false)"]
    Silent -- ok --> Use
    Silent -- fails --> Err
    Err --> Badge["background: authState = logged_out,<br/>show '!' badge"]
```

- Any API call that gets a `401` clears the token, gets a new one and retries once.
- Logout revokes the token and sets `loggedOutByUser`, so silent login won't log the user back in.

## Storage keys

| Area    | Key                                                    | Written by   | Used for                                           |
| ------- | ------------------------------------------------------ | ------------ | -------------------------------------------------- |
| `sync`  | `channels`                                             | options page | Tracked channel logins (synced across devices)     |
| `local` | `twitchUsers`                                          | background   | Cached `{ id, login, displayName }` per channel    |
| `local` | `resolvedLogins`                                       | background   | Channel list the cache was built from              |
| `local` | `notifiedStreamIds`                                    | background   | `userId → streamId`, prevents repeat notifications |
| `local` | `liveStreams`                                          | background   | Live stream details shown in the popup             |
| `local` | `lastChecked`                                          | background   | "Last checked" time in the popup                   |
| `local` | `authState`                                            | background   | `logged_in` / `logged_out`                         |
| `local` | `authToken`, `authTokenExpiry`, `authTokenValidatedAt` | auth         | OAuth token and validation time                    |
| `local` | `loggedOutByUser`                                      | auth         | Blocks silent re-login after manual logout         |

## Design choices

- **Background owns all network and auth.** The popup and options page only touch storage and send
  messages, so the popup opens instantly and the service worker can stop between alarms without losing state.
- **Few API calls.** `/users` only runs when the channel list changes. Each check is one `/streams` call
  per 100 channels.
- **One notification per stream.** Notifications are keyed by stream ID, so a streamer going offline and
  live again gets a new notification, but a stream already notified does not.
