// src/pages/BusinessDashboard/Templates/PurchaseHistory.jsx

import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    Search,
    X,
    RotateCcw,
    Receipt,
    LayoutTemplate,
    AlertCircle,
    RefreshCw,
    ChevronLeft,
    ChevronRight,
    ArrowRight,
    ExternalLink,
} from "lucide-react";

import { fetchUserPurchases, formatPaiseToINR } from "../../services/templateService";

const PAGE_LIMIT = 10;

const STATUS_FILTERS = [
    { value: "all", label: "All" },
    { value: "completed", label: "Completed" },
    { value: "pending", label: "Pending" },
    { value: "failed", label: "Failed" },
    { value: "refunded", label: "Refunded" },
];

const STATUS_BADGES = {
    completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
    pending: "bg-amber-50 text-amber-700 border-amber-200",
    failed: "bg-red-50 text-red-700 border-red-200",
    refunded: "bg-gray-100 text-gray-700 border-gray-200",
};

function formatDate(value) {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

function formatPlanLabel(plan) {
    if (!plan) return "Starter";
    return String(plan)
        .replace(/_/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
}

function PurchaseThumbnail({ src, alt }) {
    const [failed, setFailed] = useState(false);

    if (src && !failed) {
        return (
            <img
                src={src}
                alt={alt}
                onError={() => setFailed(true)}
                className="h-full w-full object-cover"
            />
        );
    }

    return (
        <div className="flex h-full w-full items-center justify-center bg-orange-50 text-orange-400">
            <LayoutTemplate size={20} />
        </div>
    );
}

export default function PurchaseHistory() {
    const [purchases, setPurchases] = useState([]);
    const [pagination, setPagination] = useState({
        total: 0,
        page: 1,
        limit: PAGE_LIMIT,
        totalPages: 1,
    });

    const [searchInput, setSearchInput] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [page, setPage] = useState(1);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchInput);
            setPage(1);
            setLoading(true);
        }, 250);

        return () => clearTimeout(timer);
    }, [searchInput]);

    useEffect(() => {
        const controller = new AbortController();

        fetchUserPurchases({
            status: statusFilter,
            search: debouncedSearch,
            page,
            limit: PAGE_LIMIT,
            signal: controller.signal,
        })
            .then((res) => {
                setError("");
                setPurchases(Array.isArray(res?.data) ? res.data : []);
                if (res?.pagination) {
                    setPagination(res.pagination);
                }
            })
            .catch((err) => {
                if (err.name === "AbortError") return;
                console.error("Failed to fetch purchase history:", err);
                setError(err.message || "Unable to load purchase history.");
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            });

        return () => controller.abort();
    }, [statusFilter, debouncedSearch, page, reloadKey]);

    const handleRetry = useCallback(() => {
        setLoading(true);
        setError("");
        setReloadKey((k) => k + 1);
    }, []);

    const hasActiveFilters =
        Boolean(searchInput.trim()) || statusFilter !== "all";

    const resetFilters = () => {
        setLoading(true);
        setSearchInput("");
        setDebouncedSearch("");
        setStatusFilter("all");
        setPage(1);
    };

    const handleStatusChange = (nextStatus) => {
        setLoading(true);
        setStatusFilter(nextStatus);
        setPage(1);
    };

    const handlePageChange = (nextPage) => {
        setLoading(true);
        setPage(nextPage);
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#FF7200]">
                        <Receipt size={13} />
                        Purchase History
                    </div>
                    <h1 className="mt-2 text-2xl font-bold text-gray-900 sm:text-3xl">
                        Templates & Transactions
                    </h1>
                    <p className="mt-1 text-sm text-gray-500">
                        Review your template purchases, payment statuses, and connected storefronts.
                    </p>
                </div>

                <Link
                    to="/dashboard/templates"
                    className="inline-flex items-center gap-2 self-start rounded-xl bg-[#FF7200] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-orange-600 sm:self-auto"
                >
                    Browse Marketplace
                    <ArrowRight size={14} />
                </Link>
            </div>

            {/* Search & Status Filters */}
            <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 sm:max-w-sm">
                    <Search
                        size={16}
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                        type="text"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder="Search by template, store, or order ID..."
                        className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2 pl-9 pr-8 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#FF7200] focus:bg-white focus:outline-none"
                    />
                    {searchInput && (
                        <button
                            type="button"
                            aria-label="Clear search"
                            onClick={() => setSearchInput("")}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                        >
                            <X size={14} />
                        </button>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex flex-wrap rounded-xl border border-gray-200 bg-gray-50 p-1">
                        {STATUS_FILTERS.map((opt) => {
                            const active = statusFilter === opt.value;
                            return (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => handleStatusChange(opt.value)}
                                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                        active
                                            ? "bg-white text-[#FF7200] shadow-sm"
                                            : "text-gray-600 hover:text-gray-900"
                                    }`}
                                >
                                    {opt.label}
                                </button>
                            );
                        })}
                    </div>

                    {hasActiveFilters && (
                        <button
                            type="button"
                            onClick={resetFilters}
                            className="inline-flex items-center gap-1 rounded-xl border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                        >
                            <RotateCcw size={13} />
                            Reset
                        </button>
                    )}
                </div>
            </div>

            {/* Error State */}
            {error && !loading && (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
                    <div className="flex items-start gap-3">
                        <AlertCircle className="mt-0.5 shrink-0 text-red-600" size={20} />
                        <div>
                            <h2 className="text-sm font-bold text-red-900">
                                Failed to load purchase history
                            </h2>
                            <p className="mt-1 text-sm text-red-700">{error}</p>
                            <button
                                type="button"
                                onClick={handleRetry}
                                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
                            >
                                <RefreshCw size={14} />
                                Try again
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Loading Skeleton */}
            {loading && (
                <div className="space-y-3">
                    {Array.from({ length: 4 }).map((_, idx) => (
                        <div
                            key={idx}
                            className="h-24 animate-pulse rounded-2xl border border-gray-200 bg-white"
                        />
                    ))}
                </div>
            )}

            {/* Empty State */}
            {!loading && !error && purchases.length === 0 && (
                <div className="rounded-2xl border border-gray-200 bg-white px-6 py-14 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#FF7200]">
                        <Receipt size={24} />
                    </div>
                    <h2 className="mt-4 text-lg font-bold text-gray-900">
                        {hasActiveFilters
                            ? "No matching purchases found"
                            : "No template purchases yet"}
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                        {hasActiveFilters
                            ? "Try adjusting your search or status filter."
                            : "Explore the Template Marketplace to launch your first storefront."}
                    </p>
                    <div className="mt-5 flex justify-center gap-3">
                        {hasActiveFilters ? (
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="rounded-xl bg-[#FF7200] px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
                            >
                                Reset Filters
                            </button>
                        ) : (
                            <Link
                                to="/dashboard/templates"
                                className="rounded-xl bg-[#FF7200] px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
                            >
                                Explore Templates
                            </Link>
                        )}
                    </div>
                </div>
            )}

            {/* Purchases List */}
            {!loading && !error && purchases.length > 0 && (
                <>
                    <div className="space-y-3">
                        {purchases.map((purchase) => {
                            const template =
                                purchase.templateId &&
                                typeof purchase.templateId === "object"
                                    ? purchase.templateId
                                    : null;
                            const store =
                                purchase.storeId && typeof purchase.storeId === "object"
                                    ? purchase.storeId
                                    : null;
                            const payment =
                                purchase.paymentId &&
                                typeof purchase.paymentId === "object"
                                    ? purchase.paymentId
                                    : null;

                            const totalPaise = Number(
                                purchase.totalAmount ??
                                    payment?.amount ??
                                    purchase.amount ??
                                    0
                            );
                            const badgeStyle =
                                STATUS_BADGES[purchase.status] ||
                                STATUS_BADGES.pending;

                            return (
                                <div
                                    key={purchase._id}
                                    className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-4 transition hover:border-orange-200 hover:shadow-sm md:flex-row md:items-center"
                                >
                                    {/* Left: Thumbnail + Template & Store Meta */}
                                    <div className="flex min-w-0 items-center gap-4">
                                        <div className="h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-gray-100">
                                            <PurchaseThumbnail
                                                src={template?.thumbnail}
                                                alt={template?.name || purchase.templateSlug}
                                            />
                                        </div>

                                        <div className="min-w-0 space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="truncate text-base font-bold text-gray-900">
                                                    {template?.name || purchase.templateSlug}
                                                </h3>
                                                <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-semibold text-gray-700">
                                                    {template?.category || "Template"}
                                                </span>
                                                <span
                                                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold capitalize ${badgeStyle}`}
                                                >
                                                    {purchase.status}
                                                </span>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                                                <span>
                                                    Store:{" "}
                                                    <strong className="text-gray-700">
                                                        {store?.storeName || "Not activated"}
                                                    </strong>
                                                </span>
                                                <span>
                                                    Plan:{" "}
                                                    <strong className="text-gray-700">
                                                        {formatPlanLabel(purchase.plan)}
                                                    </strong>
                                                </span>
                                                <span>
                                                    Date:{" "}
                                                    {formatDate(
                                                        purchase.purchasedAt ||
                                                            purchase.createdAt
                                                    )}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Right: Amount + Actions */}
                                    <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3 md:justify-end md:border-t-0 md:pt-0">
                                        <div className="text-left md:text-right">
                                            <p className="text-base font-bold text-gray-900">
                                                {formatPaiseToINR(totalPaise, {
                                                    isFree: totalPaise === 0,
                                                })}
                                            </p>
                                            {payment?.orderId && (
                                                <p className="font-mono text-[11px] text-gray-400">
                                                    {payment.orderId}
                                                </p>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-2">
                                            {purchase.status === "completed" &&
                                                store?._id && (
                                                    <Link
                                                        to={`/editor/${store._id}`}
                                                        className="inline-flex items-center gap-1 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-semibold text-[#FF7200] transition hover:bg-orange-100"
                                                    >
                                                        Editor
                                                        <ExternalLink size={12} />
                                                    </Link>
                                                )}

                                            <Link
                                                to={`/dashboard/purchases/${purchase._id}`}
                                                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 transition hover:border-gray-300 hover:bg-gray-50"
                                            >
                                                View Details
                                                <ArrowRight size={13} />
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Pagination */}
                    {pagination.totalPages > 1 && (
                        <div className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white px-4 py-3">
                            <p className="text-xs font-medium text-gray-500">
                                Showing page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
                            </p>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    disabled={pagination.page <= 1}
                                    onClick={() =>
                                        handlePageChange(Math.max(1, page - 1))
                                    }
                                    className="inline-flex items-center gap-1 rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <ChevronLeft size={14} />
                                    Previous
                                </button>
                                <button
                                    type="button"
                                    disabled={pagination.page >= pagination.totalPages}
                                    onClick={() =>
                                        handlePageChange(
                                            Math.min(pagination.totalPages, page + 1)
                                        )
                                    }
                                    className="inline-flex items-center gap-1 rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    Next
                                    <ChevronRight size={14} />
                                </button>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
