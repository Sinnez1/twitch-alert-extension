import { vi } from "vitest";

// minimal in-memory chrome.* fake; `store` is exposed so tests can set up and inspect storage
export function createChromeMock(initialStorage = {}) {
    const store = { ...initialStorage };
    const local = {
        get: vi.fn(async (keys) => {
            const list = keys === null ? Object.keys(store) : [].concat(keys);
            return Object.fromEntries(list.filter((key) => key in store).map((key) => [key, store[key]]));
        }),
        set: vi.fn(async (items) => {
            Object.assign(store, items);
        }),
        remove: vi.fn(async (keys) => {
            for (const key of [].concat(keys)) {
                delete store[key];
            }
        }),
    };
    return {
        store,
        storage: { local },
        identity: {
            getRedirectURL: vi.fn(() => "https://test-id.chromiumapp.org/"),
            launchWebAuthFlow: vi.fn(),
        },
    };
}

// fake fetch Response with just the parts our code uses
export function jsonResponse(status, body = {}) {
    return {
        ok: status >= 200 && status < 300,
        status,
        headers: new Headers(),
        json: async () => body,
    };
}
