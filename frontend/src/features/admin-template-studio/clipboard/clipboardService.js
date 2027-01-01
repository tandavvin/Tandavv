// src/features/admin-template-studio/clipboard/clipboardService.js

const STORAGE_KEY = "tandav_studio_clipboard_v1";
let memoryClipboard = null;

export function writeClipboard(payload) {
    memoryClipboard = payload ? structuredClone(payload) : null;
    try {
        if (typeof window !== "undefined" && window.localStorage) {
            if (memoryClipboard) {
                window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryClipboard));
            } else {
                window.localStorage.removeItem(STORAGE_KEY);
            }
        }
    } catch {
        // Ignore storage quota or SSR access issues
    }
    return memoryClipboard;
}

export function readClipboard() {
    if (memoryClipboard) return memoryClipboard;
    try {
        if (typeof window !== "undefined" && window.localStorage) {
            const raw = window.localStorage.getItem(STORAGE_KEY);
            if (raw) {
                memoryClipboard = JSON.parse(raw);
                return memoryClipboard;
            }
        }
    } catch {
        // Ignore invalid JSON
    }
    return null;
}

export function clearClipboard() {
    return writeClipboard(null);
}
