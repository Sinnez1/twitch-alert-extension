import { CLIENT_ID } from "./config.js";
import { getToken } from "./auth/auth.js";
import { Logger } from "./utils/logger.js";
import { splitIntoChunks } from "./utils/array.js";

const API_BASE = "https://api.twitch.tv/helix/";
const logger = new Logger("Twitch");
const MAX_IDS_PER_REQUEST = 100; // Twitch API limit for /users and /streams endpoints

async function twitchApiRequest(endpoint, accessToken) {
    return fetch(`${API_BASE}${endpoint}`, {
        headers: {
            Authorization: `Bearer ${accessToken}`,
            "Client-Id": CLIENT_ID,
        },
    });
}

// common function to request from Twitch API
export async function requestTwitchApi(endpoint) {
    let accessToken = await getToken();
    let response = await twitchApiRequest(endpoint, accessToken);

    // try to get a new token if unauthorised
    if (response.status === 401) {
        await chrome.storage.local.remove(["twitchToken", "tokenExpiry"]);
        accessToken = await getToken();
        response = await twitchApiRequest(endpoint, accessToken);
    }

    logger.info(
        "Rate limit:",
        response.headers.get("Ratelimit-Limit"),
        "Remaining:",
        response.headers.get("Ratelimit-Remaining"),
        "Resets at:",
        new Date(response.headers.get("Ratelimit-Reset") * 1000).toLocaleTimeString()
    );

    if (!response.ok) {
        logger.error(`Twitch API Error, Status: ${response.status}`);
        throw new Error(`Twitch API Error, Status: ${response.status}`);
    }
    return response.json();
}

// get unique user id for channels
export async function getUserIds(channels) {
    const logins = channels.map((channel) => channel.toLowerCase());
    const responses = await Promise.all(
        splitIntoChunks(logins, MAX_IDS_PER_REQUEST).map((chunk) =>
            requestTwitchApi(`users?${chunk.map((login) => `login=${login}`).join("&")}`)
        )
    );
    const data = responses.flatMap((response) => response.data);
    const found = new Set(data.map((user) => user.login.toLowerCase()));
    for (const login of logins) {
        if (!found.has(login)) {
            logger.warn(`Unknown Twitch user: ${login}`); // tell user if channel is gone (renamed or deleted)
        }
    }
    return data.map((user) => ({
        id: user.id,
        login: user.login.toLowerCase(),
        displayName: user.display_name,
    }));
}

// get live streams for a list of user ids (offline streams excluded)
export async function getStreams(userIds) {
    const responses = await Promise.all(
        splitIntoChunks(userIds, MAX_IDS_PER_REQUEST).map((chunk) =>
            requestTwitchApi(`streams?first=${MAX_IDS_PER_REQUEST}&${chunk.map((id) => `user_id=${id}`).join("&")}`)
        )
    );
    return responses.flatMap((response) => response.data);
}
