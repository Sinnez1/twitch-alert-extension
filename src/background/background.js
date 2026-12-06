import { getUserIds, getStreams } from "../twitch.js";
import {
    getTrackedChannels,
    getTwitchUsers,
    setTwitchUsers,
    getResolvedLogins,
    getNotifiedStreamIds,
    setPopupNotifiedStream,
} from "../storage.js";
import { parseStreamLoginFromNotificationId, normalizeLogins, areLoginsEqual } from "./backgroundHelper.js";
import { Logger } from "../utils/logger.js";

const TWITCH_PAGE = "https://twitch.tv/";
const logger = new Logger("Background");
const ALARM_NAME = "checkLive";
const CHECK_INTERVAL_MINUTES = 1;

// query stream status by their unique ids for channels and store in local storage
async function checkStreams() {
    const channels = await getTrackedChannels();
    if (channels.length === 0) {
        logger.warn("No channels to track.");
        return;
    }

    let twitchUsers = await getTwitchUsers();
    const resolvedLogins = await getResolvedLogins(); // gets the resolved logins from local storage

    // only call Twitch API if tracked channel changes from what was previously asked
    if (!areLoginsEqual(channels, resolvedLogins)) {
        logger.info("Tracked channels changed, rebuilding wanted user list");
        twitchUsers = await getUserIds(channels); // calls Twitch /users API
        await setTwitchUsers(twitchUsers, normalizeLogins(channels));
    }

    if (twitchUsers.length === 0) {
        logger.warn("No valid Twitch users resolved.");
        return;
    }

    const streams = await getStreams(twitchUsers.map((user) => user.id)); // calls Twitch /streams API
    const notifiedStreamIds = await getNotifiedStreamIds();

    const currentStreamIds = {};
    const liveStreams = {}; // holds streams that are currently live
    for (const stream of streams) {
        const userId = stream.user_id;
        currentStreamIds[userId] = stream.id;
        liveStreams[userId] = {
            userName: stream.user_name,
            title: stream.title,
            gameName: stream.game_name,
            viewerCount: stream.viewer_count,
            startedAt: stream.started_at,
        };

        if (notifiedStreamIds[userId] !== stream.id) {
            logger.info(`Displaying new notification for ${stream.user_name}: ${stream.title}`);
            chrome.notifications.create(`live-${stream.user_login}`, {
                type: "basic",
                iconUrl: chrome.runtime.getURL("icons/TwPing_128.png"),
                title: `${stream.user_name} is live!`,
                message: stream.title,
            });
        }
    }
    logger.info("Current stream Ids: ", currentStreamIds);
    await setPopupNotifiedStream({ notifiedStreamIds: currentStreamIds, liveStreams });
}

// opens the twitch page if we click on notification
chrome.notifications.onClicked.addListener((notificationId) => {
    const userLogin = parseStreamLoginFromNotificationId(notificationId); //extract streamers user login after "live-"
    chrome.tabs.create({
        url: `${TWITCH_PAGE}${userLogin}`,
    });
    chrome.notifications.clear(notificationId);
});

// create alarm first before checking streams
async function setup() {
    await chrome.alarms.create(ALARM_NAME, { periodInMinutes: CHECK_INTERVAL_MINUTES });
    try {
        await checkStreams();
    } catch (error) {
        logger.error("Initial check failed: ", error);
    }
}

chrome.runtime.onInstalled.addListener(setup); // extension install, update, reload
chrome.runtime.onStartup.addListener(setup); // browser start

chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name !== ALARM_NAME) return;
    try {
        await checkStreams();
    } catch (error) {
        logger.error("Error checking streams:", error);
    }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === "MANUAL_REFRESH") {
        handleManualRefresh(sendResponse);
        return true;
    }
});

async function handleManualRefresh(sendResponse) {
    try {
        await checkStreams();
        sendResponse({
            success: true,
        });
    } catch (e) {
        logger.error("Manual refresh failed: ", e);
        sendResponse({
            success: false,
        });
    }
}
