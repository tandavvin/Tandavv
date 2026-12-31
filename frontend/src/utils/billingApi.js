// src/utils/billingApi.js

import { API_URL, ApiError, apiFetch, clearSession } from "./api";
import { formatPaiseToINR, loadRazorpayScript } from "../features/templates/utils/templateHelpers";

export { formatPaiseToINR, loadRazorpayScript };

export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export function formatCurrencyPaise(amountPaise = 0) {
    const rupees = Number(amountPaise || 0) / 100;
    return `₹${rupees.toLocaleString("en-IN", {
        minimumFractionDigits: rupees % 1 === 0 ? 0 : 2,
        maximumFractionDigits: 2,
    })}`;
}

export const formatExactPaiseToINR = formatCurrencyPaise;

export function formatBillingDate(value, withTime = false) {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "—";
    if (withTime) {
        return d.toLocaleString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    }
    return d.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

export function formatPlanName(plan) {
    const map = {
        starter: "Starter Plan",
        pro: "Pro Storefront",
        business_growth: "Business Growth",
    };
    const key = String(plan || "starter").toLowerCase();
    return map[key] || String(plan).replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export const formatPlanLabel = formatPlanName;

export function formatCycleLabel(cycle) {
    return String(cycle || "monthly").toLowerCase() === "yearly" ? "Yearly" : "Monthly";
}

// ---------- Stores & Subscriptions ----------

export async function fetchUserStores({ signal } = {}) {
    return apiFetch("/config/all", { signal });
}

export async function fetchUserSubscriptions({ status = "all", signal } = {}) {
    const params = new URLSearchParams();
    if (status && status !== "all") {
        params.set("status", status);
    }
    const qs = params.toString();
    return apiFetch(`/subscriptions${qs ? `?${qs}` : ""}`, { signal });
}

export async function fetchStoreSubscription(storeId, { signal } = {}) {
    return apiFetch(`/subscriptions/store/${encodeURIComponent(storeId)}`, { signal });
}

export async function fetchStoreEntitlements(storeId, { signal } = {}) {
    return apiFetch(`/subscriptions/store/${encodeURIComponent(storeId)}/entitlements`, {
        signal,
    });
}

export async function initiateSubscriptionRenewal(
    subscriptionId,
    { plan, billingCycle } = {}
) {
    return apiFetch(
        `/subscriptions/${encodeURIComponent(subscriptionId)}/renew/checkout`,
        {
            method: "POST",
            body: {
                ...(plan ? { plan } : {}),
                ...(billingCycle ? { billingCycle } : {}),
            },
        }
    );
}

export const initiateRenewalCheckout = initiateSubscriptionRenewal;

export async function verifySubscriptionRenewal(
    subscriptionId,
    { razorpay_order_id, razorpay_payment_id, razorpay_signature }
) {
    return apiFetch(
        `/subscriptions/${encodeURIComponent(subscriptionId)}/renew/verify`,
        {
            method: "POST",
            body: {
                razorpay_order_id,
                razorpay_payment_id,
                razorpay_signature,
            },
        }
    );
}

export const verifyRenewalPayment = verifySubscriptionRenewal;

export async function cancelSubscription(
    subscriptionId,
    { immediate = false, reason = "" } = {}
) {
    return apiFetch(
        `/subscriptions/${encodeURIComponent(subscriptionId)}/cancel`,
        {
            method: "POST",
            body: {
                immediate: Boolean(immediate),
                reason: String(reason || "").trim(),
            },
        }
    );
}

export async function resumeSubscription(subscriptionId) {
    return apiFetch(
        `/subscriptions/${encodeURIComponent(subscriptionId)}/resume`,
        {
            method: "POST",
        }
    );
}

// ---------- Invoices ----------

export async function fetchUserInvoices({
    page = 1,
    limit = 10,
    status = "all",
    storeId = "all",
    signal,
} = {}) {
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", String(limit));
    if (status && status !== "all") {
        params.set("status", status);
    }
    if (storeId && storeId !== "all") {
        params.set("storeId", storeId);
    }
    return apiFetch(`/invoices?${params.toString()}`, { signal });
}

export async function fetchInvoiceDetails(invoiceId, { signal } = {}) {
    return apiFetch(`/invoices/${encodeURIComponent(invoiceId)}`, { signal });
}

export async function downloadInvoiceReceipt(
    invoiceId,
    { format = "pdf", invoiceNumber = "invoice", filename, openInNewTab = false } = {}
) {
    const baseName = filename || `${invoiceNumber}.${format}`;
    const disposition = openInNewTab ? "inline" : "attachment";
    const url = `${API_URL}/invoices/${encodeURIComponent(
        invoiceId
    )}/download?format=${encodeURIComponent(format)}&disposition=${disposition}`;

    let res;
    try {
        res = await fetch(url, {
            method: "GET",
            credentials: "include",
        });
    } catch {
        throw new ApiError("Cannot reach the server. Is the backend running?", 0);
    }

    if (res.status === 401) {
        clearSession();
    }

    if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new ApiError(
            errData?.message || `Unable to download receipt (${res.status})`,
            res.status
        );
    }

    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);

    if (openInNewTab) {
        const win = window.open(blobUrl, "_blank", "noopener,noreferrer");
        if (!win) {
            const link = document.createElement("a");
            link.href = blobUrl;
            link.download = baseName;
            document.body.appendChild(link);
            link.click();
            link.remove();
        }
        setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
        return;
    }

    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = baseName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 10_000);
}

// ---------- Payments ----------

export async function fetchUserPayments({
    page = 1,
    limit = 10,
    status = "all",
    storeId = "all",
    signal,
} = {}) {
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", String(limit));
    if (status && status !== "all") {
        params.set("status", status);
    }
    if (storeId && storeId !== "all") {
        params.set("storeId", storeId);
    }
    return apiFetch(`/payments?${params.toString()}`, { signal });
}

// ---------- Billing Profile ----------

export async function fetchBillingProfile({ signal } = {}) {
    return apiFetch("/billing/profile", { signal });
}

export async function updateBillingProfile(billingDetails) {
    return apiFetch("/billing/profile", {
        method: "PUT",
        body: { billingDetails },
    });
}
