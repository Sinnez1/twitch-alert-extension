import { CLIENT_ID, CLIENT_SECRET } from "../config.js";
import { Logger } from "../utils/logger.js";

const TOKEN_URL = "https://id.twitch.tv/oauth2/token";
const TOKEN_BUFFER = 60 * 1000; // refresh token 1 minute before expiry

const logger = new Logger("Auth");

// get auth token
export async function getToken() {
    const { twitchToken, tokenExpiry } = await chrome.storage.local.get(["twitchToken", "tokenExpiry"]);
    if (twitchToken && tokenExpiry && Date.now() < tokenExpiry - TOKEN_BUFFER) {
        return twitchToken;
    }
    const body = new URLSearchParams({
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        grant_type: "client_credentials",
    });
    try {
        const response = await fetch(TOKEN_URL, {
            method: "POST",
            body: body,
        });
        if (!response.ok) {
            throw new Error(`Status: ${response.status}`);
        }
        const data = await response.json();
        const token = data.access_token; //set token
        const expiryTime = Date.now() + data.expires_in * 1000; //set expiry

        await chrome.storage.local.set({ twitchToken: token, tokenExpiry: expiryTime });

        return token;
    } catch (error) {
        logger.error("Failed to get token:", error);
        throw error;
    }
}
