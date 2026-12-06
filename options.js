const EXPORT_LINK_TIMEOUT = 100; // 100ms for link
const INDENTATION_SPACE = 4; // 4 spaces for json indentation
const STATUS_MSG_TIMEOUT = 3000; // 3 seconds for status message

const channelListElements = document.getElementById("channelList");
const statusElements = document.getElementById("status");
const CHANNEL_NAME_PATTERN = /^[a-z0-9_]{1,25}$/; // Twitch login rules
let statusTimer;

// splits raw input into valid names and rejected entries
function partitionChannels(rawChannels) {
    const valid = [];
    const rejected = [];
    for (const raw of rawChannels) {
        if (typeof raw !== "string") {
            rejected.push(JSON.stringify(raw)); // prevents type error with trim()
            continue;
        }
        const name = raw.trim().toLowerCase();
        if (name.length === 0) {
            continue;
        }
        if (CHANNEL_NAME_PATTERN.test(name)) {
            valid.push(name);
        } else {
            rejected.push(raw.trim());
        }
    }
    return { valid, rejected };
}

function showStatus(msg) {
    statusElements.textContent = msg;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => {
        statusElements.textContent = "";
    }, STATUS_MSG_TIMEOUT);
}

function describeRejected(rejected) {
    return rejected.length > 0 ? ` Skipped invalid: ${rejected.join(", ")}` : "";
}

async function saveChannels(channels) {
    const { valid, rejected } = partitionChannels(channels);
    const sortedChannels = [...new Set(valid)].sort();
    await chrome.storage.sync.set({ channels: sortedChannels });
    return { channels: sortedChannels, rejected };
}

async function getChannels() {
    const { channels = [] } = await chrome.storage.sync.get("channels");
    return channels;
}

// gets current channel list from storage and adds new channels to it
async function updateChannelList(newChannels) {
    const channels = await getChannels();
    const additions = Array.isArray(newChannels) ? newChannels : [newChannels]; // converts to an array if its a single channel
    return saveChannels([...channels, ...additions]);
}

// create a channel list item for all channels
async function renderChannelList() {
    const channels = await getChannels();
    channelListElements.innerHTML = "";
    channels.forEach((channel) => {
        const li = document.createElement("li");
        li.textContent = channel;
        const removeButton = document.createElement("button");
        removeButton.textContent = "X";
        removeButton.addEventListener("click", async () => {
            const updatedChannels = channels.filter((c) => c !== channel);
            await saveChannels(updatedChannels);
            renderChannelList();
        });
        li.appendChild(removeButton);
        channelListElements.appendChild(li);
    });
}

// add a single channel
document.getElementById("addBtn").addEventListener("click", async () => {
    const input = document.getElementById("channelInput");
    const name = input.value.trim();
    if (!name) {
        return;
    }
    const { rejected } = await updateChannelList(name);
    if (rejected.length > 0) {
        showStatus(`Invalid channel name: ${name}`);
        return;
    }
    input.value = "";
    renderChannelList();
    showStatus(`Added channel: ${name}`);
});

// add multiple channels from bulk add
document.getElementById("bulkAddBtn").addEventListener("click", async () => {
    const input = document.getElementById("bulkChannelInput");
    const rawInput = input.value;
    const names = rawInput
        .split(/[,\n]+/)
        .map((name) => name.trim())
        .filter((name) => name.length > 0);
    if (names.length === 0) {
        return;
    }
    const { rejected } = await updateChannelList([...names]);
    input.value = rejected.join(", ");
    renderChannelList();
    const addedCount = names.length - rejected.length;
    showStatus(`Added ${addedCount} channel(s).${describeRejected(rejected)}`);
});

function exportToJsonFile(jsonData) {
    const jsonString = JSON.stringify(jsonData, null, INDENTATION_SPACE);
    const blob = new Blob([jsonString], {
        type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "wanted-channels.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), EXPORT_LINK_TIMEOUT); // ensure the URL is revoked after the download has started
}

// export button to get current channel list as json
document.getElementById("exportBtn").addEventListener("click", async () => {
    const channels = await getChannels();
    exportToJsonFile(channels);
});

// import button to load a json file and add channels to the list
document.getElementById("importBtn").addEventListener("click", () => {
    document.getElementById("importFile").click();
});

document.getElementById("importFile").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) {
        return;
    }
    try {
        const text = await file.text();
        const importedJSON = JSON.parse(text);
        if (!Array.isArray(importedJSON)) {
            throw new Error("JSON should be an array of channel names.");
        }
        const { rejected } = await updateChannelList(importedJSON);
        renderChannelList();
        const importedCount = importedJSON.length - rejected.length;
        showStatus(`Imported ${importedCount} channel(s).${describeRejected(rejected)}`);
    } catch (err) {
        console.error("Import failed:", err);
        showStatus("Import failed: invalid file.");
    }
    e.target.value = "";
});

// populates the list upon opening page
renderChannelList();
