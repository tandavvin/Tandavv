// src/pages/BusinessDashboard/Templates/PurchaseDetails.jsx

import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft,
    ArrowRight,
    AlertCircle,
    RefreshCw,
    Store,
    CreditCard,
    LayoutTemplate,
    Calendar,
    Sparkles,
} from "lucide-react";

import PaymentStatus from "../../../components/BusinessDashboard/Templates/PaymentStatus";
import { fetchPurchaseDetails, formatPaiseToINR } from "../../../utils/templateApi";

function formatDateTime(value) {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function formatPlanLabel(plan) {
    if (!plan) return "Starter";
    return String(plan)
        .replace(/_/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function PurchaseDetails() {
    const { purchaseId } = useParams();
    const navigate = useNavigate();

    const [purchase, setPurchase] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [reloadKey, setReloadKey] = useState(0);
    const [imgError, setImgError] = useState(false);

    useEffect(() => {
        const controller = new AbortController();

        fetchPurchaseDetails(purchaseId, { signal: controller.signal })
            .then((res) => {
                setError("");
                setPurchase(res?.data || null);
            })
            .catch((err) => {
                if (err.name === "AbortError") return;
                console.error("Failed to fetch purchase details:", err);
                setPurchase(null);
                setError(err.message || "Unable to load purchase details.");
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            });

        return () => controller.abort();
    }, [purchaseId, reloadKey]);

    const handleRefresh = useCallback(() => {
        setLoading(true);
        setError("");
        setReloadKey((k) => k + 1);
    }, []);

    if (loading) {
        return (
            <div className="mx-auto max-w-4xl space-y-6">
                <div className="h-5 w-44 animate-pulse rounded bg-gray-200" />
                <div className="h-24 animate-pulse rounded-2xl bg-gray-200" />
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div className="h-64 animate-pulse rounded-2xl bg-gray-200" />
                    <div className="h-64 animate-pulse rounded-2xl bg-gray-100" />
                </div>
            </div>
        );
    }

    if (error || !purchase) {
        return (
            <div className="mx-auto max-w-2xl space-y-4">
                <Link
                    to="/dashboard/purchases"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-[#FF7200]"
                >
                    <ArrowLeft size={16} />
                    Back to Purchase History
                </Link>

                <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
                    <div className="flex items-start gap-3">
                        <AlertCircle className="mt-0.5 shrink-0 text-red-600" size={20} />
                        <div>
                            <h1 className="text-base font-bold text-red-900">
                                Purchase not found
                            </h1>
                            <p className="mt-1 text-sm text-red-700">
                                {error ||
                                    "The requested purchase record could not be loaded or does not belong to your account."}
                            </p>
                            <div className="mt-4 flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={handleRefresh}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
                                >
                                    <RefreshCw size={14} />
                                    Try again
                                </button>
                                <Link
                                    to="/dashboard/purchases"
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                                >
                                    View All Purchases
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    const template =
        purchase.templateId && typeof purchase.templateId === "object"
            ? purchase.templateId
            : null;
    const store =
        purchase.storeId && typeof purchase.storeId === "object"
            ? purchase.storeId
            : null;
    const payment =
        purchase.paymentId && typeof purchase.paymentId === "object"
            ? purchase.paymentId
            : null;
    const subscription =
        purchase.subscriptionId && typeof purchase.subscriptionId === "object"
            ? purchase.subscriptionId
            : null;

    const totalPaise = Number(
        purchase.totalAmount ?? payment?.amount ?? purchase.amount ?? 0
    );
    const templatePaise = Number(purchase.amount ?? 0);
    const planPaise = Math.max(0, totalPaise - templatePaise);
    const isFreeCheckout = totalPaise === 0;
    const isCompleted = purchase.status === "completed";
    const templateSlug = template?.slug || purchase.templateSlug;

    const paymentStatusText = payment?.status
        ? payment.status.toUpperCase()
        : isFreeCheckout
        ? "FREE ACTIVATION"
        : purchase.status.toUpperCase();

    return (
        <div className="mx-auto max-w-4xl space-y-6">
            {/* Breadcrumb */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Link
                    to="/dashboard/purchases"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 transition hover:text-[#FF7200]"
                >
                    <ArrowLeft size={16} />
                    Back to Purchase History
                </Link>

                {isCompleted && store?._id && (
                    <button
                        type="button"
                        onClick={() => navigate(`/editor/${store._id}`)}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#FF7200] px-4 py-2 text-xs font-semibold text-white transition hover:bg-orange-600"
                    >
                        Open Template Editor
                        <ArrowRight size={14} />
                    </button>
                )}
            </div>

            {/* Reused Status Banner */}
            <PaymentStatus status={purchase.status} isFree={isFreeCheckout} />

            {/* Pending / Failed Actions */}
            {purchase.status === "pending" && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-white p-4">
                    <p className="text-xs text-gray-600">
                        Payment confirmation is pending. Refresh to fetch the latest status from the server.
                    </p>
                    <button
                        type="button"
                        onClick={handleRefresh}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                    >
                        <RefreshCw size={14} />
                        Refresh Status
                    </button>
                </div>
            )}

            {purchase.status === "failed" && templateSlug && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-white p-4">
                    <p className="text-xs text-gray-600">
                        This payment failed. You can start a fresh checkout for this template.
                    </p>
                    <Link
                        to={`/dashboard/templates/${templateSlug}/checkout`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF7200] px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600"
                    >
                        Retry Checkout
                        <ArrowRight size={14} />
                    </Link>
                </div>
            )}

            {/* Main 2-Column Info Grid */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {/* Template & Activated Store */}
                <section className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <LayoutTemplate size={18} className="text-[#FF7200]" />
                            <h2 className="text-base font-bold text-gray-900">
                                Template & Store
                            </h2>
                        </div>
                        {templateSlug && (
                            <Link
                                to={`/dashboard/templates/${templateSlug}`}
                                className="text-xs font-semibold text-[#FF7200] hover:underline"
                            >
                                View Template
                            </Link>
                        )}
                    </div>

                    <div className="flex items-center gap-3.5 rounded-xl border border-gray-100 bg-gray-50 p-3">
                        <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-gray-200">
                            {template?.thumbnail && !imgError ? (
                                <img
                                    src={template.thumbnail}
                                    alt={template?.name || purchase.templateSlug}
                                    onError={() => setImgError(true)}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <div className="flex h-full w-full items-center justify-center bg-orange-50 text-orange-400">
                                    <LayoutTemplate size={22} />
                                </div>
                            )}
                        </div>

                        <div className="min-w-0">
                            <span className="inline-block rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-semibold text-[#FF7200]">
                                {template?.category || "Template"}
                            </span>
                            <p className="mt-1 truncate text-sm font-bold text-gray-900">
                                {template?.name || purchase.templateSlug}
                            </p>
                            {template?.version && (
                                <p className="text-[11px] text-gray-500">
                                    v{template.version}
                                </p>
                            )}
                        </div>
                    </div>

                    {template?.description && (
                        <p className="text-xs leading-relaxed text-gray-600">
                            {template.description}
                        </p>
                    )}

                    {/* Store Information */}
                    {store ? (
                        <div className="space-y-2.5 rounded-xl border border-gray-100 bg-gray-50/70 p-4 text-sm">
                            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-600">
                                <Store size={14} className="text-[#FF7200]" />
                                Activated Storefront
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs text-gray-500">Store Name</span>
                                <span className="font-semibold text-gray-900">
                                    {store.storeName}
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs text-gray-500">Store ID</span>
                                <span className="font-mono text-xs font-semibold text-gray-800">
                                    {store._id}
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs text-gray-500">Store Plan</span>
                                <span className="font-semibold text-gray-900">
                                    {formatPlanLabel(store.plan || purchase.plan)}
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs text-gray-500">Publishing</span>
                                <span className="text-xs font-semibold text-gray-800">
                                    {store.published ? "Published" : "Draft"}
                                </span>
                            </div>
                        </div>
                    ) : (
                        <div className="rounded-xl border border-gray-100 bg-gray-50 p-4 text-xs text-gray-500">
                            No storefront is currently linked to this purchase.
                        </div>
                    )}
                </section>

                {/* Transaction, Payment & Subscription */}
                <div className="space-y-6">
                    <section className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
                        <div className="flex items-center gap-2">
                            <CreditCard size={18} className="text-[#FF7200]" />
                            <h2 className="text-base font-bold text-gray-900">
                                Payment & Transaction
                            </h2>
                        </div>

                        <dl className="space-y-3 text-sm">
                            <div className="flex items-center justify-between gap-3">
                                <dt className="text-xs text-gray-500">Purchase ID</dt>
                                <dd className="font-mono text-xs font-semibold text-gray-800">
                                    {purchase._id}
                                </dd>
                            </div>

                            <div className="flex items-center justify-between gap-3">
                                <dt className="text-xs text-gray-500">Template License</dt>
                                <dd className="text-xs font-semibold text-gray-900">
                                    {formatPaiseToINR(templatePaise, {
                                        isFree: templatePaise === 0,
                                    })}
                                </dd>
                            </div>

                            <div className="flex items-center justify-between gap-3">
                                <dt className="text-xs text-gray-500">
                                    Plan ({formatPlanLabel(purchase.plan)})
                                </dt>
                                <dd className="text-xs font-semibold text-gray-900">
                                    {formatPaiseToINR(planPaise, {
                                        isFree: planPaise === 0,
                                    })}
                                </dd>
                            </div>

                            <div className="flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
                                <dt className="text-xs font-semibold text-gray-700">
                                    Total Paid
                                </dt>
                                <dd className="text-base font-bold text-gray-900">
                                    {formatPaiseToINR(totalPaise, {
                                        isFree: isFreeCheckout,
                                    })}
                                </dd>
                            </div>

                            <div className="flex items-center justify-between gap-3">
                                <dt className="text-xs text-gray-500">Payment Status</dt>
                                <dd className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-bold text-gray-800">
                                    {paymentStatusText}
                                </dd>
                            </div>

                            <div className="flex items-center justify-between gap-3">
                                <dt className="flex items-center gap-1 text-xs text-gray-500">
                                    <Calendar size={12} />
                                    Purchased At
                                </dt>
                                <dd className="text-xs font-medium text-gray-800">
                                    {formatDateTime(
                                        purchase.purchasedAt || purchase.createdAt
                                    )}
                                </dd>
                            </div>

                            {payment?.orderId && (
                                <div className="flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
                                    <dt className="text-xs text-gray-500">
                                        Razorpay Order ID
                                    </dt>
                                    <dd className="font-mono text-xs font-semibold text-gray-800">
                                        {payment.orderId}
                                    </dd>
                                </div>
                            )}

                            {payment?.gatewayPaymentId && (
                                <div className="flex items-center justify-between gap-3">
                                    <dt className="text-xs text-gray-500">
                                        Razorpay Payment ID
                                    </dt>
                                    <dd className="font-mono text-xs font-semibold text-gray-800">
                                        {payment.gatewayPaymentId}
                                    </dd>
                                </div>
                            )}

                            {payment?.verifiedAt && (
                                <div className="flex items-center justify-between gap-3">
                                    <dt className="text-xs text-gray-500">Verified At</dt>
                                    <dd className="text-xs font-medium text-gray-800">
                                        {formatDateTime(payment.verifiedAt)}
                                    </dd>
                                </div>
                            )}
                        </dl>
                    </section>

                    {subscription && (
                        <section className="space-y-3 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
                            <div className="flex items-center gap-2">
                                <Sparkles size={18} className="text-[#FF7200]" />
                                <h2 className="text-base font-bold text-gray-900">
                                    Subscription Details
                                </h2>
                            </div>

                            <dl className="space-y-2.5 text-sm">
                                <div className="flex items-center justify-between gap-3">
                                    <dt className="text-xs text-gray-500">Plan</dt>
                                    <dd className="text-xs font-semibold text-gray-900">
                                        {formatPlanLabel(subscription.plan)} (
                                        {subscription.billingCycle})
                                    </dd>
                                </div>
                                <div className="flex items-center justify-between gap-3">
                                    <dt className="text-xs text-gray-500">Status</dt>
                                    <dd className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-bold capitalize text-gray-800">
                                        {subscription.status}
                                    </dd>
                                </div>
                                <div className="flex items-center justify-between gap-3">
                                    <dt className="text-xs text-gray-500">Start Date</dt>
                                    <dd className="text-xs font-medium text-gray-800">
                                        {formatDateTime(subscription.startDate)}
                                    </dd>
                                </div>
                                <div className="flex items-center justify-between gap-3">
                                    <dt className="text-xs text-gray-500">Expiry Date</dt>
                                    <dd className="text-xs font-medium text-gray-800">
                                        {formatDateTime(subscription.expiryDate)}
                                    </dd>
                                </div>
                            </dl>
                        </section>
                    )}
                </div>
            </div>
        </div>
    );
}
