// src/features/editor/services/editorService.js

import { apiFetch } from "../../../utils/api";
import { configToPayload } from "../config/storeConfig";

export async function fetchEditorStore(storeId) {
    return apiFetch(`/config?storeId=${encodeURIComponent(storeId)}`);
}

export async function fetchEditorContext(resolvedStoreId) {
    const [domainRes, entRes] = await Promise.all([
        apiFetch("/domains/overview").catch(() => null),
        resolvedStoreId
            ? apiFetch(
                  `/subscriptions/store/${encodeURIComponent(resolvedStoreId)}/entitlements`
              ).catch(() => null)
            : Promise.resolve(null),
    ]);

    const itemsList = Array.isArray(domainRes?.data?.items)
        ? domainRes.data.items
        : [];
    const match = itemsList.find(
        (item) => String(item?.store?.id || "") === String(resolvedStoreId || "")
    );

    return {
        entitlements: entRes?.data || match?.entitlements || null,
        storePlan: match?.store?.plan || null,
        domains: Array.isArray(match?.domains) ? match.domains : [],
    };
}

export async function saveEditorStore(storeId, snapshot, selectedPageId) {
    return apiFetch(`/config?storeId=${encodeURIComponent(storeId)}`, {
        method: "PUT",
        body: configToPayload(snapshot, selectedPageId),
    });
}

export async function publishEditorStore(storeId, { published, slug }) {
    return apiFetch(`/config/${storeId}/publish`, {
        method: "PATCH",
        body: { published, slug },
    });
}
