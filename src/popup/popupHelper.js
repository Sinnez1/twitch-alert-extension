const LIVE_STREAM_LINK = "https://twitch.tv/";
const VIEWER_ICON_SRC = "icons/person-icon.svg";

export function sortByLiveStatus(twitchUsers, liveStreams) {
    return [...twitchUsers].sort((a, b) => {
        const aLive = liveStreams[a.id] ? 1 : 0;
        const bLive = liveStreams[b.id] ? 1 : 0;
        return bLive - aLive;
    });
}

function createViewCount(viewerCount) {
    const span = document.createElement("span");
    span.className = "viewers";

    const icon = document.createElement("img");
    icon.src = VIEWER_ICON_SRC;
    icon.alt = "👤";
    icon.className = "viewer-icon";

    span.append(icon, ` ${viewerCount}`);
    return span;
}

export function renderChannelRow(user, stream) {
    const channelDiv = document.createElement("div");
    channelDiv.className = "channel";

    const nameLink = document.createElement("a");
    nameLink.href = `${LIVE_STREAM_LINK}${user.login}`;
    nameLink.target = "_blank";
    nameLink.style.textDecoration = "none";
    nameLink.rel = "noopener noreferrer"; //prevents url hijacking and omits tracking headers
    if (stream) {
        nameLink.className = "live";
        nameLink.textContent = `● ${user.displayName}`;

        const titleDiv = document.createElement("div");

        const statsDiv = document.createElement("div");
        const gameSpan = document.createElement("span");
        const viewersSpan = createViewCount(stream.viewerCount);

        statsDiv.className = "stats";
        titleDiv.className = "title";
        titleDiv.textContent = stream.title;
        gameSpan.className = "gameTitle";
        gameSpan.textContent = stream.gameName;

        statsDiv.append(gameSpan, viewersSpan);
        channelDiv.append(nameLink, titleDiv, statsDiv);
    } else {
        nameLink.className = "offline";
        nameLink.textContent = `○ ${user.displayName}`;
        channelDiv.appendChild(nameLink);
    }
    return channelDiv;
}

export function showRefreshFailed(btn) {
    btn.textContent = "Refresh failed";
    setTimeout(() => {
        btn.textContent = "Refresh";
    }, 5000);
}
