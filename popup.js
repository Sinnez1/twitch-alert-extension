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

    for (const user of twitchUsers) {
        const stream = liveStreams[user.id]
        const li = document.createElement("li");
        li.className = "channel";

        let nameSpan = document.createElement("span");
        if (stream) {
            nameSpan.className = "live";
            nameSpan.textContent = `● ${stream.userName}`;

            const titleDiv = document.createElement("div");
            titleDiv.className = "title";
            titleDiv.textContent = stream.title;

            li.appendChild(nameSpan);
            li.appendChild(titleDiv);
        } else {
            nameSpan.className = "offline";
            nameSpan.textContent = `○ ${user.displayName}`;
            li.appendChild(nameSpan);
        }
        channelListElements.append(li);
    }
    const lastCheckedElement = document.getElementById("lastChecked");
    lastChecked.textContent = `Last checked: ${new Date(lastChecked).toLocaleTimeString()}`;
}

renderPopup();
