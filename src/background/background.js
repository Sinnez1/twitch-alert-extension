import { CLIENT_ID, CLIENT_SECRET } from "../config.js";
import { getToken } from "../auth.js";
import { requestTwitchApi, getUserIds } from "../twitch.js";
import { getTrackedChannels, getTwitchUsers, setTwitchUsers, getNotifiedStreamIds, setPopupNotifiedStream } from "../storage.js";
import { parseStreamLoginFromNotificationId } from "./backgroundHelper.js";
import { Logger } from "../utils/logger.js";

const TWITCH_PAGE = "https://twitch.tv/";
const logger = new Logger("Background");


// query stream status by their unique ids for channels and store in local storage
async function checkStreams() {
    const channels = await getTrackedChannels();
    if (channels.length === 0) {
        logger.warn("No channels to track.");
        return;
    }

    let twitchUsers = await getTwitchUsers();

    // rebuild id list if tracked channels have changed compared to local storage
    const cachedLogins = new Set(twitchUsers.map(user => user.login));
    const wantedLogins = new Set(channels.map(channel => channel.toLowerCase()));
    const loginsMatch = cachedLogins.size === wantedLogins.size 
                        && [...wantedLogins].every(login => cachedLogins.has(login));

    //if mismatch, rebuild the twitchUsers list and store it in local storage
    if (!loginsMatch) {
        twitchUsers = await getUserIds(channels);
        logger.info("Rebuilding wanted user list");
        await setTwitchUsers(twitchUsers);
    }

    if (twitchUsers.length === 0) {
        logger.warn("No valid Twitch users resolved.");
        return;
    }

    const query = twitchUsers.map(user => `user_id=${user.id}`).join('&');
    const { data } = await requestTwitchApi(`streams?${query}`);
    const { notifiedStreamIds = {} } = await getNotifiedStreamIds();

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
            logger.info(`Displaying new notification for ${stream.user_name}: ${stream.title}`);
            chrome.notifications.create(`live-${stream.user_login}`, {
                type: "basic",
                iconUrl: "../../icons/TwPing_128.png",
                title: `${stream.user_name} is live!`,
                message: stream.title
            });
        }
    }
    logger.info("Current stream Ids: ", currentStreamIds);
    await setPopupNotifiedStream({ notifiedStreamIds: currentStreamIds, liveStreams });
}

// opens the twitch page if we click on notification
chrome.notifications.onClicked.addListener((notificationId) => {
    const userLogin = parseStreamLoginFromNotificationId(notificationId); //extract streamers user login after "live-"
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
        logger.error("Setup failure: ", error)
    }
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name !== "checkLive") return;
    try {
        await checkStreams();
    } catch (error) {
        logger.error("Error checking streams:", error);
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
        logger.error("Manual refresh failed: ", e);
        sendResponse({
            success: false
        });
    }

}
