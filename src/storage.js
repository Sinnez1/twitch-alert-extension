import { Logger } from "./utils/logger.js";
const logger = new Logger("Storage");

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

// sets twitch users in local storage
export async function setTwitchUsers(twitchUsers) {
    logger.info("Setting twitch users in local storage");
    await chrome.storage.local.set({ twitchUsers });
}

// return live streams that have already been notified to user
export async function getNotifiedStreamIds() {
    const { notifiedStreamIds = {} } = await chrome.storage.local.get("notifiedStreamIds");
    return notifiedStreamIds;
}

// used for the popup.html, liveStreams is also saved in same loop for cheaper calls
export async function setPopupNotifiedStream( {notifiedStreamIds, liveStreams} ) {
    await chrome.storage.local.set({ 
        notifiedStreamIds: notifiedStreamIds,
        liveStreams: liveStreams,
        lastChecked: Date.now() // to store the last time streams were checked, meant to show in popup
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

