import { expect, test } from 'vitest'
import {parseStreamLoginFromNotificationId} from "../../src/background/backgroundHelper.js";

test("strips -live prefix from notification id", () => {
    expect(parseStreamLoginFromNotificationId("live-someuser")).toBe("someuser");
    expect(parseStreamLoginFromNotificationId("live-anotheruser")).toBe("anotheruser");
    expect(parseStreamLoginFromNotificationId("live-")).toBe("");
    expect(parseStreamLoginFromNotificationId("live-12345")).toBe("12345");
    expect(parseStreamLoginFromNotificationId("live-broken_kkj")).toBe("broken_kkj");
});