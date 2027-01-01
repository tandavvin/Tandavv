// src/features/admin-template-studio/section-library/sectionLibraryService.js

import { extractCopyPayload } from "../clipboard/copyNode";

const LIBRARY_STORAGE_KEY = "tandav_studio_section_library_v1";
let memoryLibrary = [];

function loadStore() {
    try {
        if (typeof window !== "undefined" && window.localStorage) {
            const raw = window.localStorage.getItem(LIBRARY_STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    memoryLibrary = parsed;
                    return parsed;
                }
            }
        }
    } catch {
        // ignore storage errors
    }
    return memoryLibrary;
}

function saveStore(items) {
    memoryLibrary = Array.isArray(items) ? items : [];
    try {
        if (typeof window !== "undefined" && window.localStorage) {
            window.localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(memoryLibrary));
        }
    } catch {
        // ignore storage quota errors
    }
    return memoryLibrary;
}

export function listSavedSections() {
    return [...loadStore()];
}

export function saveSectionToLibrary({
    studioConfig,
    pageId,
    sectionId,
    name = "",
    category = "Reusable",
}) {
    if (!studioConfig || !pageId || !sectionId) return null;
    if (sectionId === "navbar" || sectionId === "footer") return null;

    const snapshot = extractCopyPayload(studioConfig, `section:${pageId}:${sectionId}`);
    if (!snapshot || snapshot.kind !== "section") return null;

    const elementCount =
        snapshot.sectionData?.type === "container"
            ? (snapshot.sectionData.elements || []).length
            : Array.isArray(snapshot.sectionData?.items)
            ? snapshot.sectionData.items.length
            : 1;

    const entry = {
        id: `lib-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        name:
            String(name || snapshot.sectionEntry?.label || snapshot.sectionEntry?.id || "Section")
                .trim()
                .slice(0, 80),
        category: String(category || "Reusable").trim() || "Reusable",
        sectionType: snapshot.sectionData?.type || snapshot.sectionEntry?.type || snapshot.sectionEntry?.id,
        elementCount,
        savedAt: Date.now(),
        payload: snapshot,
    };

    const current = loadStore();
    saveStore([entry, ...current].slice(0, 50));
    return entry;
}

export function deleteLibrarySection(entryId) {
    const current = loadStore();
    return saveStore(current.filter((item) => item.id !== entryId));
}

export function renameLibrarySection(entryId, nextName) {
    const trimmed = String(nextName || "").trim().slice(0, 80);
    if (!trimmed) return loadStore();
    const current = loadStore();
    return saveStore(
        current.map((item) => (item.id === entryId ? { ...item, name: trimmed } : item))
    );
}

export function duplicateLibrarySection(entryId) {
    const current = loadStore();
    const orig = current.find((item) => item.id === entryId);
    if (!orig) return current;
    const copy = {
        ...structuredClone(orig),
        id: `lib-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        name: `${orig.name} Copy`.slice(0, 80),
        savedAt: Date.now(),
    };
    return saveStore([copy, ...current].slice(0, 50));
}
