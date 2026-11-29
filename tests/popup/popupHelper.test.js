import { describe, expect, test } from "vitest";
import { sortByLiveStatus } from "../../src/popup/popupHelper.js";

describe("sortByLiveStatus", () => {
    test("returns empty array", () => {
        expect(sortByLiveStatus([], {})).toEqual([]);
    });

    test("returns array with single element", () => {
        const twitchUsers = [{ id: 1, displayName: "User1" }];
        const liveStreams = {};
        expect(sortByLiveStatus(twitchUsers, liveStreams)).toEqual([{ id: 1, displayName: "User1" }]);
    });

    test("keeps order unchanged when all users are live", () => {
        const twitchUsers = [
            {
                id: 1,
                displayName: "Orange",
            },
            {
                id: 2,
                displayName: "Tomato",
            },
        ];
        const liveStreams = {
            1: { title: "Stream 1" },
            2: { title: "Stream 2" },
        };
        expect(sortByLiveStatus(twitchUsers, liveStreams)).toEqual([
            { id: 1, displayName: "Orange" },
            { id: 2, displayName: "Tomato" },
        ]);
    });

    test("keeps order unchanged when all users are offline", () => {
        const twitchUsers = [
            {
                id: 1,
                displayName: "Zebra",
            },
            {
                id: 2,
                displayName: "Apple",
            },
        ];
        const liveStreams = {};
        expect(sortByLiveStatus(twitchUsers, liveStreams)).toEqual([
            { id: 1, displayName: "Zebra" },
            { id: 2, displayName: "Apple" },
        ]);
    });

    test("move live users to front and offline users after, while maintaing sortedness within each group", () => {
        const twitchUsers = [
            {
                id: 1,
                displayName: "User1",
            },
            {
                id: 2,
                displayName: "User2",
            },
            {
                id: 3,
                displayName: "User3",
            },
        ];
        const liveStreams = {
            1: { title: "Stream 1" },
            3: { title: "Stream 3" },
        };
        expect(sortByLiveStatus(twitchUsers, liveStreams)).toEqual([
            { id: 1, displayName: "User1" },
            { id: 3, displayName: "User3" },
            { id: 2, displayName: "User2" },
        ]);
    });
});
