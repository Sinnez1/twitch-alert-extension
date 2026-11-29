const NOTIF_LIVE_PREFIX = "live-";

export function parseStreamLoginFromNotificationId(notificationId) {
    return notificationId.slice(NOTIF_LIVE_PREFIX.length);
}

// remove duplicate, lowercase, sorts so list is identical
export function normalizeLogins(channels) {
    return [...new Set(channels.map((channel) => channel.toLowerCase()))].sort();
}

// returns true if both lists have same logins
export function areLoginsEqual(list1, list2) {
    const normalizedList1 = normalizeLogins(list1);
    const normalizedList2 = normalizeLogins(list2);
    return (
        normalizedList1.length === normalizedList2.length &&
        normalizedList1.every((login, index) => login === normalizedList2[index])
    );
}
