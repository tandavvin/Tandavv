// src/admin/pages/Notifications.jsx

import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import {
    Bell,
    CheckCheck,
    Check,
    Globe,
    Loader2,
    Mail,
    RefreshCw,
    Search,
    Send,
    AlertCircle,
    ChevronLeft,
    ChevronRight,
    X,
    Inbox,
    Megaphone,
} from "lucide-react";

import { apiFetch, getStoredUser } from "../../utils/api";

const ITEMS_PER_PAGE = 12;

const TYPE_META = {
    subdomain_requested: {
        label: "Subdomain Request",
        badgeCls: "bg-orange-50 text-orange-700 border-orange-200",
    },
    custom_admin_notification: {
        label: "Admin Notice",
        badgeCls: "bg-blue-50 text-blue-700 border-blue-200",
    },
    domain_update: {
        label: "Domain Update",
        badgeCls: "bg-purple-50 text-purple-700 border-purple-200",
    },
    system_alert: {
        label: "System Alert",
        badgeCls: "bg-amber-50 text-amber-800 border-amber-200",
    },
    store_suspended: {
        label: "Store Suspended",
        badgeCls: "bg-red-50 text-red-700 border-red-200",
    },
    store_reactivated: {
        label: "Store Reactivated",
        badgeCls: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
};

const formatTimestamp = (value) => {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

export default function AdminNotifications() {
    const outletContext = useOutletContext() || {};
    const currentUser = outletContext.currentUser || getStoredUser();

    const isSuperAdmin = currentUser?.role === "superadmin";
    const permissions = Array.isArray(currentUser?.permissions)
        ? currentUser.permissions
        : [];
    const canManageNotifications =
        isSuperAdmin || permissions.includes("Manage Notifications");

    const [box, setBox] = useState("inbox");
    const [statusFilter, setStatusFilter] = useState("all");
    const [typeFilter, setTypeFilter] = useState("all");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [refreshKey, setRefreshKey] = useState(0);

    const [notifications, setNotifications] = useState([]);
    const [statistics, setStatistics] = useState({
        unread: 0,
        inboxTotal: 0,
        subdomainRequests: 0,
        sentTotal: 0,
    });
    const [pagination, setPagination] = useState({
        total: 0,
        page: 1,
        limit: ITEMS_PER_PAGE,
        totalPages: 1,
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionMessage, setActionMessage] = useState("");
    const [processingId, setProcessingId] = useState("");
    const [markingAll, setMarkingAll] = useState(false);

    // Send Notification Modal state
    const [showCompose, setShowCompose] = useState(false);
    const [userSearch, setUserSearch] = useState("");
    const [targetUsers, setTargetUsers] = useState([]);
    const [loadingUsers, setLoadingUsers] = useState(false);
    const [composeForm, setComposeForm] = useState({
        targetUserId: "",
        storeId: "",
        type: "custom_admin_notification",
        title: "",
        message: "",
    });
    const [sending, setSending] = useState(false);

    const triggerReload = () => {
        setLoading(true);
        setError("");
        setRefreshKey((k) => k + 1);
    };

    useEffect(() => {
        const controller = new AbortController();
        const params = new URLSearchParams({
            box,
            page: String(page),
            limit: String(ITEMS_PER_PAGE),
            status: statusFilter,
            type: typeFilter,
            search,
        });

        apiFetch(`/admin/notifications?${params.toString()}`, {
            signal: controller.signal,
        })
            .then((res) => {
                setError("");
                setNotifications(Array.isArray(res?.data) ? res.data : []);
                if (res?.statistics) setStatistics(res.statistics);
                if (res?.pagination) setPagination(res.pagination);
            })
            .catch((err) => {
                if (err.name === "AbortError") return;
                console.error("Failed to fetch admin notifications:", err);
                setError(err.message || "Failed to load notifications.");
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            });

        return () => controller.abort();
    }, [box, page, statusFilter, typeFilter, search, refreshKey]);

    useEffect(() => {
        if (!showCompose || !canManageNotifications) return undefined;

        const controller = new AbortController();
        const timer = setTimeout(() => {
            setLoadingUsers(true);
            const params = new URLSearchParams({
                search: userSearch,
                limit: "25",
            });
            apiFetch(`/admin/notifications/users?${params.toString()}`, {
                signal: controller.signal,
            })
                .then((res) => {
                    const list = Array.isArray(res?.data) ? res.data : [];
                    setTargetUsers(list);
                })
                .catch((err) => {
                    if (err.name === "AbortError") return;
                    console.error("Failed to load target users:", err);
                })
                .finally(() => {
                    if (!controller.signal.aborted) {
                        setLoadingUsers(false);
                    }
                });
        }, 200);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [showCompose, canManageNotifications, userSearch]);

    const handleMarkRead = async (notificationId) => {
        if (processingId) return;
        try {
            setProcessingId(notificationId);
            setError("");
            await apiFetch(`/admin/notifications/${notificationId}/read`, {
                method: "PATCH",
            });
            triggerReload();
        } catch (err) {
            setError(err.message || "Failed to mark notification as read.");
        } finally {
            setProcessingId("");
        }
    };

    const handleMarkAllRead = async () => {
        if (markingAll || statistics.unread === 0) return;
        try {
            setMarkingAll(true);
            setError("");
            setActionMessage("");
            await apiFetch("/admin/notifications/read-all", {
                method: "PATCH",
            });
            setActionMessage("All inbox notifications marked as read.");
            triggerReload();
        } catch (err) {
            setError(err.message || "Failed to mark notifications as read.");
        } finally {
            setMarkingAll(false);
        }
    };

    const openComposeModal = () => {
        if (!canManageNotifications) return;
        setError("");
        setActionMessage("");
        setUserSearch("");
        setComposeForm({
            targetUserId: "",
            storeId: "",
            type: "custom_admin_notification",
            title: "",
            message: "",
        });
        setShowCompose(true);
    };

    const selectedTargetUser =
        targetUsers.find((u) => String(u._id) === String(composeForm.targetUserId)) ||
        null;
    const selectedUserStores = Array.isArray(selectedTargetUser?.stores)
        ? selectedTargetUser.stores
        : [];

    const handleSendNotification = async (e) => {
        e.preventDefault();
        if (!canManageNotifications || sending) return;

        try {
            setSending(true);
            setError("");
            setActionMessage("");

            await apiFetch("/admin/notifications/send", {
                method: "POST",
                body: {
                    targetUserId: composeForm.targetUserId,
                    storeId: composeForm.storeId || null,
                    type: composeForm.type,
                    title: composeForm.title.trim(),
                    message: composeForm.message.trim(),
                },
            });

            setShowCompose(false);
            setActionMessage(
                `Notification sent to ${
                    selectedTargetUser?.email || selectedTargetUser?.name || "user"
                }.`
            );
            setBox("sent");
            setPage(1);
            triggerReload();
        } catch (err) {
            setError(err.message || "Failed to send notification.");
        } finally {
            setSending(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">
                        Notification Center
                    </h1>
                    <p className="mt-1 text-sm text-gray-500">
                        Review incoming subdomain requests and send direct notifications to platform users.
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={triggerReload}
                        className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                        <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
                        Refresh
                    </button>

                    {box === "inbox" && statistics.unread > 0 && (
                        <button
                            type="button"
                            disabled={markingAll}
                            onClick={handleMarkAllRead}
                            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
                        >
                            <CheckCheck size={15} />
                            Mark All Read
                        </button>
                    )}

                    {canManageNotifications && (
                        <button
                            type="button"
                            onClick={openComposeModal}
                            className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700"
                        >
                            <Send size={15} />
                            Send Notification to User
                        </button>
                    )}
                </div>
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

            {/* Summary KPIs */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl border border-gray-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-500">Unread Alerts</p>
                        <div className="rounded-lg bg-orange-50 p-2 text-orange-600">
                            <Bell size={19} />
                        </div>
                    </div>
                    <h3 className="mt-3 text-2xl font-semibold text-gray-900">
                        {statistics.unread ?? 0}
                    </h3>
                    <p className="mt-1 text-xs text-gray-400">
                        Pending review in your inbox
                    </p>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-500">Subdomain Requests</p>
                        <div className="rounded-lg bg-purple-50 p-2 text-purple-600">
                            <Globe size={19} />
                        </div>
                    </div>
                    <h3 className="mt-3 text-2xl font-semibold text-gray-900">
                        {statistics.subdomainRequests ?? 0}
                    </h3>
                    <p className="mt-1 text-xs text-gray-400">
                        TANDAVV subdomain alerts
                    </p>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-500">Inbox Total</p>
                        <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
                            <Inbox size={19} />
                        </div>
                    </div>
                    <h3 className="mt-3 text-2xl font-semibold text-gray-900">
                        {statistics.inboxTotal ?? 0}
                    </h3>
                    <p className="mt-1 text-xs text-gray-400">
                        Notifications received by you
                    </p>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-500">Sent to Users</p>
                        <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
                            <Megaphone size={19} />
                        </div>
                    </div>
                    <h3 className="mt-3 text-2xl font-semibold text-gray-900">
                        {statistics.sentTotal ?? 0}
                    </h3>
                    <p className="mt-1 text-xs text-gray-400">
                        Direct messages sent by admins
                    </p>
                </div>
            </div>

            {/* Tabs + Filters */}
            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
                <div className="flex flex-col justify-between gap-3 border-b border-gray-100 p-5 lg:flex-row lg:items-center">
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                setBox("inbox");
                                setTypeFilter("all");
                                setPage(1);
                                setLoading(true);
                            }}
                            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                                box === "inbox"
                                    ? "bg-orange-600 text-white"
                                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                            }`}
                        >
                            <Inbox size={14} />
                            Admin Inbox ({statistics.inboxTotal ?? 0})
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setBox("sent");
                                setStatusFilter("all");
                                setTypeFilter("all");
                                setPage(1);
                                setLoading(true);
                            }}
                            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                                box === "sent"
                                    ? "bg-orange-600 text-white"
                                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                            }`}
                        >
                            <Mail size={14} />
                            Sent to Users ({statistics.sentTotal ?? 0})
                        </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div className="relative">
                            <Search
                                size={15}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                            />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => {
                                    setSearch(e.target.value);
                                    setPage(1);
                                    setLoading(true);
                                }}
                                placeholder="Search title or message..."
                                className="rounded-xl border border-gray-200 bg-gray-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-orange-500 focus:bg-white"
                            />
                        </div>

                        {box === "inbox" && (
                            <select
                                value={statusFilter}
                                onChange={(e) => {
                                    setStatusFilter(e.target.value);
                                    setPage(1);
                                    setLoading(true);
                                }}
                                className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 outline-none focus:border-orange-500"
                            >
                                <option value="all">All Status</option>
                                <option value="unread">Unread Only</option>
                            </select>
                        )}

                        <select
                            value={typeFilter}
                            onChange={(e) => {
                                setTypeFilter(e.target.value);
                                setPage(1);
                                setLoading(true);
                            }}
                            className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 outline-none focus:border-orange-500"
                        >
                            <option value="all">All Types</option>
                            {box === "inbox" ? (
                                <option value="subdomain_requested">
                                    Subdomain Requests
                                </option>
                            ) : (
                                <>
                                    <option value="custom_admin_notification">
                                        Admin Notice
                                    </option>
                                    <option value="domain_update">
                                        Domain Update
                                    </option>
                                    <option value="system_alert">
                                        System Alert
                                    </option>
                                </>
                            )}
                        </select>
                    </div>
                </div>

                {/* List */}
                {loading ? (
                    <div className="flex items-center justify-center gap-2 py-16 text-sm text-gray-500">
                        <Loader2 size={18} className="animate-spin text-orange-600" />
                        Loading notifications...
                    </div>
                ) : notifications.length === 0 ? (
                    <div className="px-6 py-16 text-center">
                        <Bell size={32} className="mx-auto mb-3 text-gray-300" />
                        <p className="text-sm font-semibold text-gray-700">
                            {box === "inbox"
                                ? "No notifications in your inbox"
                                : "No custom notifications sent yet"}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                            {box === "inbox"
                                ? "Subdomain requests and platform alerts appear here."
                                : "Use Send Notification to User to message a specific business owner."}
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-gray-100">
                        {notifications.map((item) => {
                            const meta = TYPE_META[item.type] || {
                                label: item.type || "Notification",
                                badgeCls: "bg-gray-100 text-gray-700 border-gray-200",
                            };
                            const isUnread = box === "inbox" && !item.readAt;
                            const domainName = item.metadata?.domain || "";

                            return (
                                <div
                                    key={item._id}
                                    className={`flex flex-col justify-between gap-4 p-5 transition sm:flex-row sm:items-center ${
                                        isUnread ? "bg-orange-50/40" : "hover:bg-gray-50"
                                    }`}
                                >
                                    <div className="min-w-0 flex-1 space-y-1.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span
                                                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeCls}`}
                                            >
                                                {meta.label}
                                            </span>
                                            <h3 className="text-sm font-bold text-gray-900">
                                                {item.title}
                                            </h3>
                                            {isUnread && (
                                                <span className="h-2 w-2 rounded-full bg-orange-600" />
                                            )}
                                        </div>

                                        <p className="text-sm text-gray-600">
                                            {item.message}
                                        </p>

                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-400">
                                            <span>{formatTimestamp(item.createdAt)}</span>

                                            {box === "sent" && item.userId && (
                                                <span>
                                                    To:{" "}
                                                    <strong className="text-gray-600">
                                                        {item.userId.name || item.userId.email}
                                                    </strong>{" "}
                                                    ({item.userId.email})
                                                </span>
                                            )}

                                            {item.senderId && (
                                                <span>
                                                    {box === "inbox" ? "From" : "Sent by"}:{" "}
                                                    <strong className="text-gray-600">
                                                        {item.senderId.name || item.senderId.email}
                                                    </strong>
                                                </span>
                                            )}

                                            {item.storeId?.storeName && (
                                                <span>
                                                    Store:{" "}
                                                    <strong className="text-gray-600">
                                                        {item.storeId.storeName}
                                                    </strong>
                                                </span>
                                            )}

                                            {domainName && (
                                                <span>
                                                    Domain:{" "}
                                                    <strong className="text-gray-600">
                                                        {domainName}
                                                    </strong>
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                                        {item.type === "subdomain_requested" && isSuperAdmin && (
                                            <Link
                                                to="/admin/domains"
                                                className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700 hover:bg-orange-100"
                                            >
                                                <Globe size={13} />
                                                Manage Domain
                                            </Link>
                                        )}

                                        {isUnread && (
                                            <button
                                                type="button"
                                                disabled={processingId === item._id}
                                                onClick={() => handleMarkRead(item._id)}
                                                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                            >
                                                <Check size={13} />
                                                Mark Read
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                    <div className="flex items-center justify-between border-t border-gray-100 px-5 py-3 text-xs text-gray-500">
                        <span>
                            Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
                        </span>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                disabled={page <= 1}
                                onClick={() => {
                                    setPage((p) => Math.max(1, p - 1));
                                    setLoading(true);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 font-medium hover:bg-gray-50 disabled:opacity-40"
                            >
                                <ChevronLeft size={14} />
                                Prev
                            </button>
                            <button
                                type="button"
                                disabled={page >= pagination.totalPages}
                                onClick={() => {
                                    setPage((p) => p + 1);
                                    setLoading(true);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 font-medium hover:bg-gray-50 disabled:opacity-40"
                            >
                                Next
                                <ChevronRight size={14} />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Send Notification Modal */}
            {showCompose && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
                        <div className="flex items-start justify-between gap-3 border-b border-gray-100 pb-4">
                            <div>
                                <h2 className="text-lg font-bold text-gray-900">
                                    Send Notification to User
                                </h2>
                                <p className="mt-0.5 text-xs text-gray-500">
                                    Deliver an in-app notification directly to a specific business user’s dashboard.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowCompose(false)}
                                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleSendNotification} className="mt-4 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-gray-700">
                                    Find User (Search by Name or Email)
                                </label>
                                <input
                                    type="text"
                                    value={userSearch}
                                    onChange={(e) => setUserSearch(e.target.value)}
                                    placeholder="Search user name, email, or username..."
                                    className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-500"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-700">
                                    Recipient User *
                                </label>
                                <select
                                    required
                                    value={composeForm.targetUserId}
                                    onChange={(e) =>
                                        setComposeForm((prev) => ({
                                            ...prev,
                                            targetUserId: e.target.value,
                                            storeId: "",
                                        }))
                                    }
                                    className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-orange-500"
                                >
                                    <option value="">
                                        {loadingUsers
                                            ? "Loading users..."
                                            : targetUsers.length === 0
                                            ? "No matching users found"
                                            : "Select a user..."}
                                    </option>
                                    {targetUsers.map((u) => (
                                        <option key={u._id} value={u._id}>
                                            {u.name || u.username} ({u.email})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {selectedUserStores.length > 0 && (
                                <div>
                                    <label className="block text-xs font-semibold text-gray-700">
                                        Related Storefront (Optional)
                                    </label>
                                    <select
                                        value={composeForm.storeId}
                                        onChange={(e) =>
                                            setComposeForm((prev) => ({
                                                ...prev,
                                                storeId: e.target.value,
                                            }))
                                        }
                                        className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-orange-500"
                                    >
                                        <option value="">
                                            General Account Notification
                                        </option>
                                        {selectedUserStores.map((st) => (
                                            <option key={st._id} value={st._id}>
                                                {st.storeName} ({st.plan || "starter"})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div>
                                <label className="block text-xs font-semibold text-gray-700">
                                    Notification Category
                                </label>
                                <select
                                    value={composeForm.type}
                                    onChange={(e) =>
                                        setComposeForm((prev) => ({
                                            ...prev,
                                            type: e.target.value,
                                        }))
                                    }
                                    className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-orange-500"
                                >
                                    <option value="custom_admin_notification">
                                        General Admin Notice
                                    </option>
                                    <option value="domain_update">
                                        Domain / Subdomain Update
                                    </option>
                                    <option value="system_alert">
                                        Important Alert
                                    </option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-700">
                                    Title *
                                </label>
                                <input
                                    type="text"
                                    required
                                    maxLength={150}
                                    value={composeForm.title}
                                    onChange={(e) =>
                                        setComposeForm((prev) => ({
                                            ...prev,
                                            title: e.target.value,
                                        }))
                                    }
                                    placeholder="e.g. Subdomain Activated or Action Required"
                                    className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-500"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-gray-700">
                                    Message *
                                </label>
                                <textarea
                                    required
                                    rows={4}
                                    maxLength={1000}
                                    value={composeForm.message}
                                    onChange={(e) =>
                                        setComposeForm((prev) => ({
                                            ...prev,
                                            message: e.target.value,
                                        }))
                                    }
                                    placeholder="Write the message for the user..."
                                    className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-500"
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowCompose(false)}
                                    className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={sending || !composeForm.targetUserId}
                                    className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
                                >
                                    {sending && <Loader2 size={15} className="animate-spin" />}
                                    Send Notification
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
