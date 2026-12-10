// src/admin/pages/Payments.jsx

import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import {
    Receipt,
    CheckCircle2,
    XCircle,
    IndianRupee,
    Search,
    RefreshCw,
    Eye,
    RotateCcw,
    X,
    AlertCircle,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";

import { apiFetch, getStoredUser } from "../../utils/api";
import { formatBillingDate, formatCurrencyPaise } from "../../utils/billingApi";

const PAYMENTS_PER_PAGE = 10;

const STATUS_BADGES = {
    captured: "bg-green-50 text-green-700",
    created: "bg-blue-50 text-blue-700",
    attempted: "bg-amber-50 text-amber-700",
    failed: "bg-red-50 text-red-700",
    refunded: "bg-gray-100 text-gray-700",
};

function SummaryCard({ title, value, icon: Icon, description }) {
    return (
        <div className="rounded-xl border border-gray-200 bg-white p-5">
            <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">{title}</p>
                <div className="rounded-lg bg-orange-50 p-2 text-orange-600">
                    <Icon size={19} />
                </div>
            </div>
            <h3 className="mt-3 text-2xl font-semibold text-gray-900">
                {value ?? 0}
            </h3>
            <p className="mt-1 text-xs text-gray-400">{description}</p>
        </div>
    );
}

export default function AdminPayments() {
    const outletContext = useOutletContext() || {};
    const currentUser = outletContext.currentUser || getStoredUser();

    const isSuperAdmin = currentUser?.role === "superadmin";
    const permissions = Array.isArray(currentUser?.permissions)
        ? currentUser.permissions
        : [];
    const canManagePayments =
        isSuperAdmin || permissions.includes("Manage Payments");

    const [payments, setPayments] = useState([]);
    const [statistics, setStatistics] = useState({
        total: 0,
        captured: 0,
        failed: 0,
        refunded: 0,
        totalRevenuePaise: 0,
    });
    const [pagination, setPagination] = useState({
        total: 0,
        page: 1,
        limit: PAYMENTS_PER_PAGE,
        totalPages: 1,
    });

    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [purposeFilter, setPurposeFilter] = useState("all");
    const [refreshKey, setRefreshKey] = useState(0);

    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState(null);
    const [error, setError] = useState("");
    const [actionMessage, setActionMessage] = useState("");
    const [selectedPayment, setSelectedPayment] = useState(null);

    const triggerReload = () => {
        setLoading(true);
        setError("");
        setRefreshKey((k) => k + 1);
    };

    useEffect(() => {
        const controller = new AbortController();
        const params = new URLSearchParams({
            page: String(page),
            limit: String(PAYMENTS_PER_PAGE),
            search,
            status: statusFilter,
            purpose: purposeFilter,
        });

        apiFetch(`/admin/payments?${params.toString()}`, {
            signal: controller.signal,
        })
            .then((res) => {
                setError("");
                setPayments(Array.isArray(res?.data) ? res.data : []);
                if (res?.statistics) setStatistics(res.statistics);
                if (res?.pagination) setPagination(res.pagination);
            })
            .catch((err) => {
                if (err.name === "AbortError") return;
                console.error("Failed to fetch admin payments:", err);
                setError(err.message || "Failed to load payments.");
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            });

        return () => controller.abort();
    }, [page, search, statusFilter, purposeFilter, refreshKey]);

    const handleInspectPayment = async (payment) => {
        try {
            const res = await apiFetch(`/admin/payments/${payment._id}`);
            setSelectedPayment(res?.data || payment);
        } catch {
            setSelectedPayment(payment);
        }
    };

    const handleRefund = async (payment) => {
        if (!canManagePayments || processingId) return;
        const confirmed = window.confirm(
            `Mark payment ${payment.orderId} (${formatCurrencyPaise(
                payment.amount
            )}) as refunded?`
        );
        if (!confirmed) return;

        try {
            setProcessingId(payment._id);
            setError("");
            setActionMessage("");
            const res = await apiFetch(`/admin/payments/${payment._id}/status`, {
                method: "PATCH",
                body: { status: "refunded" },
            });
            setActionMessage(res?.message || "Payment marked as refunded.");
            if (selectedPayment?._id === payment._id && res?.data) {
                setSelectedPayment(res.data);
            }
            triggerReload();
        } catch (err) {
            setError(err.message || "Failed to update payment status.");
        } finally {
            setProcessingId(null);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">
                        Payment Management
                    </h1>
                    <p className="mt-1 text-sm text-gray-500">
                        Inspect Razorpay orders, captured transactions, invoices, and refunds.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={triggerReload}
                    className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                    <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
                    Refresh
                </button>
            </div>

            {actionMessage && (
                <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                    {actionMessage}
                </div>
            )}

            {error && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    <div className="flex items-center gap-2">
                        <AlertCircle size={17} />
                        <span>{error}</span>
                    </div>
                    <button
                        type="button"
                        onClick={triggerReload}
                        className="font-semibold hover:underline"
                    >
                        Retry
                    </button>
                </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <SummaryCard
                    title="Total Orders"
                    value={statistics.total}
                    icon={Receipt}
                    description="All Razorpay orders"
                />
                <SummaryCard
                    title="Captured"
                    value={statistics.captured}
                    icon={CheckCircle2}
                    description="Verified & captured"
                />
                <SummaryCard
                    title="Failed / Refunded"
                    value={(statistics.failed || 0) + (statistics.refunded || 0)}
                    icon={XCircle}
                    description="Unsuccessful or refunded"
                />
                <SummaryCard
                    title="Captured Revenue"
                    value={formatCurrencyPaise(statistics.totalRevenuePaise || 0)}
                    icon={IndianRupee}
                    description="Total verified INR"
                />
            </div>

            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
                <div className="flex flex-col justify-between gap-3 border-b border-gray-100 p-5 lg:flex-row lg:items-center">
                    <div className="relative flex-1 lg:max-w-sm">
                        <Search
                            size={17}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />
                        <input
                            type="text"
                            placeholder="Search order ID, payment ID, user..."
                            value={search}
                            onChange={(e) => {
                                setLoading(true);
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            className="w-full rounded-xl border border-gray-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-orange-500"
                        />
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <select
                            value={purposeFilter}
                            onChange={(e) => {
                                setLoading(true);
                                setPurposeFilter(e.target.value);
                                setPage(1);
                            }}
                            className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-orange-500"
                        >
                            <option value="all">All Purposes</option>
                            <option value="template_and_subscription">Template & Plan</option>
                            <option value="template_purchase">Template Purchase</option>
                            <option value="subscription">Subscription</option>
                        </select>

                        <select
                            value={statusFilter}
                            onChange={(e) => {
                                setLoading(true);
                                setStatusFilter(e.target.value);
                                setPage(1);
                            }}
                            className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-orange-500"
                        >
                            <option value="all">All Statuses</option>
                            <option value="captured">Captured</option>
                            <option value="created">Created</option>
                            <option value="failed">Failed</option>
                            <option value="refunded">Refunded</option>
                        </select>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[920px] text-left">
                        <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                            <tr>
                                <th className="px-5 py-3.5 font-medium">Order / Payment ID</th>
                                <th className="px-5 py-3.5 font-medium">Customer</th>
                                <th className="px-5 py-3.5 font-medium">Purpose</th>
                                <th className="px-5 py-3.5 font-medium">Amount</th>
                                <th className="px-5 py-3.5 font-medium">Status</th>
                                <th className="px-5 py-3.5 font-medium">Date</th>
                                <th className="px-5 py-3.5 text-right font-medium">Actions</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-gray-100 text-sm">
                            {loading ? (
                                <tr>
                                    <td colSpan="7" className="py-12 text-center text-gray-500">
                                        Loading payments...
                                    </td>
                                </tr>
                            ) : payments.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="py-12 text-center text-gray-500">
                                        No payments found.
                                    </td>
                                </tr>
                            ) : (
                                payments.map((p) => (
                                    <tr key={p._id} className="hover:bg-gray-50">
                                        <td className="px-5 py-4">
                                            <p className="font-mono text-xs font-semibold text-gray-900">
                                                {p.orderId}
                                            </p>
                                            <p className="font-mono text-[11px] text-gray-400">
                                                {p.gatewayPaymentId || "Pending payment"}
                                            </p>
                                        </td>
                                        <td className="px-5 py-4">
                                            <p className="font-medium text-gray-900">
                                                {p.userId?.name || "—"}
                                            </p>
                                            <p className="text-xs text-gray-500">
                                                {p.userId?.email || ""}
                                            </p>
                                        </td>
                                        <td className="px-5 py-4 capitalize text-gray-600">
                                            {(p.purpose || "").replace(/_/g, " ")}
                                        </td>
                                        <td className="px-5 py-4 font-semibold text-gray-900">
                                            {formatCurrencyPaise(p.amount)}
                                        </td>
                                        <td className="px-5 py-4">
                                            <span
                                                className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                                                    STATUS_BADGES[p.status] ||
                                                    "bg-gray-100 text-gray-700"
                                                }`}
                                            >
                                                {p.status}
                                            </span>
                                        </td>
                                        <td className="px-5 py-4 text-xs text-gray-500">
                                            {formatBillingDate(p.verifiedAt || p.createdAt, true)}
                                        </td>
                                        <td className="px-5 py-4 text-right">
                                            <div className="inline-flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => handleInspectPayment(p)}
                                                    title="View payment details"
                                                    className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                                                >
                                                    <Eye size={16} />
                                                </button>

                                                {canManagePayments && p.status === "captured" && (
                                                    <button
                                                        type="button"
                                                        disabled={processingId === p._id}
                                                        onClick={() => handleRefund(p)}
                                                        title="Mark refunded"
                                                        className="rounded-lg p-2 text-amber-600 hover:bg-amber-50 disabled:opacity-50"
                                                    >
                                                        <RotateCcw size={16} />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {pagination.totalPages > 1 && (
                    <div className="flex items-center justify-between border-t border-gray-100 px-5 py-3 text-xs text-gray-500">
                        <span>
                            Page {pagination.page} of {pagination.totalPages} ({pagination.total} payments)
                        </span>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                disabled={page <= 1}
                                onClick={() => {
                                    setLoading(true);
                                    setPage((p) => Math.max(1, p - 1));
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                            >
                                <ChevronLeft size={14} /> Prev
                            </button>
                            <button
                                type="button"
                                disabled={page >= pagination.totalPages}
                                onClick={() => {
                                    setLoading(true);
                                    setPage((p) => Math.min(pagination.totalPages, p + 1));
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                            >
                                Next <ChevronRight size={14} />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {selectedPayment && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                            <h2 className="text-lg font-bold text-gray-900">
                                Payment Details
                            </h2>
                            <button
                                type="button"
                                onClick={() => setSelectedPayment(null)}
                                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <dl className="mt-4 space-y-2.5 text-sm">
                            <div className="flex justify-between">
                                <dt className="text-gray-500">Order ID</dt>
                                <dd className="font-mono text-xs font-semibold text-gray-900">
                                    {selectedPayment.orderId}
                                </dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-gray-500">Gateway Payment ID</dt>
                                <dd className="font-mono text-xs text-gray-900">
                                    {selectedPayment.gatewayPaymentId || "—"}
                                </dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-gray-500">Customer</dt>
                                <dd className="font-medium text-gray-900">
                                    {selectedPayment.userId?.email || "—"}
                                </dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-gray-500">Amount</dt>
                                <dd className="font-semibold text-gray-900">
                                    {formatCurrencyPaise(selectedPayment.amount)}
                                </dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-gray-500">Status</dt>
                                <dd className="font-semibold capitalize text-gray-900">
                                    {selectedPayment.status}
                                </dd>
                            </div>
                            {selectedPayment.invoice && (
                                <div className="flex justify-between">
                                    <dt className="text-gray-500">Invoice</dt>
                                    <dd className="font-semibold text-gray-900">
                                        {selectedPayment.invoice.invoiceNumber}
                                    </dd>
                                </div>
                            )}
                            {selectedPayment.metadata?.templateSlug && (
                                <div className="flex justify-between">
                                    <dt className="text-gray-500">Template</dt>
                                    <dd className="text-gray-900">
                                        {selectedPayment.metadata.templateSlug}
                                    </dd>
                                </div>
                            )}
                        </dl>
                    </div>
                </div>
            )}
        </div>
    );
}
