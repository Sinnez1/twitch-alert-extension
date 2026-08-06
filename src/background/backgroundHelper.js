const NOTIF_LIVE_PREFIX = "live-";

export function parseStreamLoginFromNotificationId(notificationId) {
    return notificationId.slice(NOTIF_LIVE_PREFIX.length);
}