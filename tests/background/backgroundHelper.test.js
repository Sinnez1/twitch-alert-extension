import { describe, expect, test } from "vitest";
import {
    parseStreamLoginFromNotificationId,
    normalizeLogins,
    areLoginsEqual,
} from "../../src/background/backgroundHelper.js";

describe("parseStreamLoginFromNotificationId", () => {
    test("strips live- prefix from notification id", () => {
        expect(parseStreamLoginFromNotificationId("live-someuser")).toBe("someuser");
        expect(parseStreamLoginFromNotificationId("live-anotheruser")).toBe("anotheruser");

        expect(parseStreamLoginFromNotificationId("live-12345")).toBe("12345");
        expect(parseStreamLoginFromNotificationId("live-brok_kje")).toBe("brok_kje");
    });
    test("handles empty login after prefix", () => {
        expect(parseStreamLoginFromNotificationId("live-")).toBe("");
    });
});

describe("normalizeLogins", () => {
    test("turns to lowercase, removes duplicates, and sorts", () => {
        expect(normalizeLogins(["Alice", "Bob", "BOB", "ALICE"])).toEqual(["alice", "bob"]);
    });
    test("handles empty list", () => {
        expect(normalizeLogins([])).toEqual([]);
    });
});

describe("areLoginsEqual", () => {
    test("returns true regardless of order", () => {
        expect(areLoginsEqual(["Alice", "Bob"], ["Bob", "Alice"])).toBe(true);
        expect(areLoginsEqual(["alice", "bob"], ["bob", "alice"])).toBe(true);
    });
    test("returns true for identical lists", () => {
        expect(areLoginsEqual(["alice", "bob"], ["alice", "bob"])).toBe(true);
    });
    test("different when lists are different", () => {
        expect(areLoginsEqual(["alice", "bob"], ["alice", "charlie"])).toBe(false);
        expect(areLoginsEqual(["alice"], ["alice", "bob"])).toBe(false);
    });
    test("returns true for empty lists", () => {
        expect(areLoginsEqual([], [])).toBe(true);
    });
    test("empty resolved list is false (first run)", () => {
        expect(areLoginsEqual(["alice"], [])).toBe(false);
        expect(areLoginsEqual([], ["alice"])).toBe(false);
    });
});
