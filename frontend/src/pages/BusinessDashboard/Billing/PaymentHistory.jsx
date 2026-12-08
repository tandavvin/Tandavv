// src/pages/BusinessDashboard/Billing/PaymentHistory.jsx

import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
    ChevronLeft,
    ChevronRight,
    ExternalLink,
    Loader2,
    Receipt,
    RefreshCw,
} from "lucide-react";

import BillingNavTabs from "../../../components/BusinessDashboard/Billing/BillingNavTabs";
import { StatusPill } from "../../../components/BusinessDashboard/Billing/SubscriptionStatusBadge";
import {
    fetchUserPayments,
    fetchUserStores,
    formatBillingDate,
    formatExactPaiseToINR,
    formatPlanLabel,
} from "../../../utils/billingApi";

const PAGE_LIMIT = 10;

const STATUS_OPTIONS = [
    { value: "all", label: "All Statuses" },
    { value: "captured", label: "Captured" },
    { value: "created", label: "Pending" },
    { value: "attempted", label: "Attempted" },
    { value: "failed", label: "Failed" },
    { value: "refunded", label: "Refunded" },
];

const PURPOSE_LABELS = {
    template_purchase: "Template Purchase",
    subscription: "Subscription",
    template_and_subscription: "Template & Plan",
};

export default function PaymentHistory() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [payments, setPayments] = useState([]);
    const [stores, setStores] = useState([]);
    const [pagination, setPagination] = useState({
        total: 0,
        page: 1,
        limit: PAGE_LIMIT,
        totalPages: 1,
    });

    const [storeFilter, setStoreFilter] = useState(
        searchParams.get("storeId") || "all"
    );
    const [statusFilter, setStatusFilter] = useState("all");
    const [page, setPage] = useState(1);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        fetchUserStores({ signal: controller.signal })
            .then((res) => setStores(Array.isArray(res?.data) ? res.data : []))
            .catch(() => {});
        return () => controller.abort();
    }, []);

    useEffect(() => {
        const controller = new AbortController();

        fetchUserPayments({
            page,
            limit: PAGE_LIMIT,
            status: statusFilter,
            storeId: storeFilter,
            signal: controller.signal,
        })
            .then((res) => {
                setError("");
                setPayments(Array.isArray(res?.data) ? res.data : []);
                if (res?.pagination) setPagination(res.pagination);
            })
            .catch((err) => {
                if (err.name === "AbortError") return;
                setError(err.message || "Unable to load payment history.");
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });

        return () => controller.abort();
    }, [page, statusFilter, storeFilter, reloadKey]);

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
                    Payment History
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                    Audit Razorpay orders, payment statuses, and linked invoices across all stores.
                </p>
            </div>

            <BillingNavTabs />

            {/* Filters */}
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-4 sm:flex-row sm:items-center">
                <div className="flex flex-wrap items-center gap-2">
                    {STATUS_OPTIONS.map((opt) => (
                        <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                                setLoading(true);
                                setError("");
                                setStatusFilter(opt.value);
                                setPage(1);
                            }}
                            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                                statusFilter === opt.value
                                    ? "bg-[#FF7200] text-white"
                                    : "bg-gray-50 text-gray-600 hover:bg-orange-50 hover:text-[#FF7200]"
                            }`}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>

                <div className="flex items-center gap-2">
                    <label htmlFor="payStoreFilter" className="text-xs font-semibold text-gray-500">
                        Store:
                    </label>
                    <select
                        id="payStoreFilter"
                        value={storeFilter}
                        onChange={(e) => {
                            const val = e.target.value;
                            setLoading(true);
                            setError("");
                            setStoreFilter(val);
                            setPage(1);
                            setSearchParams(val && val !== "all" ? { storeId: val } : {});
                        }}
                        className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-[#FF7200]"
                    >
                        <option value="all">All Stores</option>
                        {stores.map((s) => (
                            <option key={s._id} value={s._id}>
                                {s.storeName}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {loading ? (
                <div className="flex min-h-[220px] items-center justify-center rounded-2xl border border-gray-200 bg-white">
                    <div className="flex items-center gap-2.5 text-sm text-gray-500">
                        <Loader2 size={18} className="animate-spin text-[#FF7200]" />
                        Loading payments...
                    </div>
                </div>
            ) : error ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
                    <p className="text-sm font-medium text-red-700">{error}</p>
                    <button
                        type="button"
                        onClick={() => {
                            setLoading(true);
                            setError("");
                            setReloadKey((k) => k + 1);
                        }}
                        className="mt-3 inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                    >
                        <RefreshCw size={14} />
                        Retry
                    </button>
                </div>
            ) : payments.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
                    <Receipt size={28} className="mx-auto text-gray-400" />
                    <h3 className="mt-3 text-base font-bold text-gray-900">
                        No payment transactions found
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                        Razorpay checkout orders and subscription renewals will appear here.
                    </p>
                </div>
            ) : (
                <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[840px] text-left text-sm">
                            <thead className="border-b border-gray-100 bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                <tr>
                                    <th className="px-5 py-3.5">Date</th>
                                    <th className="px-5 py-3.5">Store & Purpose</th>
                                    <th className="px-5 py-3.5">Gateway References</th>
                                    <th className="px-5 py-3.5">Amount</th>
                                    <th className="px-5 py-3.5">Status</th>
                                    <th className="px-5 py-3.5 text-right">Links</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {payments.map((pay) => {
                                    const isRenewal =
                                        pay.metadata?.type === "subscription_renewal";

                                    return (
                                        <tr key={pay._id} className="hover:bg-orange-50/30">
                                            <td className="px-5 py-4 text-gray-600">
                                                <p className="font-medium text-gray-900">
                                                    {formatBillingDate(pay.createdAt)}
                                                </p>
                                                {pay.verifiedAt && (
                                                    <p className="text-xs text-gray-400">
                                                        Verified{" "}
                                                        {formatBillingDate(pay.verifiedAt)}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="px-5 py-4">
                                                <p className="font-semibold text-gray-900">
                                                    {pay.storeName || "Storefront"}
                                                </p>
                                                <p className="text-xs text-gray-500">
                                                    {isRenewal
                                                        ? `Subscription Renewal · ${formatPlanLabel(
                                                              pay.metadata?.plan
                                                          )}`
                                                        : PURPOSE_LABELS[pay.purpose] ||
                                                          pay.purpose}
                                                </p>
                                            </td>
                                            <td className="px-5 py-4 font-mono text-xs text-gray-600">
                                                <p>Order: {pay.orderId || "—"}</p>
                                                <p className="text-gray-400">
                                                    Pay: {pay.gatewayPaymentId || "—"}
                                                </p>
                                            </td>
                                            <td className="px-5 py-4">
                                                <p className="font-bold text-gray-900">
                                                    {formatExactPaiseToINR(pay.amount)}
                                                </p>
                                                {(pay.templateAmount > 0 || pay.planAmount > 0) && (
                                                    <p className="text-xs text-gray-500">
                                                        {pay.templateAmount > 0 &&
                                                            `Tpl ${formatExactPaiseToINR(
                                                                pay.templateAmount
                                                            )}`}
                                                        {pay.templateAmount > 0 &&
                                                            pay.planAmount > 0 &&
                                                            " + "}
                                                        {pay.planAmount > 0 &&
                                                            `Plan ${formatExactPaiseToINR(
                                                                pay.planAmount
                                                            )}`}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="px-5 py-4">
                                                <StatusPill
                                                    status={pay.status}
                                                    variant="payment"
                                                />
                                            </td>
                                            <td className="px-5 py-4 text-right">
                                                <div className="inline-flex items-center gap-2">
                                                    {pay.invoice?._id && (
                                                        <Link
                                                            to={`/dashboard/billing/invoices/${pay.invoice._id}`}
                                                            className="inline-flex items-center gap-1 rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-1.5 text-xs font-semibold text-[#FF7200] hover:bg-orange-100"
                                                        >
                                                            {pay.invoice.invoiceNumber}
                                                            <ExternalLink size={12} />
                                                        </Link>
                                                    )}

                                                    {pay.purchaseId && (
                                                        <Link
                                                            to={`/dashboard/purchases/${pay.purchaseId}`}
                                                            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:border-gray-300"
                                                        >
                                                            Purchase
                                                            <ExternalLink size={12} />
                                                        </Link>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {pagination.totalPages > 1 && (
                        <div className="flex items-center justify-between border-t border-gray-100 px-5 py-3.5 text-xs text-gray-600">
                            <span>
                                Page {pagination.page} of {pagination.totalPages} (
                                {pagination.total} payments)
                            </span>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    disabled={page <= 1}
                                    onClick={() => {
                                        setLoading(true);
                                        setPage((p) => Math.max(1, p - 1));
                                    }}
                                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 font-semibold hover:bg-gray-50 disabled:opacity-40"
                                >
                                    <ChevronLeft size={14} />
                                    Prev
                                </button>
                                <button
                                    type="button"
                                    disabled={page >= pagination.totalPages}
                                    onClick={() => {
                                        setLoading(true);
                                        setPage((p) => Math.min(pagination.totalPages, p + 1));
                                    }}
                                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 font-semibold hover:bg-gray-50 disabled:opacity-40"
                                >
                                    Next
                                    <ChevronRight size={14} />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
