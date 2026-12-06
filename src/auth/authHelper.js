const AUTHORIZE_URL = "https://id.twitch.tv/oauth2/authorize";
export const TOKEN_EXPIRY_BUFFER_MS = 60 * 1000; // treat token as expired 1 minute early

// builds the Twitch login page URL for the implicit grant flow
export function buildAuthorizeUrl({ clientId, redirectUri, state, forceVerify = false }) {
    const params = new URLSearchParams({
        response_type: "token",
        client_id: clientId,
        redirect_uri: redirectUri,
        scope: "", // no scopes needed: /users and /streams are public data
        state,
        force_verify: String(forceVerify),
    });
    return `${AUTHORIZE_URL}?${params}`;
}

// reads the access token from the URL Twitch redirected back to
export function parseAuthRedirect(redirectUrl, expectedState) {
    const url = new URL(redirectUrl);
    const error = url.searchParams.get("error");
    if (error) {
        throw new Error(`Twitch login failed: ${url.searchParams.get("error_description") ?? error}`);
    }
    const params = new URLSearchParams(url.hash.slice(1)); // drop the leading "#"
    if (params.get("state") !== expectedState) {
        throw new Error("Twitch login failed: state mismatch");
    }
    const token = params.get("access_token");
    if (!token) {
        throw new Error("Twitch login failed: no access token returned");
    }
    return token;
}

// expiresInSeconds comes from /validate; 0 means Twitch gave no expiry
export function computeExpiry(expiresInSeconds, now) {
    return expiresInSeconds > 0 ? now + expiresInSeconds * 1000 : null;
}

// true if the token can still be used (null expiry = no known expiry)
export function isTokenFresh(expiry, now) {
    return expiry === null || now < expiry - TOKEN_EXPIRY_BUFFER_MS;
}
