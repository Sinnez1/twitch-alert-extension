import { CLIENT_ID, CLIENT_SECRET } from "./config.js";

// const CHANNELS = ["broken_kkj", "facerman01", "nekobiiii", "medoubleyou"]
const TOKEN_URL = "https://id.twitch.tv/oauth2/token";
const API_BASE = "https://api.twitch.tv/helix/";
const TOKEN_BUFFER = 60 * 1000; // refresh token 1 minute before expiry
const NOTIF_LIVE_LENGTH = 5; // "live-"
const TWITCH_PAGE = "https://twitch.tv/";

// get tracked channels
async function getTrackedChannels() {
    const { channels = [] } = await chrome.storage.sync.get("channels");
    return channels;
}

// get auth token
async function getToken() {
    const { twitchToken, tokenExpiry } = await chrome.storage.local.get(["twitchToken", "tokenExpiry"]);
    if (twitchToken && tokenExpiry && Date.now() < tokenExpiry - TOKEN_BUFFER) {
        return twitchToken;
    }
    const body = new URLSearchParams( {
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        grant_type: 'client_credentials'
    });
    try {
        const response = await fetch(TOKEN_URL, {
            method: 'POST',
            body: body
        });
        if (!response.ok) {
            throw new Error(`Status: ${response.status}`);
        }
        const data = await response.json()
        const token = data.access_token; //set token
        const expiryTime = Date.now() + data.expires_in * 1000; //set expiry

        await chrome.storage.local.set({ twitchToken: token, tokenExpiry: expiryTime });

        return token
    } catch (error) {
        console.error(error);
        throw error;
    }
}

async function twitchApiRequest(endpoint, accessToken) {
    return fetch(`${API_BASE}${endpoint}`, {
        headers: {
            "Authorization": `Bearer ${accessToken}`,
            "Client-Id": CLIENT_ID
        },
    });
}

// common function to request from Twitch API
async function requestTwitchApi(endpoint) {
    let accessToken = await getToken()
    let response = await twitchApiRequest(endpoint, accessToken);

    // try to get a new token if unauthorised
    if (response.status === 401) {
        await chrome.storage.local.remove([
            "twitchToken",
            "tokenExpiry"
        ]);
        accessToken = await getToken();
        response = await twitchApiRequest(endpoint, accessToken);
    }

    console.log("Rate limit:", response.headers.get("Ratelimit-Limit"));
    console.log("Remaining:", response.headers.get("Ratelimit-Remaining"));
    console.log("Resets at:", new Date(response.headers.get("Ratelimit-Reset") * 1000).toLocaleTimeString())

    if (!response.ok) {
        throw new Error(`Twitch API Error, Status: ${response.status}`);
    }
    return response.json()
}

// query stream status by their unique ids for channels and store in local storage
async function checkStreams() {
    const channels = await getTrackedChannels();
    if (channels.length === 0) {
        console.warn("No channels to track.");
        return;
    }

    let { twitchUsers = [] } = await chrome.storage.local.get("twitchUsers");

    // rebuild id list if tracked channels have changed
    const cachedLogins = new Set(twitchUsers.map(user => user.login));
    const wantedLogins = new Set(channels.map(channel => channel.toLowerCase()));
    const loginsMatch = cachedLogins.size === wantedLogins.size 
                        && [...wantedLogins].every(login => cachedLogins.has(login));

    //if mismatch, rebuild the twitchUsers list and store it in local storage
    if (!loginsMatch) {
        twitchUsers = await getUserIds(channels);
        await chrome.storage.local.set({ twitchUsers });
    }

    if (twitchUsers.length === 0) {
        console.warn("No valid Twitch users resolved.");
        return;
    }

    const query = twitchUsers.map(user => `user_id=${user.id}`).join('&');
    const { data } = await requestTwitchApi(`streams?${query}`);
    const { notifiedStreamIds = {} } = await chrome.storage.local.get("notifiedStreamIds");

    const currentStreamIds = {};
    const liveStreams = {}; // holds streams that are currently live
    for (const stream of data) {
        const userId = stream.user_id;
        currentStreamIds[userId] = stream.id;
        liveStreams[userId] = {
            userName: stream.user_name,
            title: stream.title,
            gameName: stream.game_name,
            viewerCount: stream.viewer_count,
            startedAt: stream.started_at
        };
        
        if (notifiedStreamIds[userId] !== stream.id) {
            chrome.notifications.create(`live-${stream.user_login}`, {
                type: "basic",
                iconUrl: "icons/TwPing_128.png",
                title: `${stream.user_name} is live!`,
                message: stream.title
            });
        }
    }
    console.log(currentStreamIds);
    await chrome.storage.local.set({ 
        notifiedStreamIds: currentStreamIds,
        liveStreams: liveStreams,
        lastChecked: Date.now() // to store the last time streams were checked, meant to show in popup
    });
}

// get unique user id for channels
async function getUserIds(channels) {
    const query = channels.map(channel => `login=${channel.toLowerCase()}`).join('&');
    const { data } = await requestTwitchApi(`users?${query}`);
    const found = new Set(data.map(user => user.login.toLowerCase()));
    for (const channel of channels) {
        if (!found.has(channel.toLowerCase())) {
            console.warn(`Unknown Twitch user: ${channel}`); // tell user if channel is gone (renamed or deleted)
        }
    }
    return data.map(user => ({
        id: user.id,
        login: user.login.toLowerCase(),
        displayName: user.display_name
    }));
}

// opens the twitch page if we click on notification
chrome.notifications.onClicked.addListener((notificationId) => {
    const userLogin = notificationId.slice(NOTIF_LIVE_LENGTH); //extract streamers user login after "live-"
    chrome.tabs.create( {
        url: `${TWITCH_PAGE}${userLogin}`
    });
    chrome.notifications.clear(notificationId);
});

chrome.runtime.onInstalled.addListener(async () => {
    try {
        await checkStreams();
        chrome.alarms.create("checkLive", { periodInMinutes: 1 });
    } catch (error) {
        console.error(error)
    }
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name !== "checkLive") return;
    try {
        await checkStreams();
    } catch (error) {
        console.error("Error checking streams:", error);
    }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === "MANUAL_REFRESH") {
        handleManualRefresh(sendResponse);
        return true
    }
});

async function handleManualRefresh(sendResponse) {
    try {
        await checkStreams();
        sendResponse({
            success: true
        });
    } catch (e) {
        console.error("Manual refresh failed: ", e);
        sendResponse({
            success: false
        });
    }

}
