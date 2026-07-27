const LIVE_STREAM_LINK = "https://twitch.tv/";


// loads the popup based on desired channels in options 
async function renderPopup() {
    const {
        twitchUsers = [],
        liveStreams = [],
        lastChecked
    } = await chrome.storage.local.get(['twitchUsers', 'liveStreams', 'lastChecked']);

    const channelListElements = document.getElementById('channelList');
    channelListElements.textContent = "";
    if (twitchUsers.length === 0) {
        channelListElements.textContent = "No channels to track.";
        return
    }

    // live channels appear first
    const sortedUsers = [...twitchUsers].sort((a, b) => {
        const aLive = liveStreams[a.id] ? 1 : 0;
        const bLive = liveStreams[b.id] ? 1 : 0;
        return bLive - aLive;
    })

    for (const user of sortedUsers) {
        const stream = liveStreams[user.id]
        const channelDiv = document.createElement("div");
        channelDiv.className = "channel";

        let nameSpan = document.createElement("a");
        nameSpan.href = `${LIVE_STREAM_LINK}${user.login}`;
        nameSpan.target = "_blank";
        nameSpan.style.cursor = "pointer";
        nameSpan.style = "text-decoration:none";
        nameSpan.rel = "noopener noreferrer";
        if (stream) {
            nameSpan.className = "live";
            nameSpan.textContent = `● ${user.displayName}`;

            const titleDiv = document.createElement("div");

            const statsDiv = document.createElement("div");
            statsDiv.className = "stats"
            const gameSpan = document.createElement("span")
            const viewersSpan = document.createElement("span")


            titleDiv.className = "title";
            titleDiv.textContent = stream.title;
            gameSpan.className = "gameTitle"
            gameSpan.textContent = stream.gameName;
            viewersSpan.className = "viewers"
            viewersSpan.innerHTML = `<img src="icons/person-icon.svg" alt="👤" id="viewer-icon"> ${stream.viewerCount}`;

            channelDiv.appendChild(nameSpan);
            channelDiv.appendChild(titleDiv);
            statsDiv.append(gameSpan);
            statsDiv.append(viewersSpan);

            channelDiv.append(statsDiv);
        } else {
            nameSpan.className = "offline";
            nameSpan.textContent = `○ ${user.displayName}`;
            channelDiv.appendChild(nameSpan);
        }
        channelListElements.append(channelDiv);
    }
    const lastCheckedElement = document.getElementById("lastChecked");
    lastCheckedElement.textContent = `Last checked: ${new Date(lastChecked).toLocaleTimeString()}`;
}

const btn = document.getElementById("refreshBtn");
// refresh button for popup list
btn.addEventListener("click", async () => {
    btn.disabled = true;
    btn.textContent = "Refreshing...";

    try {
        const response = await chrome.runtime.sendMessage( {
            type: "MANUAL_REFRESH"
        });
        if (response && response.success) {
            await renderPopup();
            btn.textContent = "Refresh"
        } else {
            btn.textContent = "Refresh failed";
            setTimeout(() => {
                btn.textContent = "Refresh";
            }, 5000);
        }
    } catch (e) {
        console.error("Refresh message failed: ", e);
        btn.textContent = "Refresh failed";
        setTimeout(() => {
            btn.textContent = "Refresh";
        }, 5000);
    }
    btn.disabled = false;
})

const optionsBtn = document.getElementById("optionsBtn")
optionsBtn.addEventListener("click", () => {
    chrome.runtime.openOptionsPage();
});


renderPopup();
