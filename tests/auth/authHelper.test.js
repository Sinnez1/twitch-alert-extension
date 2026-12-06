import { describe, expect, test } from "vitest";
import {
    buildAuthorizeUrl,
    parseAuthRedirect,
    computeExpiry,
    isTokenFresh,
    TOKEN_EXPIRY_BUFFER_MS,
} from "../../src/auth/authHelper.js";

const REDIRECT = "https://abc.chromiumapp.org/";

describe("buildAuthorizeUrl", () => {
    test("includes the implicit grant parameters", () => {
        const url = new URL(buildAuthorizeUrl({ clientId: "cid", redirectUri: REDIRECT, state: "s1" }));
        expect(`${url.origin}${url.pathname}`).toBe("https://id.twitch.tv/oauth2/authorize");
        expect(url.searchParams.get("response_type")).toBe("token");
        expect(url.searchParams.get("client_id")).toBe("cid");
        expect(url.searchParams.get("redirect_uri")).toBe(REDIRECT);
        expect(url.searchParams.get("state")).toBe("s1");
        expect(url.searchParams.get("force_verify")).toBe("false");
    });
    test("sets force_verify when asked", () => {
        const url = new URL(
            buildAuthorizeUrl({ clientId: "cid", redirectUri: REDIRECT, state: "s1", forceVerify: true })
        );
        expect(url.searchParams.get("force_verify")).toBe("true");
    });
});

describe("parseAuthRedirect", () => {
    test("returns the token when state matches", () => {
        const url = `${REDIRECT}#access_token=tok123&scope=&state=s1&token_type=bearer`;
        expect(parseAuthRedirect(url, "s1")).toBe("tok123");
    });
    test("rejects a state mismatch", () => {
        const url = `${REDIRECT}#access_token=tok123&state=evil`;
        expect(() => parseAuthRedirect(url, "s1")).toThrow("state mismatch");
    });
    test("rejects a redirect without a token", () => {
        expect(() => parseAuthRedirect(`${REDIRECT}#state=s1`, "s1")).toThrow("no access token");
    });
    test("reports Twitch's error description", () => {
        const url = `${REDIRECT}?error=access_denied&error_description=The+user+denied+you+access&state=s1`;
        expect(() => parseAuthRedirect(url, "s1")).toThrow("The user denied you access");
    });
});

describe("computeExpiry", () => {
    test("converts seconds to an absolute time in ms", () => {
        expect(computeExpiry(3600, 1000)).toBe(1000 + 3600 * 1000);
    });
    test("returns null when Twitch gives no expiry", () => {
        expect(computeExpiry(0, 1000)).toBeNull();
    });
});

describe("isTokenFresh", () => {
    const expiry = 10_000_000;
    test("fresh before the buffer window", () => {
        expect(isTokenFresh(expiry, expiry - TOKEN_EXPIRY_BUFFER_MS - 1)).toBe(true);
    });
    test("stale inside the buffer window", () => {
        expect(isTokenFresh(expiry, expiry - TOKEN_EXPIRY_BUFFER_MS)).toBe(false);
    });
    test("null expiry counts as fresh, missing does not", () => {
        expect(isTokenFresh(null, Date.now())).toBe(true);
        expect(isTokenFresh(undefined, Date.now())).toBe(false);
    });
});
