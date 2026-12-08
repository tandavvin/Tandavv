// src/utils/templateApi.js

import { apiFetch } from "./api";

/**
 * Format an integer amount in INR paise into a display label ("Free" or "₹499").
 */
export function formatPaiseToINR(amountPaise = 0, { isFree = false } = {}) {
    if (isFree || !amountPaise || Number(amountPaise) <= 0) {
        return "Free";
    }

    const rupees = Math.round(Number(amountPaise) / 100);
    return `₹${rupees.toLocaleString("en-IN")}`;
}

/**
 * Fetch published marketplace templates from GET /api/templates.
 */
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

    if (category && category !== "all") {
        params.set("category", category);
    }

    if (search && search.trim()) {
        params.set("search", search.trim());
    }

    if (pricing && pricing !== "all") {
        params.set("pricing", pricing);
    }

    if (sort) {
        params.set("sort", sort);
    }

    params.set("page", String(page));
    params.set("limit", String(limit));

    return apiFetch(`/templates?${params.toString()}`, {
        auth: false,
        signal,
    });
}

/**
 * Fetch single template details and available subscription plans from GET /api/templates/:identifier.
 */
export async function fetchTemplateDetails(identifier, { signal } = {}) {
    return apiFetch(`/templates/${encodeURIComponent(identifier)}`, {
        auth: false,
        signal,
    });
}

/**
 * Fetch read-only template preview configuration from GET /api/templates/:identifier/preview.
 */
export async function fetchTemplatePreview(identifier, { signal } = {}) {
    return apiFetch(`/templates/${encodeURIComponent(identifier)}/preview`, {
        auth: false,
        signal,
    });
}
