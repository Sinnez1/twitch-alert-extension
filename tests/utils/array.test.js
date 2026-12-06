import { describe, expect, test } from "vitest";
import { splitIntoChunks } from "../../src/utils/array.js";

describe("splitIntoChunks", () => {
    test("splits an array into chunks of the specified size", () => {
        const items = [1, 2, 3, 4, 5];
        const chunks = splitIntoChunks(items, 2);
        expect(chunks).toEqual([[1, 2], [3, 4], [5]]);
    });
    test("handles an empty array", () => {
        const items = [];
        const chunks = splitIntoChunks(items, 2);
        expect(chunks).toEqual([]);
    });
    test("exact multiples of size has no extra chunk", () => {
        const items = [1, 2, 3, 4];
        const chunks = splitIntoChunks(items, 2);
        expect(chunks).toEqual([
            [1, 2],
            [3, 4],
        ]);
    });
    test("throws an error for non-positive chunk sizes", () => {
        const items = [1, 2, 3, 4, 5];
        expect(() => splitIntoChunks(items, -1)).toThrow(RangeError);
        expect(() => splitIntoChunks(items, 0)).toThrow(RangeError);
    });
});
