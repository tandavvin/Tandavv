// src/admin/pages/DomainManagement.jsx


import { useEffect, useState } from "react";
import {
    Globe,
    RefreshCw,
    Search,
    ChevronLeft,
    ChevronRight,
    Eye,
    CheckCircle,
    XCircle,
    Clock,
    ShieldCheck,
    AlertCircle,
    X,
    Lock,
    MoreVertical,
    Power,
    Copy,
    Store,
} from "lucide-react";

import { apiFetch, getStoredUser } from "../../utils/api";

const DOMAINS_PER_PAGE = 10;

const EMPTY_STATS = {
    total: 0,
    active: 0,
    pending: 0,
    disabled: 0,
    verified: 0,
    routingReady: 0,
};

const statusStyles = {
    active: "bg-green-50 text-green-700 border-green-200",
    pending: "bg-yellow-50 text-yellow-700 border-yellow-200",
    disabled: "bg-red-50 text-red-700 border-red-200",
};

function StatusBadge({ status }) {
    const normalizedStatus = status || "pending";

    return (
        <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${statusStyles[normalizedStatus] ||
                "bg-gray-50 text-gray-600 border-gray-200"
                }`}
        >
            {normalizedStatus.charAt(0).toUpperCase() +
                normalizedStatus.slice(1)}
        </span>
    );
}

function SummaryCard({ title, value, icon: Icon, description }) {
    return (
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-sm font-medium text-gray-500">
                        {title}
                    </p>

                    <h3 className="mt-2 text-2xl font-bold text-gray-900">
                        {value}
                    </h3>

                    <p className="mt-1 text-xs text-gray-400">
                        {description}
                    </p>
                </div>

                <div className="rounded-xl bg-orange-50 p-3">
                    <Icon size={22} className="text-[#EA580C]" />
                </div>
            </div>
        </div>
    );
}

function DetailItem({ label, value }) {
    return (
        <div className="border-b border-gray-100 py-3 last:border-0">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                {label}
            </p>

            <div className="mt-1 break-words text-sm font-medium text-gray-800">
                {value ?? "—"}
            </div>
        </div>
    );
}

export default function DomainManagement() {
    const currentUser = getStoredUser();
    const isSuperAdmin = currentUser?.role === "superadmin";

    // Domain data
    const [domains, setDomains] = useState([]);

    // Pagination
    const [pagination, setPagination] = useState({
        total: 0,
        page: 1,
        limit: DOMAINS_PER_PAGE,
        totalPages: 1,
    });

    // Global statistics
    const [stats, setStats] = useState(EMPTY_STATS);

    // Search and filters
    const [page, setPage] = useState(1);
    const [statusFilter, setStatusFilter] = useState("");
    const [typeFilter, setTypeFilter] = useState("");
    const [search, setSearch] = useState("");

    // Loading and messages
    const [loading, setLoading] = useState(Boolean(isSuperAdmin));
    const [error, setError] = useState("");
    const [actionMessage, setActionMessage] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);

    // Domain details
    const [selectedDomain, setSelectedDomain] = useState(null);
    const [detailsLoading, setDetailsLoading] = useState(false);

    // Activation confirmation
    const [activationDomain, setActivationDomain] = useState(null);
    const [confirmDns, setConfirmDns] = useState(false);
    const [confirmSsl, setConfirmSsl] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);

    // Action menu
    const [openMenu, setOpenMenu] = useState(null);

    // Fetch domains from backend
    useEffect(() => {
        if (!isSuperAdmin) return;

        let cancelled = false;

        const loadDomains = async () => {
            try {
                setLoading(true);
                setError("");

                const params = new URLSearchParams({
                    page: String(page),
                    limit: String(DOMAINS_PER_PAGE),
                });

                if (statusFilter) {
                    params.set("status", statusFilter);
                }

                if (typeFilter) {
                    params.set("domainType", typeFilter);
                }

                if (search.trim()) {
                    params.set("search", search.trim());
                }

                const response = await apiFetch(
                    `/admin/domains?${params.toString()}`
                );

                if (cancelled) return;

                if (!response?.success) {
                    throw new Error(
                        response?.message || "Failed to load domains."
                    );
                }

                setDomains(response.data || []);

                setPagination(
                    response.pagination || {
                        total: 0,
                        page: 1,
                        limit: DOMAINS_PER_PAGE,
                        totalPages: 1,
                    }
                );

                setStats({
                    ...EMPTY_STATS,
                    ...(response.stats || {}),
                });
            } catch (err) {
                if (!cancelled) {
                    setError(err.message || "Something went wrong.");
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        loadDomains();

        return () => {
            cancelled = true;
        };
    }, [
        isSuperAdmin,
        page,
        statusFilter,
        typeFilter,
        search,
        refreshKey,
    ]);

    // Refresh domains
    const refreshDomains = () => {
        setActionMessage("");
        setRefreshKey((previous) => previous + 1);
    };

    // Change filters without clearing search
    const handleFilterChange = (setter, value) => {
        setter(value);
        setPage(1);
    };

    // Open domain details
    const openDomainDetails = async (domainId) => {
        try {
            setDetailsLoading(true);
            setSelectedDomain(null);
            setOpenMenu(null);

            const response = await apiFetch(
                `/admin/domains/${domainId}`
            );

            if (!response?.success) {
                throw new Error(
                    response?.message || "Failed to load domain details."
                );
            }

            setSelectedDomain(response.data);
        } catch (err) {
            setActionMessage(
                err.message || "Unable to load domain details."
            );
        } finally {
            setDetailsLoading(false);
        }
    };

    // Activate domain
    const handleActivate = async () => {
        if (!activationDomain || !confirmDns || !confirmSsl) {
            return;
        }

        try {
            setActionLoading(true);
            setActionMessage("");


            const response = await apiFetch(
                `/admin/domains/${activationDomain._id}/activate`,
                {
                    method: "PATCH",
                    body: {
                        confirmDns: true,
                        confirmSsl: true,
                    },
                }
            );


            if (!response?.success) {
                throw new Error(
                    response?.message || "Activation failed."
                );
            }

            setActionMessage(
                response.message || "Domain activated successfully."
            );

            setActivationDomain(null);
            setConfirmDns(false);
            setConfirmSsl(false);

            setRefreshKey((previous) => previous + 1);

            if (selectedDomain?._id === activationDomain._id) {
                setSelectedDomain(null);
            }
        } catch (err) {
            setActionMessage(
                err.message || "Failed to activate domain."
            );
        } finally {
            setActionLoading(false);
        }
    };

    // Disable domain
    const handleDisable = async (domain) => {
        const confirmed = window.confirm(
            `Are you sure you want to disable ${domain.domain}?`
        );

        if (!confirmed) return;

        try {
            setActionLoading(true);
            setActionMessage("");
            setOpenMenu(null);

            const response = await apiFetch(
                `/admin/domains/${domain._id}/disable`,
                {
                    method: "PATCH",
                }
            );

            if (!response?.success) {
                throw new Error(
                    response?.message || "Failed to disable domain."
                );
            }

            setActionMessage(
                response.message || "Domain disabled successfully."
            );

            setRefreshKey((previous) => previous + 1);

            if (selectedDomain?._id === domain._id) {
                setSelectedDomain(null);
            }
        } catch (err) {
            setActionMessage(
                err.message || "Failed to disable domain."
            );
        } finally {
            setActionLoading(false);
        }
    };

    // Open activation dialog
    const openActivationDialog = (domain) => {
        setActivationDomain(domain);
        setConfirmDns(false);
        setConfirmSsl(false);
        setOpenMenu(null);
    };

    // Copy domain
    const copyDomain = async (domain) => {
        try {
            await navigator.clipboard.writeText(domain);
            setActionMessage("Domain copied to clipboard.");
        } catch {
            setActionMessage("Unable to copy domain.");
        }
    };

    // Access restriction
    if (!isSuperAdmin) {
        return (
            <div className="rounded-xl border border-red-200 bg-red-50 p-6">
                <div className="flex items-center gap-3">
                    <Lock className="text-red-600" size={24} />

                    <div>
                        <h2 className="font-semibold text-red-800">
                            Access Restricted
                        </h2>

                        <p className="mt-1 text-sm text-red-600">
                            Only Super Admins can access Domain Management.
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">

            {/* Page Header */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <div className="flex items-center gap-2">
                        <Globe
                            className="text-[#EA580C]"
                            size={25}
                        />

                        <h1 className="text-2xl font-bold text-gray-900">
                            Domain Management
                        </h1>
                    </div>

                    <p className="mt-1 text-sm text-gray-500">
                        Manage storefront subdomains and custom domains across TANDAVV.
                    </p>
                </div>

                <button
                    onClick={refreshDomains}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                >
                    <RefreshCw
                        size={16}
                        className={loading ? "animate-spin" : ""}
                    />
                    Refresh
                </button>
            </div>

            {/* Error Message */}
            {error && (
                <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    <AlertCircle size={18} />
                    {error}
                </div>
            )}

            {/* Action Message */}
            {actionMessage && (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-orange-200 bg-orange-50 p-3 text-sm text-orange-800">
                    <span>{actionMessage}</span>

                    <button
                        onClick={() => setActionMessage("")}
                        className="text-orange-700 hover:text-orange-900"
                    >
                        <X size={16} />
                    </button>
                </div>
            )}

            {/* Global Summary Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <SummaryCard
                    title="Total Domains"
                    value={stats.total}
                    icon={Globe}
                    description="Across all storefronts"
                />

                <SummaryCard
                    title="Active Domains"
                    value={stats.active}
                    icon={CheckCircle}
                    description="Currently active"
                />

                <SummaryCard
                    title="Pending Domains"
                    value={stats.pending}
                    icon={Clock}
                    description="Awaiting activation"
                />

                <SummaryCard
                    title="Verified Domains"
                    value={stats.verified}
                    icon={ShieldCheck}
                    description="Ownership verification completed"
                />
            </div>

            {/* Domains Table */}
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

                {/* Search and Filters */}
                <div className="flex flex-col gap-3 border-b border-gray-200 p-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                        <h2 className="font-semibold text-gray-900">
                            Registered Domains
                        </h2>

                        <p className="mt-1 text-xs text-gray-500">
                            Search and manage all registered domains.
                        </p>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row">
                        {/* Server-side Search */}
                        <div className="relative">
                            <Search
                                size={17}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                            />

                            <input
                                type="text"
                                value={search}
                                onChange={(e) => {
                                    setSearch(e.target.value);
                                    setPage(1);
                                }}
                                placeholder="Search domains or stores..."
                                className="w-full rounded-lg border border-gray-200 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100 sm:w-56"
                            />
                        </div>

                        {/* Status Filter */}
                        <select
                            value={statusFilter}
                            onChange={(e) =>
                                handleFilterChange(
                                    setStatusFilter,
                                    e.target.value
                                )
                            }
                            className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-400"
                        >
                            <option value="">All Statuses</option>
                            <option value="pending">Pending</option>
                            <option value="active">Active</option>
                            <option value="disabled">Disabled</option>
                        </select>

                        {/* Domain Type Filter */}
                        <select
                            value={typeFilter}
                            onChange={(e) =>
                                handleFilterChange(
                                    setTypeFilter,
                                    e.target.value
                                )
                            }
                            className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-400"
                        >
                            <option value="">All Domain Types</option>
                            <option value="subdomain">Subdomain</option>
                            <option value="custom">Custom Domain</option>
                        </select>
                    </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[1050px] text-left">
                        <thead className="bg-gray-50">
                            <tr className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                                <th className="px-5 py-4">Domain</th>
                                <th className="px-5 py-4">Storefront</th>
                                <th className="px-5 py-4">Type</th>
                                <th className="px-5 py-4">Plan</th>
                                <th className="px-5 py-4">Verification</th>
                                <th className="px-5 py-4">Routing</th>
                                <th className="px-5 py-4">Status</th>
                                <th className="px-5 py-4 text-right">Actions</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-gray-100">
                            {loading ? (
                                <tr>
                                    <td
                                        colSpan="8"
                                        className="px-5 py-12 text-center text-sm text-gray-500"
                                    >
                                        <RefreshCw
                                            size={20}
                                            className="mx-auto mb-2 animate-spin text-[#EA580C]"
                                        />
                                        Loading domains...
                                    </td>
                                </tr>
                            ) : domains.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan="8"
                                        className="px-5 py-12 text-center"
                                    >
                                        <Globe
                                            size={30}
                                            className="mx-auto mb-2 text-gray-300"
                                        />

                                        <p className="text-sm font-medium text-gray-700">
                                            No domains found
                                        </p>

                                        <p className="mt-1 text-xs text-gray-400">
                                            Try changing your search or filters.
                                        </p>
                                    </td>
                                </tr>
                            ) : (
                                domains.map((domain) => (
                                    <tr
                                        key={domain._id}
                                        className="transition hover:bg-gray-50"
                                    >
                                        {/* Domain */}
                                        <td className="px-5 py-4">
                                            <div className="flex items-center gap-2">
                                                <Globe
                                                    size={16}
                                                    className="shrink-0 text-[#EA580C]"
                                                />

                                                <div>
                                                    <p className="font-medium text-gray-900">
                                                        {domain.domain}
                                                    </p>

                                                    {domain.isPrimary && (
                                                        <span className="mt-1 inline-block rounded bg-orange-50 px-2 py-0.5 text-[10px] font-semibold text-orange-700">
                                                            PRIMARY
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </td>

                                        {/* Storefront */}
                                        <td className="px-5 py-4">
                                            <p className="text-sm font-medium text-gray-800">
                                                {domain.storeId?.storeName ||
                                                    "Unknown Store"}
                                            </p>

                                            <p className="mt-1 text-xs text-gray-400">
                                                /{domain.storeId?.slug || "—"}
                                            </p>
                                        </td>

                                        {/* Domain Type */}
                                        <td className="px-5 py-4">
                                            <span className="rounded-md bg-gray-100 px-2.5 py-1 text-xs font-medium capitalize text-gray-700">
                                                {domain.domainType}
                                            </span>
                                        </td>

                                        {/* Plan */}
                                        <td className="px-5 py-4">
                                            <span className="text-sm capitalize text-gray-700">
                                                {(domain.plan || "starter").replaceAll(
                                                    "_",
                                                    " "
                                                )}
                                            </span>
                                        </td>

                                        {/* Verification */}
                                        <td className="px-5 py-4">
                                            {domain.isVerified ? (
                                                <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700">
                                                    <CheckCircle size={14} />
                                                    Verified
                                                </span>
                                            ) : domain.domainType === "subdomain" ? (
                                                <span className="text-xs text-gray-500">
                                                    Not required
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 text-xs font-medium text-yellow-700">
                                                    <Clock size={14} />
                                                    Pending
                                                </span>
                                            )}
                                        </td>

                                        {/* Routing */}
                                        <td className="px-5 py-4">
                                            {domain.isRoutingReady ? (
                                                <span className="text-xs font-medium text-green-700">
                                                    Ready
                                                </span>
                                            ) : (
                                                <span className="text-xs text-gray-500">
                                                    Not ready
                                                </span>
                                            )}
                                        </td>

                                        {/* Status */}
                                        <td className="px-5 py-4">
                                            <StatusBadge status={domain.status} />
                                        </td>

                                        {/* Actions */}
                                        <td className="px-5 py-4 text-right">
                                            <div className="relative inline-block">
                                                <button
                                                    onClick={() =>
                                                        setOpenMenu(
                                                            openMenu === domain._id
                                                                ? null
                                                                : domain._id
                                                        )
                                                    }
                                                    className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-800"
                                                    title="Actions"
                                                >
                                                    <MoreVertical size={18} />
                                                </button>

                                                {openMenu === domain._id && (
                                                    <div className="absolute right-0 z-20 mt-1 w-44 rounded-lg border border-gray-200 bg-white py-1 text-left shadow-lg">
                                                        <button
                                                            onClick={() =>
                                                                openDomainDetails(
                                                                    domain._id
                                                                )
                                                            }
                                                            className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50"
                                                        >
                                                            <Eye size={15} />
                                                            View Details
                                                        </button>

                                                        {domain.status !== "active" && (
                                                            <button
                                                                onClick={() =>
                                                                    openActivationDialog(
                                                                        domain
                                                                    )
                                                                }
                                                                className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-green-700 hover:bg-green-50"
                                                            >
                                                                <Power size={15} />
                                                                Activate
                                                            </button>
                                                        )}

                                                        {domain.status !== "disabled" && (
                                                            <button
                                                                onClick={() =>
                                                                    handleDisable(domain)
                                                                }
                                                                className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50"
                                                            >
                                                                <XCircle size={15} />
                                                                Disable
                                                            </button>
                                                        )}

                                                        <button
                                                            onClick={() => {
                                                                copyDomain(domain.domain);
                                                                setOpenMenu(null);
                                                            }}
                                                            className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50"
                                                        >
                                                            <Copy size={15} />
                                                            Copy Domain
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                <div className="flex flex-col gap-3 border-t border-gray-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-gray-500">
                        {pagination.total === 0
                            ? "No domains"
                            : `Page ${pagination.page} of ${Math.max(
                                1,
                                pagination.totalPages
                            )} · ${pagination.total} total domains`}
                    </p>

                    <div className="flex items-center gap-2">
                        <button
                            onClick={() =>
                                setPage((previous) =>
                                    Math.max(1, previous - 1)
                                )
                            }
                            disabled={pagination.page <= 1 || loading}
                            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <ChevronLeft size={16} />
                            Previous
                        </button>

                        <button
                            onClick={() =>
                                setPage((previous) =>
                                    Math.min(
                                        pagination.totalPages || 1,
                                        previous + 1
                                    )
                                )
                            }
                            disabled={
                                pagination.page >= pagination.totalPages ||
                                loading
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            Next
                            <ChevronRight size={16} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Domain Details Drawer */}
            {(selectedDomain || detailsLoading) && (
                <div className="fixed inset-0 z-40 flex justify-end">
                    <button
                        aria-label="Close details"
                        onClick={() => setSelectedDomain(null)}
                        className="absolute inset-0 bg-black/40"
                    />

                    <div className="relative z-10 h-full w-full max-w-lg overflow-y-auto bg-white shadow-2xl">
                        <div className="sticky top-0 flex items-center justify-between border-b border-gray-200 bg-white px-6 py-5">
                            <div>
                                <h2 className="text-lg font-bold text-gray-900">
                                    Domain Details
                                </h2>

                                <p className="mt-1 text-xs text-gray-500">
                                    Domain configuration and storefront information
                                </p>
                            </div>

                            <button
                                onClick={() => setSelectedDomain(null)}
                                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {detailsLoading ? (
                            <div className="p-10 text-center text-sm text-gray-500">
                                <RefreshCw
                                    className="mx-auto mb-3 animate-spin text-[#EA580C]"
                                    size={22}
                                />
                                Loading details...
                            </div>
                        ) : (
                            selectedDomain && (
                                <div className="space-y-6 p-6">
                                    <div className="rounded-xl border border-orange-100 bg-orange-50 p-4">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <p className="break-all text-lg font-bold text-gray-900">
                                                    {selectedDomain.domain}
                                                </p>

                                                <p className="mt-1 text-xs capitalize text-gray-500">
                                                    {selectedDomain.domainType}
                                                </p>
                                            </div>

                                            <StatusBadge
                                                status={selectedDomain.status}
                                            />
                                        </div>
                                    </div>

                                    {/* Domain Information */}
                                    <section>
                                        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-900">
                                            <Globe
                                                size={17}
                                                className="text-[#EA580C]"
                                            />
                                            Domain Information
                                        </h3>

                                        <DetailItem
                                            label="Domain"
                                            value={selectedDomain.domain}
                                        />

                                        <DetailItem
                                            label="Domain Type"
                                            value={selectedDomain.domainType}
                                        />

                                        <DetailItem
                                            label="Plan Snapshot"
                                            value={selectedDomain.plan?.replaceAll(
                                                "_",
                                                " "
                                            )}
                                        />

                                        <DetailItem
                                            label="Primary Domain"
                                            value={
                                                selectedDomain.isPrimary
                                                    ? "Yes"
                                                    : "No"
                                            }
                                        />

                                        <DetailItem
                                            label="Created"
                                            value={
                                                selectedDomain.createdAt
                                                    ? new Date(
                                                        selectedDomain.createdAt
                                                    ).toLocaleString()
                                                    : "—"
                                            }
                                        />

                                        <DetailItem
                                            label="Last Checked"
                                            value={
                                                selectedDomain.lastCheckedAt
                                                    ? new Date(
                                                        selectedDomain.lastCheckedAt
                                                    ).toLocaleString()
                                                    : "Not checked yet"
                                            }
                                        />
                                    </section>

                                    {/* Verification and Routing */}
                                    <section>
                                        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-900">
                                            <ShieldCheck
                                                size={17}
                                                className="text-[#EA580C]"
                                            />
                                            Verification and Routing
                                        </h3>

                                        <DetailItem
                                            label="Ownership Verified"
                                            value={
                                                selectedDomain.isVerified
                                                    ? "Yes"
                                                    : "No"
                                            }
                                        />

                                        <DetailItem
                                            label="Verified At"
                                            value={
                                                selectedDomain.verifiedAt
                                                    ? new Date(
                                                        selectedDomain.verifiedAt
                                                    ).toLocaleString()
                                                    : "—"
                                            }
                                        />

                                        <DetailItem
                                            label="Routing Ready"
                                            value={
                                                selectedDomain.isRoutingReady
                                                    ? "Yes"
                                                    : "No"
                                            }
                                        />
                                    </section>

                                    {/* Associated Storefront */}
                                    <section>
                                        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-900">
                                            <Store
                                                size={17}
                                                className="text-[#EA580C]"
                                            />
                                            Associated Storefront
                                        </h3>

                                        <DetailItem
                                            label="Store Name"
                                            value={selectedDomain.storeId?.storeName}
                                        />

                                        <DetailItem
                                            label="Store Slug"
                                            value={selectedDomain.storeId?.slug}
                                        />

                                        <DetailItem
                                            label="Store Status"
                                            value={selectedDomain.storeId?.status}
                                        />

                                        <DetailItem
                                            label="Published"
                                            value={
                                                selectedDomain.storeId?.published
                                                    ? "Yes"
                                                    : "No"
                                            }
                                        />

                                        <DetailItem
                                            label="Current Store Plan"
                                            value={selectedDomain.storeId?.plan?.replaceAll(
                                                "_",
                                                " "
                                            )}
                                        />
                                    </section>

                                    {/* Domain Actions */}
                                    <div className="flex flex-wrap gap-2 border-t border-gray-100 pt-4">
                                        {selectedDomain.status !== "active" && (
                                            <button
                                                onClick={() =>
                                                    openActivationDialog(
                                                        selectedDomain
                                                    )
                                                }
                                                className="rounded-lg bg-[#EA580C] px-4 py-2.5 text-sm font-medium text-white hover:bg-orange-700"
                                            >
                                                Activate Domain
                                            </button>
                                        )}

                                        {selectedDomain.status !== "disabled" && (
                                            <button
                                                onClick={() =>
                                                    handleDisable(selectedDomain)
                                                }
                                                className="rounded-lg border border-red-200 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
                                            >
                                                Disable Domain
                                            </button>
                                        )}
                                    </div>
                                </div>
                            )
                        )}
                    </div>
                </div>
            )}

            {/* Activation Confirmation Modal */}
            {activationDomain && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
                        <div className="mb-4 flex items-start justify-between">
                            <div className="flex items-center gap-3">
                                <div className="rounded-xl bg-orange-100 p-3">
                                    <Globe
                                        size={22}
                                        className="text-[#EA580C]"
                                    />
                                </div>

                                <div>
                                    <h2 className="font-bold text-gray-900">
                                        Activate Domain
                                    </h2>

                                    <p className="mt-1 break-all text-xs text-gray-500">
                                        {activationDomain.domain}
                                    </p>
                                </div>
                            </div>

                            <button
                                onClick={() => setActivationDomain(null)}
                                disabled={actionLoading}
                                className="rounded-lg p-1 text-gray-500 hover:bg-gray-100"
                            >
                                <X size={19} />
                            </button>
                        </div>

                        <div className="mb-4 rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-xs leading-relaxed text-yellow-800">
                            Activation marks this domain as routing-ready in
                            TANDAVV. The backend does not independently test DNS
                            or SSL. Confirm both have been configured and tested
                            before proceeding.
                        </div>

                        {activationDomain.domainType === "custom" &&
                            !activationDomain.isVerified && (
                                <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                                    This custom domain has not been ownership-verified.
                                    Verify it before activation.
                                </div>
                            )}

                        <div className="space-y-3">
                            <label className="flex cursor-pointer items-start gap-3 text-sm text-gray-700">
                                <input
                                    type="checkbox"
                                    checked={confirmDns}
                                    onChange={(e) =>
                                        setConfirmDns(e.target.checked)
                                    }
                                    className="mt-0.5 h-4 w-4 accent-[#EA580C]"
                                />

                                <span>
                                    I confirm that the required DNS records are
                                    configured and resolving correctly.
                                </span>
                            </label>

                            <label className="flex cursor-pointer items-start gap-3 text-sm text-gray-700">
                                <input
                                    type="checkbox"
                                    checked={confirmSsl}
                                    onChange={(e) =>
                                        setConfirmSsl(e.target.checked)
                                    }
                                    className="mt-0.5 h-4 w-4 accent-[#EA580C]"
                                />

                                <span>
                                    I confirm that HTTPS/SSL is configured and
                                    working for this domain.
                                </span>
                            </label>
                        </div>

                        <div className="mt-6 flex gap-3">
                            <button
                                onClick={() => setActivationDomain(null)}
                                disabled={actionLoading}
                                className="flex-1 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                            >
                                Cancel
                            </button>

                            <button
                                onClick={handleActivate}
                                disabled={
                                    actionLoading ||
                                    !confirmDns ||
                                    !confirmSsl ||
                                    (activationDomain.domainType === "custom" &&
                                        !activationDomain.isVerified)
                                }
                                className="flex-1 rounded-lg bg-[#EA580C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {actionLoading
                                    ? "Activating..."
                                    : "Confirm Activation"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
