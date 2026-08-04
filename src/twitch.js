import { CLIENT_ID } from "./config.js";
import { getToken } from "./auth.js";
import { Logger } from "./utils/logger.js";

const API_BASE = "https://api.twitch.tv/helix/";
const logger = new Logger("Twitch");

async function twitchApiRequest(endpoint, accessToken) {
    return fetch(`${API_BASE}${endpoint}`, {
        headers: {
            "Authorization": `Bearer ${accessToken}`,
            "Client-Id": CLIENT_ID
        },
    });
}

// common function to request from Twitch API
export async function requestTwitchApi(endpoint) {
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

    logger.info("Rate limit:", response.headers.get("Ratelimit-Limit"), 
                "Remaining:", response.headers.get("Ratelimit-Remaining"), 
                "Resets at:", new Date(response.headers.get("Ratelimit-Reset") * 1000).toLocaleTimeString());

    if (!response.ok) {
        logger.error(`Twitch API Error, Status: ${response.status}`);
        throw new Error(`Twitch API Error, Status: ${response.status}`);
    }
    return response.json()
}

// get unique user id for channels
export async function getUserIds(channels) {
    const query = channels.map(channel => `login=${channel.toLowerCase()}`).join('&');
    const { data } = await requestTwitchApi(`users?${query}`);
    const found = new Set(data.map(user => user.login.toLowerCase()));
    for (const channel of channels) {
        if (!found.has(channel.toLowerCase())) {
            logger.warn(`Unknown Twitch user: ${channel}`); // tell user if channel is gone (renamed or deleted)
        }
    }
    return data.map(user => ({
        id: user.id,
        login: user.login.toLowerCase(),
        displayName: user.display_name
    }));
}