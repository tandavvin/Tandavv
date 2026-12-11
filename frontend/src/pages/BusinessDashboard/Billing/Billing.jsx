// src/pages/BusinessDashboard/Billing/Billing.jsx

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
    AlertCircle,
    AlertTriangle,
    ArrowRight,
    Calendar,
    CheckCircle2,
    Clock,
    CreditCard,
    Download,
    FileText,
    LayoutTemplate,
    Loader2,
    Receipt,
    RefreshCw,
    RotateCcw,
    ShieldCheck,
    Sparkles,
    Store,
} from "lucide-react";

import BillingNavTabs from "../../../components/BusinessDashboard/Billing/BillingNavTabs";
import SubscriptionStatusBadge, {
    StatusPill,
} from "../../../components/BusinessDashboard/Billing/SubscriptionStatusBadge";
import BillingProfileForm from "../../../components/BusinessDashboard/Billing/BillingProfileForm";
import CancelSubscriptionModal from "../../../components/BusinessDashboard/Billing/CancelSubscriptionModal";
import { getStoredUser } from "../../../utils/api";
import {
    cancelSubscription,
    downloadInvoiceReceipt,
    fetchBillingProfile,
    fetchStoreEntitlements,
    fetchUserInvoices,
    fetchUserPayments,
    fetchUserStores,
    fetchUserSubscriptions,
    formatBillingDate,
    formatCurrencyPaise,
    formatCycleLabel,
    formatPlanName,
    initiateSubscriptionRenewal,
    loadRazorpayScript,
    resumeSubscription,
    verifySubscriptionRenewal,
} from "../../../utils/billingApi";

const STATUS_PRIORITY = {
    grace_period: 1,
    active: 2,
    pending: 3,
    expired: 4,
    cancelled: 5,
};

function pickPrimarySubscriptionForStore(subsForStore = []) {
    if (!subsForStore.length) return null;
    const sorted = [...subsForStore].sort((a, b) => {
        const sa = STATUS_PRIORITY[a.lifecycle?.effectiveStatus || a.status] || 9;
        const sb = STATUS_PRIORITY[b.lifecycle?.effectiveStatus || b.status] || 9;
        if (sa !== sb) return sa - sb;
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });
    return sorted[0];
}

export default function Billing() {
    const [searchParams, setSearchParams] = useSearchParams();
    const user = getStoredUser();

    const [stores, setStores] = useState([]);
    const [subscriptions, setSubscriptions] = useState([]);
    const [profile, setProfile] = useState(null);
    const [recentInvoices, setRecentInvoices] = useState([]);
    const [recentPayments, setRecentPayments] = useState([]);

    const [selectedStoreId, setSelectedStoreId] = useState(
        searchParams.get("storeId") || ""
    );
    const [entitlementsState, setEntitlementsState] = useState({
        storeId: "",
        reloadKey: -1,
        data: null,
        done: false,
    });

    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [reloadKey, setReloadKey] = useState(0);

    // Renewal, cancellation, and resume states
    const [renewCycleOverride, setRenewCycleOverride] = useState({});
    const [actionLoading, setActionLoading] = useState("");
    const [actionError, setActionError] = useState("");
    const [actionSuccess, setActionSuccess] = useState("");
    const [pendingVerifyPayload, setPendingVerifyPayload] = useState(null);

    const [cancelModalOpen, setCancelModalOpen] = useState(false);
    const [cancelError, setCancelError] = useState("");
    const [downloadingId, setDownloadingId] = useState("");

    const renewalLockRef = useRef(false);

    const triggerRefresh = useCallback(() => {
        setLoading(true);
        setLoadError("");
        setReloadKey((k) => k + 1);
    }, []);

    useEffect(() => {
        const controller = new AbortController();

        Promise.all([
            fetchUserStores({ signal: controller.signal }),
            fetchUserSubscriptions({ signal: controller.signal }),
            fetchBillingProfile({ signal: controller.signal }),
            fetchUserInvoices({ page: 1, limit: 5, signal: controller.signal }),
            fetchUserPayments({ page: 1, limit: 5, signal: controller.signal }),
        ])
            .then(([storesRes, subsRes, profileRes, invRes, payRes]) => {
                const loadedStores = Array.isArray(storesRes?.data)
                    ? storesRes.data
                    : [];
                const loadedSubs = Array.isArray(subsRes?.data)
                    ? subsRes.data
                    : [];

                setStores(loadedStores);
                setSubscriptions(loadedSubs);
                setProfile(profileRes?.data || null);
                setRecentInvoices(Array.isArray(invRes?.data) ? invRes.data : []);
                setRecentPayments(Array.isArray(payRes?.data) ? payRes.data : []);

                setSelectedStoreId((prev) => {
                    if (prev && loadedStores.some((s) => String(s._id) === String(prev))) {
                        return prev;
                    }
                    const activeSubStore = loadedSubs[0]?.storeId?._id || loadedSubs[0]?.storeId;
                    return loadedStores[0]?._id
                        ? String(loadedStores[0]._id)
                        : activeSubStore
                        ? String(activeSubStore)
                        : "";
                });
            })
            .catch((err) => {
                if (err.name === "AbortError") return;
                console.error("Failed to load billing overview:", err);
                setLoadError(err.message || "Unable to load billing information.");
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            });

        return () => controller.abort();
    }, [reloadKey]);

    // Build per-store cards by combining stores + their subscriptions
    const storeCards = useMemo(() => {
        const byStoreId = new Map();

        for (const sub of subscriptions) {
            const sid = String(sub.storeId?._id || sub.storeId || "");
            if (!sid) continue;
            if (!byStoreId.has(sid)) {
                byStoreId.set(sid, []);
            }
            byStoreId.get(sid).push(sub);
        }

        const cards = stores.map((store) => {
            const sid = String(store._id);
            const subsForStore = byStoreId.get(sid) || [];
            const primary = pickPrimarySubscriptionForStore(subsForStore);
            return {
                storeId: sid,
                storeName: store.storeName || "Untitled Store",
                slug: store.slug || "",
                templateId:
                    store.templateId && store.templateId !== "default"
                        ? store.templateId
                        : "modern-store",
                storeStatus: store.status || "active",
                storePlan: store.plan || "starter",
                subscription: primary,
                historyCount: subsForStore.length,
            };
        });

        // Include any subscription whose store wasn't in /config/all (defensive)
        for (const [sid, subsForStore] of byStoreId.entries()) {
            if (!cards.some((c) => c.storeId === sid)) {
                const primary = pickPrimarySubscriptionForStore(subsForStore);
                cards.push({
                    storeId: sid,
                    storeName: primary?.storeId?.storeName || "Storefront",
                    slug: primary?.storeId?.slug || "",
                    templateId:
                        primary?.storeId?.templateId && primary.storeId.templateId !== "default"
                            ? primary.storeId.templateId
                            : "modern-store",
                    storeStatus: primary?.storeId?.status || "active",
                    storePlan: primary?.storeId?.plan || primary?.plan || "starter",
                    subscription: primary,
                    historyCount: subsForStore.length,
                });
            }
        }

        return cards;
    }, [stores, subscriptions]);

    const selectedCard = useMemo(
        () =>
            storeCards.find((c) => c.storeId === String(selectedStoreId)) ||
            storeCards[0] ||
            null,
        [storeCards, selectedStoreId]
    );

    const selectedSub = selectedCard?.subscription || null;
    const selectedEffectiveStatus =
        selectedSub?.lifecycle?.effectiveStatus || selectedSub?.status || "none";
    const renewCycle =
        (selectedCard?.storeId && renewCycleOverride[selectedCard.storeId]) ||
        selectedSub?.billingCycle ||
        "monthly";

    // Fetch live entitlements for the selected store
    useEffect(() => {
        if (!selectedCard?.storeId) {
            return undefined;
        }

        const targetStoreId = selectedCard.storeId;
        const controller = new AbortController();

        fetchStoreEntitlements(targetStoreId, { signal: controller.signal })
            .then((res) => {
                setEntitlementsState({
                    storeId: targetStoreId,
                    reloadKey,
                    data: res?.data || null,
                    done: true,
                });
            })
            .catch((err) => {
                if (err.name === "AbortError") return;
                setEntitlementsState({
                    storeId: targetStoreId,
                    reloadKey,
                    data: null,
                    done: true,
                });
            });

        return () => controller.abort();
    }, [selectedCard?.storeId, reloadKey]);

    const entitlements =
        selectedCard?.storeId && entitlementsState.storeId === selectedCard.storeId
            ? entitlementsState.data
            : null;
    const entitlementsLoading =
        Boolean(selectedCard?.storeId) &&
        (entitlementsState.storeId !== selectedCard.storeId ||
            entitlementsState.reloadKey !== reloadKey ||
            !entitlementsState.done);

    const handleSelectStore = (storeId) => {
        setSelectedStoreId(storeId);
        setSearchParams(storeId ? { storeId } : {});
        setActionError("");
        setActionSuccess("");
        setPendingVerifyPayload(null);
    };

    const verifyRenewalOrder = useCallback(
        async (subscriptionId, response) => {
            setActionLoading("verify");
            setActionError("");
            setActionSuccess("");

            try {
                const res = await verifySubscriptionRenewal(subscriptionId, {
                    razorpay_order_id: response.razorpay_order_id,
                    razorpay_payment_id: response.razorpay_payment_id,
                    razorpay_signature: response.razorpay_signature,
                });
                setPendingVerifyPayload(null);
                setActionSuccess(
                    res?.message || "Subscription renewed and invoice generated."
                );
                triggerRefresh();
            } catch (err) {
                setPendingVerifyPayload({
                    subscriptionId,
                    response,
                });
                setActionError(
                    err.message ||
                        "Payment captured, but verification failed. Click Retry Verification below without paying again."
                );
            } finally {
                setActionLoading("");
                renewalLockRef.current = false;
            }
        },
        [triggerRefresh]
    );

    const handleRenewSubscription = async () => {
        if (!selectedSub || renewalLockRef.current) return;
        renewalLockRef.current = true;
        setActionLoading("renew");
        setActionError("");
        setActionSuccess("");
        setPendingVerifyPayload(null);

        try {
            const checkoutRes = await initiateSubscriptionRenewal(selectedSub._id, {
                plan: selectedSub.plan,
                billingCycle: renewCycle,
            });
            const orderData = checkoutRes?.data;

            const razorpayKeyId =
                orderData?.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID;

            if (!orderData?.orderId || !razorpayKeyId) {
                throw new Error("Razorpay checkout configuration is incomplete.");
            }

            const sdkLoaded = await loadRazorpayScript();
            if (!sdkLoaded || typeof window.Razorpay !== "function") {
                throw new Error(
                    "Unable to load Razorpay Checkout SDK. Check your connection and try again."
                );
            }

            const rzp = new window.Razorpay({
                key: razorpayKeyId,
                amount: orderData.amount,
                currency: orderData.currency || "INR",
                name: "TANDAVV",
                description: `${formatPlanName(orderData.plan)} (${formatCycleLabel(
                    orderData.billingCycle
                )} Renewal)`,
                order_id: orderData.orderId,
                prefill: {
                    name: profile?.name || user?.name || "",
                    email: profile?.email || user?.email || "",
                },
                theme: {
                    color: "#FF7200",
                },
                handler: (rzpResponse) => {
                    verifyRenewalOrder(selectedSub._id, rzpResponse);
                },
                modal: {
                    ondismiss: () => {
                        setActionLoading("");
                        renewalLockRef.current = false;
                        setActionError(
                            "Payment was cancelled before completion. No renewal charge was made."
                        );
                    },
                },
            });

            rzp.on("payment.failed", (resp) => {
                setActionLoading("");
                renewalLockRef.current = false;
                setActionError(
                    resp?.error?.description ||
                        "Payment failed in Razorpay Checkout. No renewal was applied."
                );
            });

            rzp.open();
        } catch (err) {
            setActionLoading("");
            renewalLockRef.current = false;
            setActionError(err.message || "Failed to initiate subscription renewal.");
        }
    };

    const handleConfirmCancel = async ({ immediate, reason }) => {
        if (!selectedSub) return;
        setActionLoading("cancel");
        setCancelError("");
        setActionError("");
        setActionSuccess("");

        try {
            const res = await cancelSubscription(selectedSub._id, {
                immediate,
                reason,
            });
            setCancelModalOpen(false);
            setActionSuccess(res?.message || "Subscription cancellation updated.");
            triggerRefresh();
        } catch (err) {
            setCancelError(err.message || "Unable to cancel subscription.");
        } finally {
            setActionLoading("");
        }
    };

    const handleResumeSubscription = async () => {
        if (!selectedSub) return;
        setActionLoading("resume");
        setActionError("");
        setActionSuccess("");

        try {
            const res = await resumeSubscription(selectedSub._id);
            setActionSuccess(
                res?.message || "Subscription resumed successfully."
            );
            triggerRefresh();
        } catch (err) {
            setActionError(err.message || "Unable to resume subscription.");
        } finally {
            setActionLoading("");
        }
    };

    const handleDownloadInvoice = async (inv) => {
        setDownloadingId(String(inv._id));
        try {
            await downloadInvoiceReceipt(inv._id, {
                format: "pdf",
                invoiceNumber: inv.invoiceNumber,
            });
        } catch (err) {
            setActionError(err.message || "Unable to download invoice PDF.");
        } finally {
            setDownloadingId("");
        }
    };

    const canRenew =
        selectedSub &&
        selectedSub.plan !== "starter" &&
        ["active", "grace_period", "expired"].includes(selectedEffectiveStatus);

    const canResume =
        selectedSub &&
        selectedEffectiveStatus === "active" &&
        Boolean(selectedSub.cancelAtPeriodEnd);

    const canCancel =
        selectedSub &&
        selectedSub.plan !== "starter" &&
        ((selectedEffectiveStatus === "active" && !selectedSub.cancelAtPeriodEnd) ||
            selectedEffectiveStatus === "grace_period");

    return (
        <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
                        Billing & Subscriptions
                    </h1>
                    <p className="mt-1 text-sm text-gray-500">
                        Manage subscriptions across your stores, renew plans, download GST
                        invoices, and maintain your billing profile.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={triggerRefresh}
                        disabled={loading}
                        className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                    >
                        <RefreshCw
                            size={15}
                            className={loading ? "animate-spin" : ""}
                        />
                        <span>Refresh</span>
                    </button>
                    <Link
                        to="/dashboard/templates"
                        className="inline-flex items-center gap-2 rounded-xl bg-[#FF7200] px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-orange-200 hover:bg-orange-600"
                    >
                        <LayoutTemplate size={16} />
                        <span>Browse Templates</span>
                    </Link>
                </div>
            </div>

            <BillingNavTabs />

            {loadError && (
                <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-3 text-red-700">
                        <AlertCircle size={20} className="shrink-0" />
                        <p className="text-sm font-medium">{loadError}</p>
                    </div>
                    <button
                        type="button"
                        onClick={triggerRefresh}
                        className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
                    >
                        Try Again
                    </button>
                </div>
            )}

            {/* Section 1: Per-Store Subscription Cards */}
            <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h2 className="text-lg font-bold text-gray-900">
                            Your Store Subscriptions
                        </h2>
                        <p className="text-xs text-gray-500">
                            Select any store to renew, cancel, resume, or inspect plan
                            entitlements.
                        </p>
                    </div>
                    <span className="text-xs font-semibold text-gray-500">
                        {storeCards.length}{" "}
                        {storeCards.length === 1 ? "store" : "stores"}
                    </span>
                </div>

                {loading ? (
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {[1, 2].map((n) => (
                            <div
                                key={n}
                                className="h-44 animate-pulse rounded-2xl border border-gray-200 bg-white"
                            />
                        ))}
                    </div>
                ) : storeCards.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center">
                        <Store size={28} className="mx-auto text-gray-400" />
                        <h3 className="mt-3 text-base font-bold text-gray-900">
                            No stores activated yet
                        </h3>
                        <p className="mt-1 text-sm text-gray-500">
                            Choose a template from the marketplace to launch your first
                            storefront and plan.
                        </p>
                        <Link
                            to="/dashboard/templates"
                            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#FF7200] px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600"
                        >
                            Explore Templates <ArrowRight size={15} />
                        </Link>
                    </div>
                ) : (
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {storeCards.map((card) => {
                            const sub = card.subscription;
                            const effStatus =
                                sub?.lifecycle?.effectiveStatus ||
                                sub?.status ||
                                "none";
                            const isSelected =
                                selectedCard?.storeId === card.storeId;

                            return (
                                <button
                                    key={card.storeId}
                                    type="button"
                                    onClick={() => handleSelectStore(card.storeId)}
                                    className={`flex flex-col justify-between rounded-2xl border p-5 text-left transition ${
                                        isSelected
                                            ? "border-[#FF7200] bg-orange-50/30 ring-2 ring-orange-100"
                                            : "border-gray-200 bg-white hover:border-orange-300"
                                    }`}
                                >
                                    <div className="w-full space-y-3">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-[#FF7200]">
                                                    <Store size={17} />
                                                </div>
                                                <div className="min-w-0">
                                                    <h3 className="truncate text-sm font-bold text-gray-900">
                                                        {card.storeName}
                                                    </h3>
                                                    {card.slug && (
                                                        <p className="truncate text-xs text-gray-400">
                                                            /s/{card.slug}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                            <SubscriptionStatusBadge
                                                status={effStatus}
                                                cancelAtPeriodEnd={Boolean(
                                                    sub?.cancelAtPeriodEnd
                                                )}
                                            />
                                        </div>

                                        <div className="flex items-baseline justify-between border-t border-gray-100 pt-3">
                                            <div>
                                                <p className="text-sm font-bold text-gray-900">
                                                    {formatPlanName(
                                                        sub?.plan || card.storePlan
                                                    )}
                                                </p>
                                                <p className="text-xs text-gray-500">
                                                    {sub
                                                        ? sub.plan === "starter"
                                                            ? "Lifetime free plan"
                                                            : `${formatCycleLabel(
                                                                  sub.billingCycle
                                                              )} billing`
                                                        : "Storefront plan"}
                                                </p>
                                            </div>
                                            <p className="text-base font-bold text-gray-900">
                                                {sub
                                                    ? sub.amount > 0
                                                        ? formatCurrencyPaise(sub.amount)
                                                        : "Free"
                                                    : "Free"}
                                            </p>
                                        </div>

                                        <div className="text-xs text-gray-600">
                                            {sub?.expiryDate ? (
                                                effStatus === "grace_period" ? (
                                                    <span className="font-medium text-amber-700">
                                                        Grace ends{" "}
                                                        {formatBillingDate(
                                                            sub.graceUntil
                                                        )}
                                                    </span>
                                                ) : effStatus === "expired" ? (
                                                    <span className="font-medium text-red-600">
                                                        Expired on{" "}
                                                        {formatBillingDate(
                                                            sub.expiryDate
                                                        )}
                                                    </span>
                                                ) : effStatus === "cancelled" ? (
                                                    <span>
                                                        Ended on{" "}
                                                        {formatBillingDate(
                                                            sub.cancelledAt ||
                                                                sub.expiryDate
                                                        )}
                                                    </span>
                                                ) : (
                                                    <span>
                                                        {sub.cancelAtPeriodEnd
                                                            ? "Access until "
                                                            : "Renews / expires "}
                                                        {formatBillingDate(
                                                            sub.expiryDate
                                                        )}
                                                    </span>
                                                )
                                            ) : (
                                                <span>No expiry (Free tier)</span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-xs font-semibold text-[#FF7200]">
                                        <span>
                                            {isSelected
                                                ? "Currently Managing"
                                                : "Manage subscription"}
                                        </span>
                                        <ArrowRight size={14} />
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* Section 2: Selected Store Subscription Management */}
            {selectedCard && (
                <section className="rounded-2xl border border-gray-200 bg-white p-6">
                    <div className="flex flex-col justify-between gap-4 border-b border-gray-100 pb-5 sm:flex-row sm:items-center">
                        <div>
                            <div className="flex flex-wrap items-center gap-2.5">
                                <h2 className="text-xl font-bold text-gray-900">
                                    {selectedCard.storeName}
                                </h2>
                                <SubscriptionStatusBadge
                                    status={selectedEffectiveStatus}
                                    cancelAtPeriodEnd={Boolean(
                                        selectedSub?.cancelAtPeriodEnd
                                    )}
                                />
                            </div>
                            <p className="mt-1 text-xs text-gray-500">
                                Detailed subscription lifecycle, renewal, cancellation,
                                and storefront entitlements.
                            </p>
                        </div>

                        {storeCards.length > 1 && (
                            <div className="flex items-center gap-2">
                                <label
                                    htmlFor="billing-store-selector"
                                    className="text-xs font-semibold text-gray-500"
                                >
                                    Store:
                                </label>
                                <select
                                    id="billing-store-selector"
                                    value={selectedCard.storeId}
                                    onChange={(e) =>
                                        handleSelectStore(e.target.value)
                                    }
                                    className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-800 outline-none focus:border-[#FF7200]"
                                >
                                    {storeCards.map((c) => (
                                        <option key={c.storeId} value={c.storeId}>
                                            {c.storeName}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}
                    </div>

                    {/* Lifecycle banners */}
                    {selectedEffectiveStatus === "grace_period" && (
                        <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                            <AlertTriangle
                                size={18}
                                className="mt-0.5 shrink-0 text-amber-600"
                            />
                            <div>
                                <p className="font-semibold">
                                    Subscription is in its 7-day grace period
                                </p>
                                <p className="mt-0.5 text-xs text-amber-800">
                                    Paid features stay active until{" "}
                                    <strong>
                                        {formatBillingDate(selectedSub?.graceUntil)}
                                    </strong>
                                    . Renew now to restore active status before automatic
                                    Starter downgrade.
                                </p>
                            </div>
                        </div>
                    )}

                    {selectedEffectiveStatus === "expired" && (
                        <div className="mt-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
                            <AlertCircle
                                size={18}
                                className="mt-0.5 shrink-0 text-red-600"
                            />
                            <div>
                                <p className="font-semibold">
                                    Subscription expired — Starter entitlements applied
                                </p>
                                <p className="mt-0.5 text-xs text-red-800">
                                    All store pages, products, and customer records
                                    remain preserved. Renew to restore your{" "}
                                    {formatPlanName(selectedSub?.plan)} limits and
                                    custom-domain routing.
                                </p>
                            </div>
                        </div>
                    )}

                    {selectedSub?.cancelAtPeriodEnd &&
                        selectedEffectiveStatus === "active" && (
                            <div className="mt-4 flex items-start gap-3 rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-900">
                                <Clock
                                    size={18}
                                    className="mt-0.5 shrink-0 text-[#FF7200]"
                                />
                                <div>
                                    <p className="font-semibold">
                                        Cancellation scheduled for period end
                                    </p>
                                    <p className="mt-0.5 text-xs text-orange-800">
                                        Your paid features remain available until{" "}
                                        <strong>
                                            {formatBillingDate(
                                                selectedSub?.expiryDate
                                            )}
                                        </strong>
                                        , after which your store will downgrade to the
                                        Starter plan without losing data. You can resume
                                        anytime before expiry.
                                    </p>
                                </div>
                            </div>
                        )}

                    {actionError && (
                        <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700 sm:flex-row sm:items-center">
                            <div className="flex items-center gap-2">
                                <AlertCircle size={16} className="shrink-0" />
                                <span>{actionError}</span>
                            </div>
                            {pendingVerifyPayload && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        verifyRenewalOrder(
                                            pendingVerifyPayload.subscriptionId,
                                            pendingVerifyPayload.response
                                        )
                                    }
                                    disabled={actionLoading === "verify"}
                                    className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                                >
                                    Retry Verification
                                </button>
                            )}
                        </div>
                    )}

                    {actionSuccess && (
                        <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-700">
                            <CheckCircle2 size={16} className="shrink-0" />
                            <span>{actionSuccess}</span>
                        </div>
                    )}

                    {/* Metrics & Entitlements Grid */}
                    <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                            <p className="text-xs font-semibold text-gray-500">
                                Current Plan
                            </p>
                            <p className="mt-1 text-base font-bold text-gray-900">
                                {formatPlanName(
                                    selectedSub?.plan || selectedCard.storePlan
                                )}
                            </p>
                            <p className="mt-0.5 text-xs text-gray-500">
                                {selectedSub?.plan === "starter" || !selectedSub
                                    ? "Free tier"
                                    : `${formatCycleLabel(
                                          selectedSub.billingCycle
                                      )} · ${formatCurrencyPaise(selectedSub.amount)}`}
                            </p>
                        </div>

                        <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                            <p className="text-xs font-semibold text-gray-500">
                                Billing Period
                            </p>
                            <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-gray-900">
                                <Calendar size={14} className="text-[#FF7200]" />
                                {selectedSub?.expiryDate
                                    ? formatBillingDate(selectedSub.expiryDate)
                                    : "No expiry"}
                            </p>
                            <p className="mt-0.5 text-xs text-gray-500">
                                Started {formatBillingDate(selectedSub?.startDate)}
                                {selectedSub?.lifecycle?.daysRemaining != null &&
                                selectedEffectiveStatus === "active"
                                    ? ` · ${selectedSub.lifecycle.daysRemaining}d left`
                                    : ""}
                            </p>
                        </div>

                        <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                            <p className="text-xs font-semibold text-gray-500">
                                Renewals Completed
                            </p>
                            <p className="mt-1 text-base font-bold text-gray-900">
                                {selectedSub?.renewalCount || 0}
                            </p>
                            <p className="mt-0.5 text-xs text-gray-500">
                                {selectedSub?.lastRenewedAt
                                    ? `Last on ${formatBillingDate(
                                          selectedSub.lastRenewedAt
                                      )}`
                                    : "Initial billing term"}
                            </p>
                        </div>

                        <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                            <p className="text-xs font-semibold text-gray-500">
                                Effective Entitlements
                            </p>
                            {entitlementsLoading ? (
                                <div className="mt-2 h-4 w-24 animate-pulse rounded bg-gray-200" />
                            ) : entitlements ? (
                                <>
                                    <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-gray-900">
                                        <ShieldCheck
                                            size={15}
                                            className="text-emerald-600"
                                        />
                                        {formatPlanName(entitlements.effectivePlan)}
                                    </p>
                                    <p className="mt-0.5 text-xs text-gray-500">
                                        Max{" "}
                                        {entitlements.maxProducts == null
                                            ? "Unlimited"
                                            : entitlements.maxProducts}{" "}
                                        products ·{" "}
                                        {entitlements.allowCustomDomain
                                            ? "Custom domain enabled"
                                            : "Subdomain only"}
                                    </p>
                                </>
                            ) : (
                                <p className="mt-1 text-xs text-gray-500">
                                    Unavailable
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Actions Row */}
                    <div className="mt-6 flex flex-col justify-between gap-4 border-t border-gray-100 pt-5 lg:flex-row lg:items-center">
                        <div className="flex flex-wrap items-center gap-3">
                            {canRenew && (
                                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 p-1.5">
                                    {["monthly", "yearly"].map((cycle) => (
                                        <button
                                            key={cycle}
                                            type="button"
                                            onClick={() =>
                                                setRenewCycleOverride((prev) => ({
                                                    ...prev,
                                                    [selectedCard.storeId]: cycle,
                                                }))
                                            }
                                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                                                renewCycle === cycle
                                                    ? "bg-white text-[#FF7200] shadow-sm"
                                                    : "text-gray-600 hover:text-gray-900"
                                            }`}
                                        >
                                            {cycle}
                                        </button>
                                    ))}
                                    <button
                                        type="button"
                                        onClick={handleRenewSubscription}
                                        disabled={Boolean(actionLoading)}
                                        className="inline-flex items-center gap-2 rounded-lg bg-[#FF7200] px-4 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-orange-600 disabled:opacity-50"
                                    >
                                        {actionLoading === "renew" ||
                                        actionLoading === "verify" ? (
                                            <Loader2
                                                size={14}
                                                className="animate-spin"
                                            />
                                        ) : (
                                            <CreditCard size={14} />
                                        )}
                                        <span>
                                            {selectedEffectiveStatus === "grace_period" ||
                                            selectedEffectiveStatus === "expired"
                                                ? "Pay & Restore Plan"
                                                : `Renew (${formatCycleLabel(
                                                      renewCycle
                                                  )})`}
                                        </span>
                                    </button>
                                </div>
                            )}

                            {canResume && (
                                <button
                                    type="button"
                                    onClick={handleResumeSubscription}
                                    disabled={Boolean(actionLoading)}
                                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                >
                                    {actionLoading === "resume" ? (
                                        <Loader2
                                            size={15}
                                            className="animate-spin"
                                        />
                                    ) : (
                                        <RotateCcw size={15} />
                                    )}
                                    <span>Resume Subscription</span>
                                </button>
                            )}

                            {(selectedCard.storePlan !== "business_growth" ||
                                !selectedSub ||
                                selectedSub.plan === "starter" ||
                                selectedEffectiveStatus === "cancelled") && (
                                <Link
                                    to={`/dashboard/templates/${encodeURIComponent(
                                        selectedCard.templateId || "modern-store"
                                    )}/checkout?storeId=${encodeURIComponent(
                                        selectedCard.storeId
                                    )}&mode=upgrade`}
                                    className="inline-flex items-center gap-2 rounded-xl bg-[#FF7200] px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
                                >
                                    <Sparkles size={15} />
                                    <span>
                                        {selectedEffectiveStatus === "cancelled"
                                            ? "Start New Plan"
                                            : "Upgrade Store Plan"}
                                    </span>
                                </Link>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            <Link
                                to={`/dashboard/billing/invoices?storeId=${encodeURIComponent(
                                    selectedCard.storeId
                                )}`}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                            >
                                <FileText size={14} />
                                <span>Store Invoices</span>
                            </Link>

                            <Link
                                to={`/dashboard/billing/payment-history?storeId=${encodeURIComponent(
                                    selectedCard.storeId
                                )}`}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                            >
                                <Receipt size={14} />
                                <span>Store Payments</span>
                            </Link>

                            {canCancel && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setCancelError("");
                                        setCancelModalOpen(true);
                                    }}
                                    disabled={Boolean(actionLoading)}
                                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                                >
                                    Cancel Subscription
                                </button>
                            )}
                        </div>
                    </div>
                </section>
            )}

            {/* Section 3: Recent Invoices & Payments Strip */}
            <div className="grid gap-6 lg:grid-cols-2">
                <section className="rounded-2xl border border-gray-200 bg-white p-6">
                    <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                        <div>
                            <h2 className="text-base font-bold text-gray-900">
                                Recent Invoices
                            </h2>
                            <p className="text-xs text-gray-500">
                                GST receipts issued for captured payments.
                            </p>
                        </div>
                        <Link
                            to="/dashboard/billing/invoices"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF7200] hover:underline"
                        >
                            View all <ArrowRight size={13} />
                        </Link>
                    </div>

                    {loading ? (
                        <div className="mt-4 h-36 animate-pulse rounded-xl bg-gray-100" />
                    ) : recentInvoices.length === 0 ? (
                        <p className="py-8 text-center text-sm text-gray-500">
                            No invoices issued yet. Paid template purchases and
                            renewals generate PDF invoices automatically.
                        </p>
                    ) : (
                        <div className="mt-3 divide-y divide-gray-100">
                            {recentInvoices.map((inv) => (
                                <div
                                    key={inv._id}
                                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                                >
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2">
                                            <Link
                                                to={`/dashboard/billing/invoices/${encodeURIComponent(
                                                    inv._id
                                                )}`}
                                                className="text-sm font-bold text-gray-900 hover:text-[#FF7200]"
                                            >
                                                {inv.invoiceNumber}
                                            </Link>
                                            <StatusPill
                                                status={inv.status}
                                                variant="invoice"
                                            />
                                        </div>
                                        <p className="mt-0.5 truncate text-xs text-gray-500">
                                            {inv.storeId?.storeName || "Storefront"} ·{" "}
                                            {formatBillingDate(inv.issuedAt)}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <span className="text-sm font-bold text-gray-900">
                                            {formatCurrencyPaise(inv.totalAmount)}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => handleDownloadInvoice(inv)}
                                            disabled={downloadingId === String(inv._id)}
                                            title="Download PDF"
                                            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                        >
                                            {downloadingId === String(inv._id) ? (
                                                <Loader2
                                                    size={13}
                                                    className="animate-spin"
                                                />
                                            ) : (
                                                <Download size={13} />
                                            )}
                                            <span>PDF</span>
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <section className="rounded-2xl border border-gray-200 bg-white p-6">
                    <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                        <div>
                            <h2 className="text-base font-bold text-gray-900">
                                Recent Payments
                            </h2>
                            <p className="text-xs text-gray-500">
                                Razorpay checkout and renewal transactions.
                            </p>
                        </div>
                        <Link
                            to="/dashboard/billing/payment-history"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF7200] hover:underline"
                        >
                            View all <ArrowRight size={13} />
                        </Link>
                    </div>

                    {loading ? (
                        <div className="mt-4 h-36 animate-pulse rounded-xl bg-gray-100" />
                    ) : recentPayments.length === 0 ? (
                        <p className="py-8 text-center text-sm text-gray-500">
                            No payment transactions recorded yet.
                        </p>
                    ) : (
                        <div className="mt-3 divide-y divide-gray-100">
                            {recentPayments.map((pay) => (
                                <div
                                    key={pay._id}
                                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                                >
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2">
                                            <span className="truncate font-mono text-xs font-semibold text-gray-800">
                                                {pay.orderId}
                                            </span>
                                            <StatusPill
                                                status={pay.status}
                                                variant="payment"
                                            />
                                        </div>
                                        <p className="mt-0.5 truncate text-xs text-gray-500">
                                            {pay.storeName || "Storefront"} ·{" "}
                                            {formatBillingDate(
                                                pay.verifiedAt || pay.createdAt
                                            )}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <span className="text-sm font-bold text-gray-900">
                                            {formatCurrencyPaise(pay.amount)}
                                        </span>
                                        {pay.invoice?._id && (
                                            <Link
                                                to={`/dashboard/billing/invoices/${encodeURIComponent(
                                                    pay.invoice._id
                                                )}`}
                                                className="text-xs font-semibold text-[#FF7200] hover:underline"
                                            >
                                                {pay.invoice.invoiceNumber}
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>

            {/* Section 4: Editable Billing Profile & GST Details */}
            <BillingProfileForm
                key={
                    profile
                        ? `${profile.userId}_${JSON.stringify(profile.billingDetails)}`
                        : "loading"
                }
                profile={profile}
                loading={loading}
                onSaved={(updated) => setProfile(updated)}
            />

            {cancelModalOpen && (
                <CancelSubscriptionModal
                    open={cancelModalOpen}
                    subscription={selectedSub}
                    storeName={selectedCard?.storeName}
                    submitting={actionLoading === "cancel"}
                    error={cancelError}
                    onClose={() => setCancelModalOpen(false)}
                    onConfirm={handleConfirmCancel}
                />
            )}
        </div>
    );
}
