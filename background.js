import { CLIENT_ID, CLIENT_SECRET } from "./config.js";

const CHANNELS = ["broken_kkj", "facerman01", "nekobiiii", "medoubleyou"]
const TOKEN_URL = "https://id.twitch.tv/oauth2/token";
const API_BASE = "https://api.twitch.tv/helix/";
const TOKEN_BUFFER = 60 * 1000; // refresh token 1 minute before expiry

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
        console.log(data)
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

// query stream status for channels and store in local storage
async function checkStreams() {
    const query = CHANNELS.map(channel => `user_login=${channel.toLowerCase()}`).join('&');
    const { data } = await requestTwitchApi(`streams?${query}`);
    const liveChannels = new Set(data.map(stream => stream.user_login.toLowerCase()));

    const { previouslyLive = [] } = await chrome.storage.local.get("previouslyLive");
    const prevSet = new Set(previouslyLive);

    const streams = new Map(data.map(stream => [stream.user_login.toLowerCase(), stream]));

    for (const channel of liveChannels) {
        if (!prevSet.has(channel)) {
            const stream = streams.get(channel);
            chrome.notifications.create(`live-${channel}`, {
                type: "basic",
                iconUrl: "icons\\TwPing_128.png",
                title: `${stream.user_name} is live!`,
                message: stream.title
            });
        }
    }
    await chrome.storage.local.set({ previouslyLive: [...liveChannels] });
}

chrome.runtime.onInstalled.addListener(() => {
    chrome.alarms.create("checkLive", { periodInMinutes: 1 });
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name !== "checkLive") return;
    try {
        await checkStreams();
    } catch (error) {
        console.error("Error checking streams:", error);
    }
});
