import { Logger } from "./utils/logger.js";
const logger = new Logger("Storage");

export const AUTH_STATE = {
    LOGGED_IN: "logged_in",
    LOGGED_OUT: "logged_out",
};

// get tracked channels synced across devices
export async function getTrackedChannels() {
    const { channels = [] } = await chrome.storage.sync.get("channels");
    return channels;
}

// returns the twitch users locally
export async function getTwitchUsers() {
    const { twitchUsers = [] } = await chrome.storage.local.get("twitchUsers");
    return twitchUsers;
}

// sets twitch users in local storage and resolved list
export async function setTwitchUsers(twitchUsers, resolvedLogins) {
    logger.info("Setting twitch users in local storage");
    await chrome.storage.local.set({ twitchUsers, resolvedLogins });
}

// return live streams that have already been notified to user
export async function getNotifiedStreamIds() {
    const { notifiedStreamIds = {} } = await chrome.storage.local.get("notifiedStreamIds");
    return notifiedStreamIds;
}

// return the resolved logins
export async function getResolvedLogins() {
    const { resolvedLogins = [] } = await chrome.storage.local.get("resolvedLogins");
    return resolvedLogins;
}

// used for the popup.html, liveStreams is also saved in same loop for cheaper calls
export async function setPopupNotifiedStream({ notifiedStreamIds, liveStreams }) {
    await chrome.storage.local.set({
        notifiedStreamIds: notifiedStreamIds,
        liveStreams: liveStreams,
        lastChecked: Date.now(), // to store the last time streams were checked, meant to show in popup
    });
}

//get currently live streams for the popup
export async function getLiveStreams() {
    const { liveStreams = {} } = await chrome.storage.local.get("liveStreams");
    return liveStreams;
}

// get the last time streams were checked for the popup
export async function getLastChecked() {
    const { lastChecked } = await chrome.storage.local.get("lastChecked");
    return lastChecked;
}

// whether the user is logged in to Twitch; missing means a fresh install, so logged out
export async function getAuthState() {
    const { authState = AUTH_STATE.LOGGED_OUT } = await chrome.storage.local.get("authState");
    return authState;
}

export async function setAuthState(authState) {
    await chrome.storage.local.set({ authState });
}
