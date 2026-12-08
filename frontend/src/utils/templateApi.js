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

/**
 * Initiate template + plan checkout on the server (POST /api/purchases/checkout).
 * Price is always calculated server-side from database records.
 */
export async function initiateTemplateCheckout({
    templateId,
    plan = "starter",
    billingCycle = "monthly",
    storeId,
    storeName,
}) {
    return apiFetch("/purchases/checkout", {
        method: "POST",
        body: {
            templateId,
            plan,
            billingCycle,
            ...(storeId ? { storeId } : {}),
            ...(storeName ? { storeName } : {}),
        },
    });
}

/**
 * Activate a free template on a free plan (POST /api/purchases/activate-free).
 */
export async function activateFreeTemplate({
    templateId,
    plan = "starter",
    billingCycle = "monthly",
    storeId,
    storeName,
}) {
    return apiFetch("/purchases/activate-free", {
        method: "POST",
        body: {
            templateId,
            plan,
            billingCycle,
            ...(storeId ? { storeId } : {}),
            ...(storeName ? { storeName } : {}),
        },
    });
}

/**
 * Verify Razorpay payment signature and activate purchase (POST /api/purchases/verify).
 */
export async function verifyTemplatePurchase({
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
}) {
    return apiFetch("/purchases/verify", {
        method: "POST",
        body: {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
        },
    });
}

/**
 * Fetch a single purchase's authoritative details from GET /api/purchases/:purchaseId.
 */
export async function fetchPurchaseDetails(purchaseId, { signal } = {}) {
    return apiFetch(`/purchases/${encodeURIComponent(purchaseId)}`, {
        signal,
    });
}

/**
 * Fetch paginated template purchase history for the authenticated user (GET /api/purchases).
 */
export async function fetchUserPurchases({
    status = "all",
    search = "",
    page = 1,
    limit = 10,
    signal,
} = {}) {
    const params = new URLSearchParams();

    if (status && status !== "all") {
        params.set("status", status);
    }

    if (search && search.trim()) {
        params.set("search", search.trim());
    }

    params.set("page", String(page));
    params.set("limit", String(limit));

    return apiFetch(`/purchases?${params.toString()}`, {
        signal,
    });
}

let razorpayScriptPromise = null;

/**
 * Dynamically load Razorpay Checkout SDK once when needed.
 */
export function loadRazorpayScript() {
    if (typeof window !== "undefined" && typeof window.Razorpay === "function") {
        return Promise.resolve(true);
    }

    if (razorpayScriptPromise) {
        return razorpayScriptPromise;
    }

    razorpayScriptPromise = new Promise((resolve) => {
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.async = true;
        script.onload = () => resolve(true);
        script.onerror = () => {
            razorpayScriptPromise = null;
            resolve(false);
        };
        document.body.appendChild(script);
    });

    return razorpayScriptPromise;
}
