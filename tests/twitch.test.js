import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { getStreams, requestTwitchApi } from "../src/twitch.js";
import { clearToken, getToken } from "../src/auth/auth.js";
import { jsonResponse } from "./helpers/chromeMock.js";

// replace the whole auth module: these tests are about twitch.js only
vi.mock("../src/auth/auth.js", () => ({
    getToken: vi.fn(async () => "token"),
    clearToken: vi.fn(async () => {}),
}));

beforeEach(() => {
    vi.stubGlobal(
        "fetch",
        vi.fn(async () => jsonResponse(200, { data: [] }))
    );
    vi.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.clearAllMocks();
});

describe("getStreams", () => {
    test("splits user ids into requests of at most 100 and merges results", async () => {
        fetch.mockImplementation(async (url) => {
            const firstId = new URL(url).searchParams.getAll("user_id")[0];
            return jsonResponse(200, { data: [{ user_id: firstId }] });
        });
        const ids = Array.from({ length: 150 }, (_, i) => String(i));

        const streams = await getStreams(ids);

        const urls = fetch.mock.calls.map(([url]) => new URL(url));
        expect(urls).toHaveLength(2);
        expect(urls[0].searchParams.getAll("user_id")).toHaveLength(100);
        expect(urls[1].searchParams.getAll("user_id")).toHaveLength(50);
        expect(urls[0].searchParams.get("first")).toBe("100");
        expect(streams.map((stream) => stream.user_id)).toEqual(["0", "100"]);
    });

    test("sends no request for an empty list", async () => {
        await expect(getStreams([])).resolves.toEqual([]);
        expect(fetch).not.toHaveBeenCalled();
    });
});

describe("requestTwitchApi", () => {
    test("on 401 clears the token and retries exactly once", async () => {
        fetch.mockResolvedValueOnce(jsonResponse(401));
        await expect(requestTwitchApi("streams")).resolves.toEqual({ data: [] });
        expect(clearToken).toHaveBeenCalledOnce();
        expect(getToken).toHaveBeenCalledTimes(2);
        expect(fetch).toHaveBeenCalledTimes(2);
    });

    test("throws on a second failure instead of looping", async () => {
        fetch.mockResolvedValue(jsonResponse(401));
        await expect(requestTwitchApi("streams")).rejects.toThrow("Status: 401");
        expect(fetch).toHaveBeenCalledTimes(2);
    });
});
