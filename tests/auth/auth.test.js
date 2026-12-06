import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { getToken, logout, NotLoggedInError } from "../../src/auth/auth.js";
import { createChromeMock, jsonResponse } from "../helpers/chromeMock.js";

const HOUR = 60 * 60 * 1000;
let chromeMock;

// fake Twitch approval: echoes back the state from the login URL, like Twitch does
function approveLogin(token = "new-token") {
    return async ({ url }) => {
        const state = new URL(url).searchParams.get("state");
        return `https://test-id.chromiumapp.org/#access_token=${token}&state=${state}`;
    };
}

function storeToken({ validatedAt = Date.now() } = {}) {
    Object.assign(chromeMock.store, {
        authToken: "stored-token",
        authTokenExpiry: Date.now() + 4 * HOUR,
        authTokenValidatedAt: validatedAt,
    });
}

beforeEach(() => {
    chromeMock = createChromeMock();
    vi.stubGlobal("chrome", chromeMock);
    vi.stubGlobal(
        "fetch",
        vi.fn(async () => jsonResponse(200, { login: "tester", expires_in: 3600 }))
    );
    vi.spyOn(console, "log").mockImplementation(() => {}); // silence Logger output
    vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

describe("getToken", () => {
    test("uses a recently validated token without any network call", async () => {
        storeToken();
        await expect(getToken()).resolves.toBe("stored-token");
        expect(fetch).not.toHaveBeenCalled();
        expect(chrome.identity.launchWebAuthFlow).not.toHaveBeenCalled();
    });

    test("re-validates a token last checked over an hour ago", async () => {
        storeToken({ validatedAt: Date.now() - HOUR - 1 });
        await expect(getToken()).resolves.toBe("stored-token");
        expect(fetch).toHaveBeenCalledOnce();
        expect(chromeMock.store.authTokenValidatedAt).toBeGreaterThan(Date.now() - 1000);
    });

    test("logs in silently when Twitch rejects the stored token", async () => {
        storeToken({ validatedAt: 0 });
        fetch.mockResolvedValueOnce(jsonResponse(401)); // stored token is dead
        chrome.identity.launchWebAuthFlow.mockImplementation(approveLogin());
        await expect(getToken()).resolves.toBe("new-token");
        expect(chrome.identity.launchWebAuthFlow).toHaveBeenCalledWith(expect.objectContaining({ interactive: false }));
    });

    test("throws NotLoggedInError when silent login fails", async () => {
        chrome.identity.launchWebAuthFlow.mockRejectedValue(new Error("User interaction required."));
        await expect(getToken()).rejects.toBeInstanceOf(NotLoggedInError);
    });

    test("does not log in silently after the user logged out", async () => {
        chromeMock.store.loggedOutByUser = true;
        await expect(getToken()).rejects.toBeInstanceOf(NotLoggedInError);
        expect(chrome.identity.launchWebAuthFlow).not.toHaveBeenCalled();
    });

    test("parallel calls share a single login", async () => {
        chrome.identity.launchWebAuthFlow.mockImplementation(approveLogin());
        const tokens = await Promise.all([getToken(), getToken(), getToken()]);
        expect(tokens).toEqual(["new-token", "new-token", "new-token"]);
        expect(chrome.identity.launchWebAuthFlow).toHaveBeenCalledOnce();
    });

    test("a network error is not treated as logged out", async () => {
        storeToken({ validatedAt: 0 });
        fetch.mockRejectedValueOnce(new TypeError("Failed to fetch"));
        await expect(getToken()).rejects.toBeInstanceOf(TypeError);
        expect(chromeMock.store.authToken).toBe("stored-token"); // token kept for when we're back online
    });
});

describe("logout", () => {
    test("clears the token, blocks silent login and revokes it at Twitch", async () => {
        storeToken();
        await logout();
        expect(chromeMock.store.authToken).toBeUndefined();
        expect(chromeMock.store.loggedOutByUser).toBe(true);
        expect(fetch).toHaveBeenCalledWith(
            "https://id.twitch.tv/oauth2/revoke",
            expect.objectContaining({ method: "POST" })
        );
    });
});
