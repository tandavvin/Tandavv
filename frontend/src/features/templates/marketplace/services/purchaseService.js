// src/features/templates/marketplace/services/purchaseService.js

import { apiFetch } from "../../../../utils/api";
import { formatPaiseToINR, loadRazorpayScript } from "../../utils/templateHelpers";

export { formatPaiseToINR, loadRazorpayScript };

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

export async function fetchPurchaseDetails(purchaseId, { signal } = {}) {
    return apiFetch(`/purchases/${encodeURIComponent(purchaseId)}`, {
        signal,
    });
}

export async function fetchUserPurchases({
    status = "all",
    search = "",
    page = 1,
    limit = 10,
    signal,
} = {}) {
    const params = new URLSearchParams();

    if (status && status !== "all") params.set("status", status);
    if (search && search.trim()) params.set("search", search.trim());

    params.set("page", String(page));
    params.set("limit", String(limit));

    return apiFetch(`/purchases?${params.toString()}`, { signal });
}
