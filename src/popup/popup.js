import { getTwitchUsers, getLiveStreams, getLastChecked } from "../storage.js";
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
            await renderPopup();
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

renderPopup();
