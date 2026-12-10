// src/admin/pages/Subscriptions.jsx

import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import {
    CreditCard,
    CheckCircle2,
    Clock,
    XCircle,
    Search,
    RefreshCw,
    Eye,
    CalendarPlus,
    Ban,
    RotateCcw,
    X,
    AlertCircle,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";

import { apiFetch, getStoredUser } from "../../utils/api";
import {
    formatBillingDate,
    formatCurrencyPaise,
    formatCycleLabel,
    formatPlanName,
} from "../../utils/billingApi";

const SUBS_PER_PAGE = 10;

const STATUS_BADGES = {
    active: "bg-green-50 text-green-700",
    grace_period: "bg-amber-50 text-amber-700",
    expired: "bg-red-50 text-red-700",
    cancelled: "bg-gray-100 text-gray-600",
    pending: "bg-blue-50 text-blue-700",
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

export default function AdminSubscriptions() {
    const outletContext = useOutletContext() || {};
    const currentUser = outletContext.currentUser || getStoredUser();

    const isSuperAdmin = currentUser?.role === "superadmin";
    const permissions = Array.isArray(currentUser?.permissions)
        ? currentUser.permissions
        : [];
    const canManageSubscriptions =
        isSuperAdmin || permissions.includes("Manage Subscriptions");

    const [subscriptions, setSubscriptions] = useState([]);
    const [statistics, setStatistics] = useState({
        total: 0,
        active: 0,
        gracePeriod: 0,
        expired: 0,
        cancelled: 0,
    });
    const [pagination, setPagination] = useState({
        total: 0,
        page: 1,
        limit: SUBS_PER_PAGE,
        totalPages: 1,
    });

    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [planFilter, setPlanFilter] = useState("all");
    const [refreshKey, setRefreshKey] = useState(0);

    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState(null);
    const [error, setError] = useState("");
    const [actionMessage, setActionMessage] = useState("");
    const [selectedSub, setSelectedSub] = useState(null);

    const triggerReload = () => {
        setLoading(true);
        setError("");
        setRefreshKey((k) => k + 1);
    };

    useEffect(() => {
        const controller = new AbortController();
        const params = new URLSearchParams({
            page: String(page),
            limit: String(SUBS_PER_PAGE),
            search,
            status: statusFilter,
            plan: planFilter,
        });

        apiFetch(`/admin/subscriptions?${params.toString()}`, {
            signal: controller.signal,
        })
            .then((res) => {
                setError("");
                setSubscriptions(Array.isArray(res?.data) ? res.data : []);
                if (res?.statistics) setStatistics(res.statistics);
                if (res?.pagination) setPagination(res.pagination);
            })
            .catch((err) => {
                if (err.name === "AbortError") return;
                console.error("Failed to load admin subscriptions:", err);
                setError(err.message || "Failed to load subscriptions.");
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            });

        return () => controller.abort();
    }, [page, search, statusFilter, planFilter, refreshKey]);

    const handleManageAction = async (sub, action, extra = {}) => {
        if (!canManageSubscriptions || processingId) return;
        try {
            setProcessingId(sub._id);
            setError("");
            setActionMessage("");
            const res = await apiFetch(
                `/admin/subscriptions/${sub._id}/status`,
                {
                    method: "PATCH",
                    body: { action, ...extra },
                }
            );
            setActionMessage(res?.message || "Subscription updated.");
            if (selectedSub?._id === sub._id && res?.data) {
                setSelectedSub(res.data);
            }
            triggerReload();
        } catch (err) {
            setError(err.message || "Failed to update subscription.");
        } finally {
            setProcessingId(null);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">
                        Subscription Management
                    </h1>
                    <p className="mt-1 text-sm text-gray-500">
                        Monitor store plans, renewal windows, grace periods, and cancellations.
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
                    title="Total Subscriptions"
                    value={statistics.total}
                    icon={CreditCard}
                    description="Across all storefronts"
                />
                <SummaryCard
                    title="Active"
                    value={statistics.active}
                    icon={CheckCircle2}
                    description="Currently active plans"
                />
                <SummaryCard
                    title="Grace Period"
                    value={statistics.gracePeriod}
                    icon={Clock}
                    description="Awaiting renewal"
                />
                <SummaryCard
                    title="Expired / Cancelled"
                    value={(statistics.expired || 0) + (statistics.cancelled || 0)}
                    icon={XCircle}
                    description="Ended or downgraded"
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
                            placeholder="Search by user email or store name..."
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
                            value={planFilter}
                            onChange={(e) => {
                                setLoading(true);
                                setPlanFilter(e.target.value);
                                setPage(1);
                            }}
                            className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-orange-500"
                        >
                            <option value="all">All Plans</option>
                            <option value="starter">Starter</option>
                            <option value="pro">Pro Storefront</option>
                            <option value="business_growth">Business Growth</option>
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
                            <option value="active">Active</option>
                            <option value="grace_period">Grace Period</option>
                            <option value="expired">Expired</option>
                            <option value="cancelled">Cancelled</option>
                        </select>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[920px] text-left">
                        <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                            <tr>
                                <th className="px-5 py-3.5 font-medium">Store & Owner</th>
                                <th className="px-5 py-3.5 font-medium">Plan</th>
                                <th className="px-5 py-3.5 font-medium">Amount</th>
                                <th className="px-5 py-3.5 font-medium">Status</th>
                                <th className="px-5 py-3.5 font-medium">Expiry Date</th>
                                <th className="px-5 py-3.5 text-right font-medium">Actions</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-gray-100 text-sm">
                            {loading ? (
                                <tr>
                                    <td colSpan="6" className="py-12 text-center text-gray-500">
                                        Loading subscriptions...
                                    </td>
                                </tr>
                            ) : subscriptions.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="py-12 text-center text-gray-500">
                                        No subscriptions found.
                                    </td>
                                </tr>
                            ) : (
                                subscriptions.map((sub) => {
                                    const effStatus =
                                        sub.lifecycle?.effectiveStatus || sub.status;
                                    return (
                                        <tr key={sub._id} className="hover:bg-gray-50">
                                            <td className="px-5 py-4">
                                                <p className="font-semibold text-gray-900">
                                                    {sub.storeId?.storeName || "Storefront"}
                                                </p>
                                                <p className="text-xs text-gray-500">
                                                    {sub.userId?.email || sub.userId?.name || "—"}
                                                </p>
                                            </td>
                                            <td className="px-5 py-4">
                                                <p className="font-medium text-gray-900">
                                                    {formatPlanName(sub.plan)}
                                                </p>
                                                <p className="text-xs text-gray-400">
                                                    {sub.plan === "starter"
                                                        ? "Lifetime"
                                                        : formatCycleLabel(sub.billingCycle)}
                                                </p>
                                            </td>
                                            <td className="px-5 py-4 font-semibold text-gray-900">
                                                {sub.amount > 0
                                                    ? formatCurrencyPaise(sub.amount)
                                                    : "Free"}
                                            </td>
                                            <td className="px-5 py-4">
                                                <span
                                                    className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                                                        STATUS_BADGES[effStatus] ||
                                                        "bg-gray-100 text-gray-700"
                                                    }`}
                                                >
                                                    {effStatus.replace("_", " ")}
                                                </span>
                                            </td>
                                            <td className="px-5 py-4 text-gray-500">
                                                {sub.plan === "starter"
                                                    ? "Lifetime"
                                                    : formatBillingDate(sub.expiryDate)}
                                            </td>
                                            <td className="px-5 py-4 text-right">
                                                <div className="inline-flex items-center gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedSub(sub)}
                                                        title="View details"
                                                        className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                                                    >
                                                        <Eye size={16} />
                                                    </button>

                                                    {canManageSubscriptions &&
                                                        sub.plan !== "starter" && (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    disabled={processingId === sub._id}
                                                                    onClick={() =>
                                                                        handleManageAction(sub, "extend", {
                                                                            extendDays: 30,
                                                                        })
                                                                    }
                                                                    title="Extend +30 days"
                                                                    className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50 disabled:opacity-50"
                                                                >
                                                                    <CalendarPlus size={16} />
                                                                </button>

                                                                {effStatus === "active" ? (
                                                                    <button
                                                                        type="button"
                                                                        disabled={
                                                                            processingId === sub._id
                                                                        }
                                                                        onClick={() =>
                                                                            handleManageAction(
                                                                                sub,
                                                                                "cancel"
                                                                            )
                                                                        }
                                                                        title="Cancel subscription"
                                                                        className="rounded-lg p-2 text-red-500 hover:bg-red-50 disabled:opacity-50"
                                                                    >
                                                                        <Ban size={16} />
                                                                    </button>
                                                                ) : (
                                                                    <button
                                                                        type="button"
                                                                        disabled={
                                                                            processingId === sub._id
                                                                        }
                                                                        onClick={() =>
                                                                            handleManageAction(
                                                                                sub,
                                                                                "activate"
                                                                            )
                                                                        }
                                                                        title="Reactivate subscription"
                                                                        className="rounded-lg p-2 text-orange-600 hover:bg-orange-50 disabled:opacity-50"
                                                                    >
                                                                        <RotateCcw size={16} />
                                                                    </button>
                                                                )}
                                                            </>
                                                        )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {pagination.totalPages > 1 && (
                    <div className="flex items-center justify-between border-t border-gray-100 px-5 py-3 text-xs text-gray-500">
                        <span>
                            Page {pagination.page} of {pagination.totalPages} ({pagination.total} subscriptions)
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

            {selectedSub && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                            <h2 className="text-lg font-bold text-gray-900">
                                Subscription Details
                            </h2>
                            <button
                                type="button"
                                onClick={() => setSelectedSub(null)}
                                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <dl className="mt-4 space-y-2.5 text-sm">
                            <div className="flex justify-between">
                                <dt className="text-gray-500">Store</dt>
                                <dd className="font-semibold text-gray-900">
                                    {selectedSub.storeId?.storeName || "—"}
                                </dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-gray-500">Owner</dt>
                                <dd className="font-medium text-gray-900">
                                    {selectedSub.userId?.email || "—"}
                                </dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-gray-500">Plan</dt>
                                <dd className="font-medium text-gray-900">
                                    {formatPlanName(selectedSub.plan)} ({selectedSub.billingCycle})
                                </dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-gray-500">Status</dt>
                                <dd className="font-semibold capitalize text-gray-900">
                                    {(
                                        selectedSub.lifecycle?.effectiveStatus ||
                                        selectedSub.status
                                    ).replace("_", " ")}
                                </dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-gray-500">Started</dt>
                                <dd className="text-gray-900">
                                    {formatBillingDate(selectedSub.startDate)}
                                </dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-gray-500">Expires</dt>
                                <dd className="text-gray-900">
                                    {selectedSub.plan === "starter"
                                        ? "Lifetime"
                                        : formatBillingDate(selectedSub.expiryDate)}
                                </dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-gray-500">Renewals</dt>
                                <dd className="text-gray-900">{selectedSub.renewalCount || 0}</dd>
                            </div>
                        </dl>
                    </div>
                </div>
            )}
        </div>
    );
}
