import { CLIENT_ID } from "../config.js";
import { Logger } from "../utils/logger.js";
import { buildAuthorizeUrl, parseAuthRedirect, computeExpiry, isTokenFresh } from "./authHelper.js";

const VALIDATE_URL = "https://id.twitch.tv/oauth2/validate";
const REVOKE_URL = "https://id.twitch.tv/oauth2/revoke";
const VALIDATE_INTERVAL_MS = 60 * 60 * 1000; // Twitch requires validating user tokens hourly
const SILENT_LOGIN_TIMEOUT_MS = 5000;
const TOKEN_KEYS = ["authToken", "authTokenExpiry", "authTokenValidatedAt"];

const logger = new Logger("Auth");
let pendingToken = null; // shared promise so parallel requests don't each start a login

export class NotLoggedInError extends Error {
    constructor(message = "Not logged in to Twitch") {
        super(message);
        this.name = "NotLoggedInError";
    }
}

// asks Twitch if the token is still valid; returns its info, or null if invalid
async function validateToken(token) {
    const response = await fetch(VALIDATE_URL, {
        headers: { Authorization: `OAuth ${token}` },
    });
    if (response.status === 401) {
        return null;
    }
    if (!response.ok) {
        throw new Error(`Token validation failed, Status: ${response.status}`);
    }
    return response.json(); // { client_id, login, user_id, scopes, expires_in }
}

async function saveToken(token, expiresInSeconds) {
    const now = Date.now();
    await chrome.storage.local.set({
        authToken: token,
        authTokenExpiry: computeExpiry(expiresInSeconds, now),
        authTokenValidatedAt: now,
    });
}

export async function clearToken() {
    await chrome.storage.local.remove(TOKEN_KEYS);
}

// opens Twitch login; interactive=false only succeeds if Twitch approves without showing a page
export async function login(interactive) {
    const state = crypto.randomUUID();
    const url = buildAuthorizeUrl({
        clientId: CLIENT_ID,
        redirectUri: chrome.identity.getRedirectURL(),
        state,
        forceVerify: interactive,
    });

    const redirectUrl = await chrome.identity.launchWebAuthFlow({
        url,
        interactive,
        abortOnLoadForNonInteractive: true,
        timeoutMsForNonInteractive: SILENT_LOGIN_TIMEOUT_MS,
    });

    const token = parseAuthRedirect(redirectUrl, state);
    const info = await validateToken(token);

    if (!info) {
        throw new Error("Twitch login failed: new token is invalid");
    }

    await saveToken(token, info.expires_in);
    await chrome.storage.local.remove("loggedOutByUser");
    logger.info(`Logged in as ${info.login}`);
    return token;
}

async function getValidToken() {
    const {
        authToken,
        authTokenExpiry,
        authTokenValidatedAt = 0,
        loggedOutByUser = false,
    } = await chrome.storage.local.get([...TOKEN_KEYS, "loggedOutByUser"]);

    if (loggedOutByUser) {
        throw new NotLoggedInError();
    }

    const now = Date.now();
    if (authToken && isTokenFresh(authTokenExpiry, now)) {
        if (now - authTokenValidatedAt < VALIDATE_INTERVAL_MS) {
            return authToken;
        }
        const info = await validateToken(authToken);
        if (info) {
            await saveToken(authToken, info.expires_in);
            return authToken;
        }
        logger.info("Stored token is no longer valid");
    }

    await clearToken();
    try {
        return await login(false);
    } catch (error) {
        logger.warn("Silent login failed:", error.message);
        throw new NotLoggedInError();
    }
}

// returns a usable token, or throws NotLoggedInError if the user must log in
export function getToken() {
    pendingToken ??= getValidToken().finally(() => {
        pendingToken = null;
    });
    return pendingToken;
}

export async function logout() {
    const { authToken } = await chrome.storage.local.get("authToken");
    await clearToken();
    await chrome.storage.local.set({ loggedOutByUser: true });
    if (!authToken) {
        return;
    }
    try {
        await fetch(REVOKE_URL, {
            method: "POST",
            body: new URLSearchParams({ client_id: CLIENT_ID, token: authToken }),
        });
    } catch (error) {
        logger.warn("Token revoke failed:", error);
    }
}
