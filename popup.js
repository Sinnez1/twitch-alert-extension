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
        const div = document.createElement("div");
        div.className = "channel";

        let nameSpan = document.createElement("span");
        if (stream) {
            nameSpan.className = "live";
            nameSpan.textContent = `● ${stream.userName}`;

            const titleDiv = document.createElement("div");
            titleDiv.className = "title";
            titleDiv.textContent = stream.title;

            div.appendChild(nameSpan);
            div.appendChild(titleDiv);
        } else {
            nameSpan.className = "offline";
            nameSpan.textContent = `○ ${user.displayName}`;
            div.appendChild(nameSpan);
        }
        channelListElements.append(div);
    }
    const lastCheckedElement = document.getElementById("lastChecked");
    lastCheckedElement.textContent = `Last checked: ${new Date(lastChecked).toLocaleTimeString()}`;
}

renderPopup();
