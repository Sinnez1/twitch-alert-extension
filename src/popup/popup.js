import { getTwitchUsers, getLiveStreams, getLastChecked, getAuthState, AUTH_STATE } from "../storage.js";
import { renderChannelRow, sortByLiveStatus, showRefreshFailed } from "./popupHelper.js";

// loads the popup based on desired channels in options
async function renderPopup() {
    const twitchUsers = await getTwitchUsers();
    const liveStreams = await getLiveStreams();
    const lastChecked = await getLastChecked();

    const channelListElements = document.getElementById("channelList");
    channelListElements.textContent = "";
    if (twitchUsers.length === 0) {
        channelListElements.textContent = "No channels to track.";
        return;
    }

    // live channels appear first
    const sortedUsers = sortByLiveStatus(twitchUsers, liveStreams);

    for (const user of sortedUsers) {
        const stream = liveStreams[user.id];

        channelListElements.append(renderChannelRow(user, stream));
    }
    const lastCheckedElement = document.getElementById("lastChecked");
    lastCheckedElement.textContent = lastChecked
        ? `Last checked: ${new Date(lastChecked).toLocaleTimeString()}`
        : "Last checked: never";
}

const loginView = document.getElementById("loginView");
const mainView = document.getElementById("mainView");

//shows login button or channel list depending on auth state
async function init() {
    const loggedIn = (await getAuthState()) === AUTH_STATE.LOGGED_IN;
    loginView.hidden = loggedIn;
    mainView.hidden = !loggedIn;
    if (loggedIn) {
        await renderPopup();
    }
}

const loginBtn = document.getElementById("loginBtn");
loginBtn.addEventListener("click", async () => {
    loginBtn.disabled = true;
    loginBtn.textContent = "Opening Twitch...";
    //popup closes when Twitch window opens; background finishes login
    const response = await chrome.runtime.sendMessage({ type: "LOGIN" }).catch(() => null);
    if (response?.success) {
        await init();
    } else {
        loginBtn.disabled = false;
        loginBtn.textContent = "Login failed, try again";
    }
});

const logoutBtn = document.getElementById("logoutBtn");
logoutBtn.addEventListener("click", async () => {
    await chrome.runtime.sendMessage({ type: "LOGOUT" });
    await init();
});

const btn = document.getElementById("refreshBtn");
// refresh button for popup list
btn.addEventListener("click", async () => {
    btn.disabled = true;
    btn.textContent = "Refreshing...";

    try {
        const response = await chrome.runtime.sendMessage({
            type: "MANUAL_REFRESH",
        });
        if (response && response.success) {
            await init();
            btn.textContent = "Refresh";
        } else {
            showRefreshFailed(btn);
        }
    } catch (e) {
        console.error("Refresh message failed: ", e);
        showRefreshFailed(btn);
    } finally {
        btn.disabled = false; // clean up in case other functions get stuck and don't re-enable the button
    }
});

const optionsBtn = document.getElementById("optionsBtn");
optionsBtn.addEventListener("click", () => {
    chrome.runtime.openOptionsPage();
});

init();
