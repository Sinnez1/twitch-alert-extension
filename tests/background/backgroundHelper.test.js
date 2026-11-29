import { describe, expect, test } from 'vitest'
import {parseStreamLoginFromNotificationId} from "../../src/background/backgroundHelper.js";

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
})

