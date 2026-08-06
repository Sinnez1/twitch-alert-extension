const LIVE_STREAM_LINK = "https://twitch.tv/";

export function sortByLiveStatus(twitchUsers, liveStreams) {
    return [...twitchUsers].sort((a, b) => {
        const aLive = liveStreams[a.id] ? 1 : 0;
        const bLive = liveStreams[b.id] ? 1 : 0;
        return bLive - aLive;
    });
}

export function renderChannelRow(user, stream) {
    const channelDiv = document.createElement("div");
    channelDiv.className = "channel";

    let nameSpan = document.createElement("a");
    nameSpan.href = `${LIVE_STREAM_LINK}${user.login}`;
    nameSpan.target = "_blank";
    nameSpan.style.cursor = "pointer";
    nameSpan.style = "text-decoration:none";
    nameSpan.rel = "noopener noreferrer"; //prevents url hijacking and omits tracking headers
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

        statsDiv.append(gameSpan, viewersSpan);
        channelDiv.append(nameSpan, titleDiv, statsDiv);
    } else {
        nameSpan.className = "offline";
        nameSpan.textContent = `○ ${user.displayName}`;
        channelDiv.appendChild(nameSpan);
    }
    return channelDiv;
}

export function showRefreshFailed(btn) {
    btn.textContent = "Refresh failed";
    setTimeout(() => {
        btn.textContent = "Refresh";
    }, 5000);
}