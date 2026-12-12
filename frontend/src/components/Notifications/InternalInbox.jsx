// src/components/Notifications/InternalInbox.jsx

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    Bell,
    Check,
    CheckCheck,
    Globe,
    Inbox,
    Loader2,
    Mail,
    Megaphone,
    RefreshCw,
    Reply,
    Search,
    Send,
    ShieldCheck,
    AlertCircle,
    ChevronLeft,
    ChevronRight,
    X,
} from "lucide-react";

import { apiFetch, getStoredUser } from "../../utils/api";

const ITEMS_PER_PAGE = 12;

const TYPE_META = {
    internal_mail: {
        label: "TANDAVV Mail",
        badgeCls: "bg-indigo-50 text-indigo-700 border-indigo-200",
    },
    subdomain_requested: {
        label: "Subdomain Request",
        badgeCls: "bg-orange-50 text-orange-700 border-orange-200",
    },
    domain_requested: {
        label: "Domain Registered",
        badgeCls: "bg-amber-50 text-amber-800 border-amber-200",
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
        badgeCls: "bg-yellow-50 text-yellow-800 border-yellow-200",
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

const ROLE_LABELS = {
    superadmin: "Super Admin",
    subadmin: "Sub Admin",
    user: "Merchant",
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

const formatRoleBadge = (person) => {
    if (!person) return "";
    if (person.role === "subadmin" && person.adminTitle) {
        return person.adminTitle;
    }
    return ROLE_LABELS[person.role] || "TANDAVV User";
};

export default function InternalInbox({
    mode = "business",
    currentUser: propUser = null,
    canManageAdminNotices = false,
}) {
    const currentUser = propUser || getStoredUser();
    const currentUserId = String(currentUser?._id || currentUser?.id || "");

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
        sentTotal: 0,
        domainAlerts: 0,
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

    // Compose TANDAVV Internal Mail Modal
    const [showCompose, setShowCompose] = useState(false);
    const [recipientSearch, setRecipientSearch] = useState("");
    const [recipientRoleFilter, setRecipientRoleFilter] = useState("all");
    const [recipients, setRecipients] = useState([]);
    const [loadingRecipients, setLoadingRecipients] = useState(false);
    const [selectedRecipient, setSelectedRecipient] = useState(null);
    const [composeForm, setComposeForm] = useState({
        recipientId: "",
        recipientIdentifier: "",
        storeId: "",
        type: "internal_mail",
        subject: "",
        message: "",
        replyToNotificationId: "",
    });
    const [sending, setSending] = useState(false);
    const [composeError, setComposeError] = useState("");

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

        apiFetch(`/notifications?${params.toString()}`, {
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
                console.error("Failed to fetch notification inbox:", err);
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
        if (!showCompose) return undefined;

        const controller = new AbortController();
        const timer = setTimeout(() => {
            setLoadingRecipients(true);
            const params = new URLSearchParams({
                search: recipientSearch,
                role: recipientRoleFilter,
                limit: "30",
            });
            apiFetch(`/notifications/recipients?${params.toString()}`, {
                signal: controller.signal,
            })
                .then((res) => {
                    const list = Array.isArray(res?.data) ? res.data : [];
                    setRecipients(list);
                })
                .catch((err) => {
                    if (err.name === "AbortError") return;
                    console.error("Failed to fetch internal recipients:", err);
                })
                .finally(() => {
                    if (!controller.signal.aborted) {
                        setLoadingRecipients(false);
                    }
                });
        }, 180);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [showCompose, recipientSearch, recipientRoleFilter]);

    const handleMarkRead = async (notificationId) => {
        if (processingId) return;
        try {
            setProcessingId(notificationId);
            setError("");
            await apiFetch(`/notifications/${notificationId}/read`, {
                method: "PATCH",
            });
            triggerReload();
        } catch (err) {
            setError(err.message || "Failed to mark message as read.");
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
            await apiFetch("/notifications/read-all", {
                method: "PATCH",
            });
            setActionMessage("All inbox items marked as read.");
            triggerReload();
        } catch (err) {
            setError(err.message || "Failed to mark all items as read.");
        } finally {
            setMarkingAll(false);
        }
    };

    const openComposeModal = (replyItem = null) => {
        setComposeError("");
        setActionMessage("");
        setRecipientSearch("");
        setRecipientRoleFilter("all");

        if (replyItem?.senderId) {
            const target = replyItem.senderId;
            setSelectedRecipient(target);
            const baseTitle = String(replyItem.title || "").trim();
            const replySubject = baseTitle.toLowerCase().startsWith("re:")
                ? baseTitle
                : `Re: ${baseTitle || "TANDAVV Message"}`.slice(0, 160);

            setComposeForm({
                recipientId: String(target._id || ""),
                recipientIdentifier: target.email || target.username || "",
                storeId: replyItem.storeId?._id ? String(replyItem.storeId._id) : "",
                type: "internal_mail",
                subject: replySubject,
                message: "",
                replyToNotificationId: String(replyItem._id || ""),
            });
        } else {
            setSelectedRecipient(null);
            setComposeForm({
                recipientId: "",
                recipientIdentifier: "",
                storeId: "",
                type: "internal_mail",
                subject: "",
                message: "",
                replyToNotificationId: "",
            });
        }

        setShowCompose(true);
    };

    const handleSelectRecipient = (userObj) => {
        setSelectedRecipient(userObj);
        setComposeError("");
        setComposeForm((prev) => ({
            ...prev,
            recipientId: String(userObj._id),
            recipientIdentifier: userObj.email || userObj.username || "",
        }));
    };

    const handleSendMail = async (e) => {
        e.preventDefault();
        if (sending) return;

        if (!composeForm.recipientId && !composeForm.recipientIdentifier.trim()) {
            setComposeError("Please select a registered TANDAVV recipient.");
            return;
        }
        if (!composeForm.subject.trim() || !composeForm.message.trim()) {
            setComposeError("Both subject and message are required.");
            return;
        }

        try {
            setSending(true);
            setComposeError("");

            const useAdminBroadcastEndpoint =
                mode === "admin" &&
                canManageAdminNotices &&
                composeForm.type !== "internal_mail";

            if (useAdminBroadcastEndpoint) {
                if (!composeForm.recipientId) {
                    setComposeError("Please select a registered TANDAVV user for admin notices.");
                    setSending(false);
                    return;
                }
                await apiFetch("/admin/notifications/send", {
                    method: "POST",
                    body: JSON.stringify({
                        targetUserId: composeForm.recipientId,
                        storeId: composeForm.storeId || undefined,
                        type: composeForm.type,
                        title: composeForm.subject.trim(),
                        message: composeForm.message.trim(),
                    }),
                });
            } else {
                await apiFetch("/notifications/send", {
                    method: "POST",
                    body: JSON.stringify({
                        recipientId: composeForm.recipientId || undefined,
                        recipientIdentifier: composeForm.recipientId
                            ? undefined
                            : composeForm.recipientIdentifier.trim(),
                        storeId: composeForm.storeId || undefined,
                        subject: composeForm.subject.trim(),
                        message: composeForm.message.trim(),
                        replyToNotificationId: composeForm.replyToNotificationId || undefined,
                    }),
                });
            }

            setShowCompose(false);
            setActionMessage("Internal TANDAVV message sent successfully.");
            setBox("sent");
            setPage(1);
            triggerReload();
        } catch (err) {
            setComposeError(
                err.message ||
                    "Failed to send message. External emails are not allowed on TANDAVV."
            );
        } finally {
            setSending(false);
        }
    };

    const domainTargetPath =
        mode === "admin" ? "/admin/websites" : "/dashboard/website/domain";

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <div className="inline-flex items-center gap-2 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#EA580C]">
                        <ShieldCheck size={14} />
                        TANDAVV System Mail & Alerts Only
                    </div>

                    <h1 className="mt-2 text-2xl font-bold text-gray-900">
                        Notification Inbox
                    </h1>

                    <p className="mt-1 text-sm text-gray-500">
                        {mode === "admin"
                            ? "Receive domain/subdomain registration alerts and send internal TANDAVV messages to users, sub-admins, or super admins."
                            : "View your store updates, domain status notices, and send internal TANDAVV mail to TANDAVV team members or admins."}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    {statistics.unread > 0 && box === "inbox" && (
                        <button
                            type="button"
                            onClick={handleMarkAllRead}
                            disabled={markingAll}
                            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-60"
                        >
                            {markingAll ? (
                                <Loader2 size={16} className="animate-spin" />
                            ) : (
                                <CheckCheck size={16} />
                            )}
                            Mark all read
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={() => openComposeModal(null)}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700"
                    >
                        <Send size={16} />
                        Compose TANDAVV Mail
                    </button>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                        Unread Inbox
                    </p>
                    <p className="mt-2 text-2xl font-bold text-[#EA580C]">
                        {statistics.unread}
                    </p>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                        Total Received
                    </p>
                    <p className="mt-2 text-2xl font-bold text-gray-900">
                        {statistics.inboxTotal}
                    </p>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                        Sent TANDAVV Mail
                    </p>
                    <p className="mt-2 text-2xl font-bold text-gray-900">
                        {statistics.sentTotal}
                    </p>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                        Domain Alerts
                    </p>
                    <p className="mt-2 text-2xl font-bold text-gray-900">
                        {statistics.domainAlerts || 0}
                    </p>
                </div>
            </div>

            {actionMessage && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
                    <span>{actionMessage}</span>
                    <button
                        type="button"
                        onClick={() => setActionMessage("")}
                        className="text-emerald-700 hover:text-emerald-900"
                    >
                        <X size={16} />
                    </button>
                </div>
            )}

            {error && (
                <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                    <AlertCircle size={17} />
                    <span>{error}</span>
                </div>
            )}

            {/* Filter & Mailbox Bar */}
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="inline-flex rounded-xl bg-gray-100 p-1">
                        <button
                            type="button"
                            onClick={() => {
                                setBox("inbox");
                                setPage(1);
                                setTypeFilter("all");
                            }}
                            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                                box === "inbox"
                                    ? "bg-white text-gray-900 shadow-sm"
                                    : "text-gray-500 hover:text-gray-800"
                            }`}
                        >
                            <Inbox size={15} />
                            Inbox ({statistics.inboxTotal})
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setBox("sent");
                                setPage(1);
                                setStatusFilter("all");
                                setTypeFilter("all");
                            }}
                            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                                box === "sent"
                                    ? "bg-white text-gray-900 shadow-sm"
                                    : "text-gray-500 hover:text-gray-800"
                            }`}
                        >
                            <Mail size={15} />
                            Sent ({statistics.sentTotal})
                        </button>
                    </div>

                    <div className="flex flex-1 flex-wrap items-center gap-3 lg:justify-end">
                        <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
                            <Search
                                size={16}
                                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                            />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => {
                                    setSearch(e.target.value);
                                    setPage(1);
                                }}
                                placeholder="Search subject or message..."
                                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2 pl-10 pr-3 text-sm outline-none focus:border-[#EA580C] focus:bg-white"
                            />
                        </div>

                        {box === "inbox" && (
                            <select
                                value={statusFilter}
                                onChange={(e) => {
                                    setStatusFilter(e.target.value);
                                    setPage(1);
                                }}
                                className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-[#EA580C]"
                            >
                                <option value="all">All Status</option>
                                <option value="unread">Unread Only</option>
                                <option value="read">Read Only</option>
                            </select>
                        )}

                        <select
                            value={typeFilter}
                            onChange={(e) => {
                                setTypeFilter(e.target.value);
                                setPage(1);
                            }}
                            className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-[#EA580C]"
                        >
                            <option value="all">All Categories</option>
                            <option value="internal_mail">TANDAVV Mail</option>
                            {mode === "admin" && (
                                <>
                                    <option value="subdomain_requested">Subdomain Requests</option>
                                    <option value="domain_requested">Custom Domain Registrations</option>
                                </>
                            )}
                            <option value="custom_admin_notification">Admin Notice</option>
                            <option value="domain_update">Domain Update</option>
                            <option value="system_alert">System Alert</option>
                            <option value="store_suspended">Store Suspended</option>
                            <option value="store_reactivated">Store Reactivated</option>
                        </select>

                        <button
                            type="button"
                            onClick={triggerReload}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
                            title="Refresh"
                        >
                            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
                            Refresh
                        </button>
                    </div>
                </div>
            </div>

            {/* Notification / Mail List */}
            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                {loading ? (
                    <div className="flex items-center justify-center gap-2 py-16 text-sm text-gray-500">
                        <Loader2 size={18} className="animate-spin text-[#EA580C]" />
                        Loading your TANDAVV inbox...
                    </div>
                ) : notifications.length === 0 ? (
                    <div className="px-6 py-16 text-center">
                        <Bell size={34} className="mx-auto text-gray-300" />
                        <h3 className="mt-3 text-base font-semibold text-gray-800">
                            {box === "sent"
                                ? "No internal messages sent yet"
                                : "Your TANDAVV inbox is empty"}
                        </h3>
                        <p className="mt-1 text-sm text-gray-500">
                            {box === "sent"
                                ? "Messages you send to registered TANDAVV accounts appear here."
                                : "Internal TANDAVV messages and system updates will appear here."}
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
                            const domainName = item.metadata?.domain;
                            const senderPerson = item.senderId;
                            const recipientPerson = item.userId;
                            const canReply =
                                box === "inbox" &&
                                senderPerson?._id &&
                                String(senderPerson._id) !== currentUserId;

                            return (
                                <div
                                    key={item._id}
                                    className={`p-5 transition hover:bg-gray-50/80 ${
                                        isUnread ? "bg-orange-50/40" : ""
                                    }`}
                                >
                                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                                        <div className="min-w-0 flex-1 space-y-2">
                                            <div className="flex flex-wrap items-center gap-2">
                                                {isUnread && (
                                                    <span className="h-2.5 w-2.5 rounded-full bg-[#EA580C]" />
                                                )}

                                                <span
                                                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeCls}`}
                                                >
                                                    {meta.label}
                                                </span>

                                                {domainName && (
                                                    <Link
                                                        to={domainTargetPath}
                                                        className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700 hover:bg-orange-50 hover:text-[#EA580C]"
                                                    >
                                                        <Globe size={12} />
                                                        {domainName}
                                                    </Link>
                                                )}

                                                {item.storeId?.storeName && (
                                                    <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600">
                                                        Store: {item.storeId.storeName}
                                                    </span>
                                                )}

                                                <span className="text-xs text-gray-400">
                                                    {formatTimestamp(item.createdAt)}
                                                </span>
                                            </div>

                                            <h3 className="text-base font-semibold text-gray-900">
                                                {item.title}
                                            </h3>

                                            <p className="whitespace-pre-line text-sm leading-6 text-gray-600">
                                                {item.message}
                                            </p>

                                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-gray-500">
                                                {box === "sent" && recipientPerson && (
                                                    <span>
                                                        To:{" "}
                                                        <strong className="text-gray-700">
                                                            {recipientPerson.name ||
                                                                recipientPerson.username ||
                                                                recipientPerson.email}
                                                        </strong>{" "}
                                                        ({formatRoleBadge(recipientPerson)} •{" "}
                                                        {recipientPerson.email})
                                                    </span>
                                                )}

                                                {box === "inbox" && senderPerson && (
                                                    <span>
                                                        From:{" "}
                                                        <strong className="text-gray-700">
                                                            {senderPerson.name ||
                                                                senderPerson.username ||
                                                                senderPerson.email}
                                                        </strong>{" "}
                                                        ({formatRoleBadge(senderPerson)} •{" "}
                                                        {senderPerson.email})
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-2">
                                            {canReply && (
                                                <button
                                                    type="button"
                                                    onClick={() => openComposeModal(item)}
                                                    className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#EA580C]"
                                                >
                                                    <Reply size={14} />
                                                    Reply
                                                </button>
                                            )}

                                            {isUnread && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleMarkRead(item._id)}
                                                    disabled={processingId === item._id}
                                                    className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#EA580C] transition hover:bg-orange-50 disabled:opacity-60"
                                                >
                                                    {processingId === item._id ? (
                                                        <Loader2 size={13} className="animate-spin" />
                                                    ) : (
                                                        <Check size={14} />
                                                    )}
                                                    Mark read
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                    <div className="flex items-center justify-between border-t border-gray-100 px-5 py-3.5 text-sm text-gray-600">
                        <span>
                            Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
                        </span>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                disabled={page <= 1}
                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold hover:bg-gray-50 disabled:opacity-40"
                            >
                                <ChevronLeft size={14} />
                                Previous
                            </button>
                            <button
                                type="button"
                                disabled={page >= pagination.totalPages}
                                onClick={() => setPage((p) => p + 1)}
                                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold hover:bg-gray-50 disabled:opacity-40"
                            >
                                Next
                                <ChevronRight size={14} />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Compose Internal TANDAVV Mail Modal */}
            {showCompose && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
                        <div className="flex items-start justify-between border-b border-gray-100 pb-4">
                            <div className="flex items-center gap-2.5">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#EA580C]">
                                    <Megaphone size={20} />
                                </div>
                                <div>
                                    <h2 className="text-lg font-bold text-gray-900">
                                        {composeForm.replyToNotificationId
                                            ? "Reply via TANDAVV System Mail"
                                            : "Compose TANDAVV System Mail"}
                                    </h2>
                                    <p className="text-xs text-gray-500">
                                        Internal platform messaging only — external addresses disabled
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => setShowCompose(false)}
                                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="mt-4 rounded-xl border border-orange-100 bg-orange-50/60 px-3.5 py-2.5 text-xs text-orange-900">
                            Only verified active TANDAVV accounts (Super Admin, Sub-Admin, and
                            Merchants) can receive messages here. External emails cannot be sent.
                        </div>

                        <form onSubmit={handleSendMail} className="mt-4 space-y-4">
                            {/* Recipient Picker */}
                            <div>
                                <div className="flex items-center justify-between gap-2">
                                    <label className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                                        Recipient (Registered TANDAVV Account)
                                    </label>
                                    {selectedRecipient && (
                                        <span className="text-xs font-semibold text-[#EA580C]">
                                            Selected:{" "}
                                            {selectedRecipient.name ||
                                                selectedRecipient.username ||
                                                selectedRecipient.email}{" "}
                                            ({formatRoleBadge(selectedRecipient)})
                                        </span>
                                    )}
                                </div>

                                <div className="mt-1.5 flex flex-wrap gap-1.5">
                                    {[
                                        { key: "all", label: "All Accounts" },
                                        { key: "superadmin", label: "Super Admin" },
                                        { key: "subadmin", label: "Sub Admins" },
                                        { key: "user", label: "Merchants" },
                                    ].map((tab) => (
                                        <button
                                            key={tab.key}
                                            type="button"
                                            onClick={() => setRecipientRoleFilter(tab.key)}
                                            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                                                recipientRoleFilter === tab.key
                                                    ? "bg-[#EA580C] text-white"
                                                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                            }`}
                                        >
                                            {tab.label}
                                        </button>
                                    ))}
                                </div>

                                <input
                                    type="text"
                                    value={recipientSearch}
                                    onChange={(e) => setRecipientSearch(e.target.value)}
                                    placeholder="Search TANDAVV user by name, username, or account email..."
                                    className="mt-2 w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm outline-none focus:border-[#EA580C]"
                                />

                                <div className="mt-2 max-h-40 overflow-y-auto rounded-xl border border-gray-200 divide-y divide-gray-100">
                                    {loadingRecipients ? (
                                        <div className="flex items-center justify-center gap-2 py-4 text-xs text-gray-500">
                                            <Loader2 size={14} className="animate-spin" />
                                            Searching TANDAVV accounts...
                                        </div>
                                    ) : recipients.length === 0 ? (
                                        <div className="px-3 py-4 text-center text-xs text-gray-500">
                                            No matching registered TANDAVV accounts found.
                                        </div>
                                    ) : (
                                        recipients.map((u) => {
                                            const active =
                                                String(composeForm.recipientId) === String(u._id);
                                            return (
                                                <button
                                                    key={u._id}
                                                    type="button"
                                                    onClick={() => handleSelectRecipient(u)}
                                                    className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs transition ${
                                                        active
                                                            ? "bg-orange-50 text-[#EA580C]"
                                                            : "hover:bg-gray-50 text-gray-700"
                                                    }`}
                                                >
                                                    <span className="truncate font-semibold">
                                                        {u.name || u.username}{" "}
                                                        <span className="font-normal text-gray-500">
                                                            ({u.email})
                                                        </span>
                                                    </span>
                                                    <span className="ml-2 shrink-0 rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600">
                                                        {formatRoleBadge(u)}
                                                    </span>
                                                </button>
                                            );
                                        })
                                    )}
                                </div>

                                <div className="mt-2">
                                    <input
                                        type="text"
                                        value={composeForm.recipientIdentifier}
                                        onChange={(e) => {
                                            setSelectedRecipient(null);
                                            setComposeForm((prev) => ({
                                                ...prev,
                                                recipientId: "",
                                                recipientIdentifier: e.target.value,
                                            }));
                                        }}
                                        placeholder="Or enter exact registered TANDAVV email / username"
                                        className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2 text-xs outline-none focus:border-[#EA580C] focus:bg-white"
                                    />
                                </div>
                            </div>

                            {/* Category (shown when Admin has Manage Notifications permission) */}
                            {mode === "admin" && canManageAdminNotices && !composeForm.replyToNotificationId && (
                                <div>
                                    <label className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                                        Message Category
                                    </label>
                                    <select
                                        value={composeForm.type}
                                        onChange={(e) =>
                                            setComposeForm((prev) => ({
                                                ...prev,
                                                type: e.target.value,
                                            }))
                                        }
                                        className="mt-1.5 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#EA580C]"
                                    >
                                        <option value="internal_mail">TANDAVV Internal Mail</option>
                                        <option value="custom_admin_notification">
                                            Official Admin Notice
                                        </option>
                                        <option value="domain_update">Domain Update</option>
                                        <option value="system_alert">System Alert</option>
                                    </select>
                                </div>
                            )}

                            {/* Subject */}
                            <div>
                                <label className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                                    Subject *
                                </label>
                                <input
                                    type="text"
                                    required
                                    maxLength={160}
                                    value={composeForm.subject}
                                    onChange={(e) =>
                                        setComposeForm((prev) => ({
                                            ...prev,
                                            subject: e.target.value,
                                        }))
                                    }
                                    placeholder="e.g. Subdomain DNS Check or Store Support Update"
                                    className="mt-1.5 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#EA580C]"
                                />
                            </div>

                            {/* Message */}
                            <div>
                                <label className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                                    Message *
                                </label>
                                <textarea
                                    required
                                    rows={4}
                                    maxLength={3000}
                                    value={composeForm.message}
                                    onChange={(e) =>
                                        setComposeForm((prev) => ({
                                            ...prev,
                                            message: e.target.value,
                                        }))
                                    }
                                    placeholder="Write your TANDAVV internal message..."
                                    className="mt-1.5 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#EA580C]"
                                />
                            </div>

                            {composeError && (
                                <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                                    <AlertCircle size={15} className="shrink-0" />
                                    <span>{composeError}</span>
                                </div>
                            )}

                            <div className="flex items-center justify-end gap-3 border-t border-gray-100 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowCompose(false)}
                                    className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={sending}
                                    className="inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-700 disabled:opacity-60"
                                >
                                    {sending ? (
                                        <Loader2 size={16} className="animate-spin" />
                                    ) : (
                                        <Send size={16} />
                                    )}
                                    Send TANDAVV Mail
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
