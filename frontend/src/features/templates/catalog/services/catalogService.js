// src/features/templates/catalog/services/catalogService.js

import { apiFetch } from "../../../../utils/api";

export async function fetchMarketplaceTemplates({
    category = "",
    search = "",
    pricing = "all",
    sort = "newest",
    page = 1,
    limit = 12,
    signal,
} = {}) {
    const params = new URLSearchParams();

    if (category && category !== "all") params.set("category", category);
    if (search && search.trim()) params.set("search", search.trim());
    if (pricing && pricing !== "all") params.set("pricing", pricing);
    if (sort) params.set("sort", sort);

    params.set("page", String(page));
    params.set("limit", String(limit));

    return apiFetch(`/templates?${params.toString()}`, {
        auth: false,
        signal,
    });
}

export async function fetchTemplateDetails(identifier, { signal } = {}) {
    return apiFetch(`/templates/${encodeURIComponent(identifier)}`, {
        auth: false,
        signal,
    });
}

export async function fetchTemplatePreview(identifier, { signal } = {}) {
    return apiFetch(`/templates/${encodeURIComponent(identifier)}/preview`, {
        auth: false,
        signal,
    });
}
