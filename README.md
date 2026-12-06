# Twitch Live Pinger

A Chrome extension that sends you a desktop notification when your favourite Twitch channels go live.

## Features

- Desktop notification when a tracked channel goes live; click it to open the stream
- Popup listing your channels, live ones first, with stream title, game and viewer count
- Add channels one at a time, in bulk, or import/export a JSON list
- Channel list syncs across your Chrome browsers

## Install

This extension is not on the Chrome Web Store. Install it from source:

1. Download the code: `git clone https://github.com/Sinnez1/twitch-alert-extension.git`
   (or **Code → Download ZIP** on GitHub and unzip it)
2. Open `chrome://extensions` and turn on **Developer mode** (top right)
3. Click **Load unpacked** and select the folder that contains `manifest.json`
4. Pin the extension (puzzle icon in the toolbar), open it and click **Log in with Twitch**
5. Click **Options** in the popup and add the channels you want to track

## Updating

1. `git pull` (or download the ZIP again and replace the old files)
2. Open `chrome://extensions` and click the reload icon on the extension

Use **reload**, not **Remove**: removing the extension deletes your channel list.
Use **Export List** on the options page first if you want a backup.

## Privacy and permissions

- You log in on Twitch's own login page: the extension never sees your password.
- No Twitch permissions are requested. The extension only reads public data on who is live.
- Your login token is stored locally in your browser. **Log out** removes it and revokes it at Twitch.
- There is no server. The extension only talks to `api.twitch.tv` and `id.twitch.tv`.

| Permission                      | Why                                  |
| ------------------------------- | ------------------------------------ |
| `alarms`                        | Check for live channels every minute |
| `identity`                      | Open the Twitch login window         |
| `notifications`                 | Show the "is live" notification      |
| `storage`                       | Save your channel list and login     |
| `api.twitch.tv`, `id.twitch.tv` | Talk to Twitch                       |

## Troubleshooting

- **Red "!" on the icon:** you are logged out or your login expired. Open the popup and log in again.
- **Channel name rejected:** Twitch names only use letters, numbers and `_`, up to 25 characters.
- **A channel never shows up:** it may have been renamed or deleted. Check the service worker console
  (`chrome://extensions` → **service worker**) for an `Unknown Twitch user` warning.

## Development

```bash
npm install
npx vitest run     # run tests once (npm test runs them in watch mode)
npm run lint
npm run format
```

| Path              | What                                                     |
| ----------------- | -------------------------------------------------------- |
| `src/background/` | Alarm, live checks, notifications, login state and badge |
| `src/auth/`       | Twitch login via `chrome.identity`, token validation     |
| `src/popup/`      | Popup UI                                                 |
| `src/twitch.js`   | Twitch API requests (batched in groups of 100)           |
| `src/storage.js`  | `chrome.storage` helpers                                 |
| `options.js`      | Options page                                             |
| `tests/`          | Unit tests (Vitest)                                      |

### How it works

Every minute the background script turns channel names into Twitch user IDs (only when the list changes),
asks `/streams` which of them are live, and notifies for any stream ID it hasn't seen before.

Login uses Twitch's implicit grant flow through `chrome.identity.launchWebAuthFlow`. The token is checked
with Twitch every hour. If Twitch rejects it, the extension tries one silent re-login. If that fails it
switches to logged out and shows the "!" badge.

### Using your own Twitch app (forks)

The client ID in `src/config.js` and the `key` in `manifest.json` belong to this project's Twitch app.
To use your own:

1. Register an app at [dev.twitch.tv/console/apps](https://dev.twitch.tv/console/apps)
2. Replace `key` in `manifest.json` with your own public key (or remove it)
3. Load the extension and run `chrome.identity.getRedirectURL()` in its service worker console
4. Add that URL as an OAuth redirect URL in your Twitch app, then put your client ID in `src/config.js`

---

Not affiliated with or endorsed by Twitch.

Choices in the draft

- "Use reload, not Remove": removing the extension deletes all of its storage. Your users would lose their channel list without being warned.
- The fork section: with the key committed, a fork would load with your extension ID and use your Twitch app. That's fine for users, but a developer who wants their own app needs these steps.
- The permission table: Chrome shows these permissions when the extension is installed. Explaining them answers "why does it need that?" before anyone asks.
- "Not affiliated with Twitch": the project uses Twitch's name and brand color, so this makes clear it's not an official Twitch product.
- No license: without a LICENSE file, others legally can't reuse your code. If you want to allow that, add one, for example MIT. GitHub can create the file for you (Add file → LICENSE → choose a
  template).

How to check it

1. Run npm run format, since Prettier also formats Markdown.
2. After pushing, open the repo on GitHub and check that the tables and the code blocks display correctly.
3. The best test: follow the Install section yourself in a different Chrome profile. You should get from download to a working login without guessing any step.
