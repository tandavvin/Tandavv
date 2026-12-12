// src/components/Notifications/InternalInbox.jsx

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    AlertCircle,
    ArrowLeft,
    Bell,
    Check,
    CheckCheck,
    ChevronLeft,
    ChevronRight,
    Globe,
    Inbox,
    Loader2,
    Mail,
    MailOpen,
    Paperclip,
    PenSquare,
    RefreshCw,
    Reply,
    Search,
    Send,
    ShieldCheck,
    Sparkles,
    X,
} from "lucide-react";

import { apiFetch, getStoredUser } from "../../utils/api";
import { buildPortalUrl, isSubdomainPortalsEnabled } from "../../utils/portalHost";

const ITEMS_PER_PAGE = 25;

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
        label: "Custom Domain",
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

const AVATAR_TONES = [
    "bg-orange-100 text-orange-700",
    "bg-indigo-100 text-indigo-700",
    "bg-emerald-100 text-emerald-700",
    "bg-sky-100 text-sky-700",
    "bg-purple-100 text-purple-700",
    "bg-rose-100 text-rose-700",
];

const getAvatarTone = (seedText = "") => {
    let hash = 0;
    const str = String(seedText || "tandavv");
    for (let i = 0; i < str.length; i += 1) {
        hash = (hash * 31 + str.charCodeAt(i)) % AVATAR_TONES.length;
    }
    return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
};

const getDateGroupLabel = (value) => {
    if (!value) return "Earlier";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "Earlier";

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfYesterday = new Date(startOfToday);
    startOfYesterday.setDate(startOfToday.getDate() - 1);

    if (d >= startOfToday) return "Today";
    if (d >= startOfYesterday) return "Yesterday";
    return "Earlier";
};

const formatListTime = (value) => {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    const now = new Date();
    const isSameDay =
        d.getFullYear() === now.getFullYear() &&
        d.getMonth() === now.getMonth() &&
        d.getDate() === now.getDate();

    if (isSameDay) {
        return d.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
        });
    }
    return d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
    });
};

const formatFullTimestamp = (value) => {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleString("en-IN", {
        weekday: "short",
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

const getInitials = (person, fallback = "TD") => {
    const label = person?.name || person?.username || person?.email || fallback;
    return (
        label
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((w) => w.charAt(0).toUpperCase())
            .join("") || fallback
    );
};

export default function InternalInbox({
    mode = "business",
    currentUser: propUser = null,
    canManageAdminNotices = false,
    hideRibbonDashboardLink = false,
    fullViewport = false,
}) {
    const currentUser = propUser || getStoredUser();
    const currentUserId = String(currentUser?._id || currentUser?.id || "");
    const selfName = currentUser?.name || currentUser?.username || "TANDAVV User";
    const selfEmail = currentUser?.email || "";

    const [activeFolder, setActiveFolder] = useState("inbox"); // inbox | unread | sent | domains
    const [typeFilter, setTypeFilter] = useState("all");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [refreshKey, setRefreshKey] = useState(0);

    const [notifications, setNotifications] = useState([]);
    const [selectedId, setSelectedId] = useState("");
    const [mobileShowReading, setMobileShowReading] = useState(false);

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

    // Inline Quick Reply inside Reading Pane
    const [inlineReplyOpen, setInlineReplyOpen] = useState(false);
    const [inlineReplyMessage, setInlineReplyMessage] = useState("");
    const [sendingInlineReply, setSendingInlineReply] = useState(false);
    const [inlineReplyError, setInlineReplyError] = useState("");

    // New Message / Pop-out Compose Modal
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

    const box = activeFolder === "sent" ? "sent" : "inbox";
    const statusFilter = activeFolder === "unread" ? "unread" : "all";
    const effectiveTypeFilter =
        activeFolder === "domains" ? "domain_alerts" : typeFilter;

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
            type: effectiveTypeFilter,
            search,
        });

        apiFetch(`/notifications?${params.toString()}`, {
            signal: controller.signal,
        })
            .then((res) => {
                setError("");
                const rows = Array.isArray(res?.data) ? res.data : [];
                setNotifications(rows);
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
    }, [box, page, statusFilter, effectiveTypeFilter, search, refreshKey]);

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

    const selectedItem =
        notifications.find((n) => n._id === selectedId) ||
        notifications[0] ||
        null;

    const markSingleAsRead = async (item) => {
        if (!item?._id || box !== "inbox" || item.readAt || processingId) return;
        const targetId = item._id;

        const nowIso = new Date().toISOString();
        setNotifications((prev) =>
            prev.map((row) =>
                row._id === targetId ? { ...row, readAt: nowIso } : row
            )
        );
        setStatistics((prev) => ({
            ...prev,
            unread: Math.max(0, Number(prev.unread || 0) - 1),
        }));

        try {
            setProcessingId(targetId);
            await apiFetch(`/notifications/${targetId}/read`, {
                method: "PATCH",
            });
        } catch (err) {
            setError(err.message || "Failed to mark message as read.");
            triggerReload();
        } finally {
            setProcessingId("");
        }
    };

    const handleSelectMessage = (item) => {
        setSelectedId(item._id);
        setMobileShowReading(true);
        setInlineReplyOpen(false);
        setInlineReplyError("");
        setInlineReplyMessage("");
        if (box === "inbox" && !item.readAt) {
            markSingleAsRead(item);
        }
    };

    const handleFolderChange = (nextFolder) => {
        setActiveFolder(nextFolder);
        setPage(1);
        setSelectedId("");
        setMobileShowReading(false);
        setInlineReplyOpen(false);
        if (nextFolder !== "domains") {
            setTypeFilter("all");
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

    const handleSendInlineReply = async (e) => {
        e.preventDefault();
        if (sendingInlineReply || !selectedItem?.senderId) return;
        const bodyText = inlineReplyMessage.trim();
        if (!bodyText) {
            setInlineReplyError("Reply message cannot be empty.");
            return;
        }

        const baseTitle = String(selectedItem.title || "").trim();
        const replySubject = baseTitle.toLowerCase().startsWith("re:")
            ? baseTitle
            : `Re: ${baseTitle || "TANDAVV Message"}`.slice(0, 160);

        try {
            setSendingInlineReply(true);
            setInlineReplyError("");
            await apiFetch("/notifications/send", {
                method: "POST",
                body: {
                    recipientId: String(selectedItem.senderId._id),
                    storeId: selectedItem.storeId?._id
                        ? String(selectedItem.storeId._id)
                        : undefined,
                    subject: replySubject,
                    message: bodyText,
                    replyToNotificationId: String(selectedItem._id),
                },
            });

            setInlineReplyOpen(false);
            setInlineReplyMessage("");
            setActionMessage(
                `Reply sent via TANDAVV Mail to ${
                    selectedItem.senderId.name ||
                    selectedItem.senderId.email ||
                    "recipient"
                }.`
            );
            triggerReload();
        } catch (err) {
            setInlineReplyError(err.message || "Failed to send reply.");
        } finally {
            setSendingInlineReply(false);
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
                    setComposeError(
                        "Please select a registered TANDAVV user for admin notices."
                    );
                    setSending(false);
                    return;
                }
                await apiFetch("/admin/notifications/send", {
                    method: "POST",
                    body: {
                        targetUserId: composeForm.recipientId,
                        storeId: composeForm.storeId || undefined,
                        type: composeForm.type,
                        title: composeForm.subject.trim(),
                        message: composeForm.message.trim(),
                    },
                });
            } else {
                await apiFetch("/notifications/send", {
                    method: "POST",
                    body: {
                        recipientId: composeForm.recipientId || undefined,
                        recipientIdentifier: composeForm.recipientId
                            ? undefined
                            : composeForm.recipientIdentifier.trim(),
                        storeId: composeForm.storeId || undefined,
                        subject: composeForm.subject.trim(),
                        message: composeForm.message.trim(),
                        replyToNotificationId:
                            composeForm.replyToNotificationId || undefined,
                    },
                });
            }

            setShowCompose(false);
            setActionMessage("Internal TANDAVV mail sent successfully.");
            setActiveFolder("sent");
            setPage(1);
            setSelectedId("");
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

    const portalsEnabled = isSubdomainPortalsEnabled();
    const dashboardHomePath = mode === "admin" ? "/admin/dashboard" : "/dashboard";
    const dashboardExternalUrl = buildPortalUrl(
        mode === "admin" ? "admin" : "dashboard",
        "/"
    );
    const domainTargetPath =
        mode === "admin" ? "/admin/domains" : "/dashboard/website/domain";
    const domainExternalUrl = buildPortalUrl(
        mode === "admin" ? "admin" : "dashboard",
        domainTargetPath
    );

    const folderItems = [
        {
            id: "inbox",
            label: "Inbox",
            icon: Inbox,
            count: statistics.unread > 0 ? statistics.unread : statistics.inboxTotal,
            highlightUnread: statistics.unread > 0,
        },
        {
            id: "unread",
            label: "Unread",
            icon: Mail,
            count: statistics.unread,
            highlightUnread: statistics.unread > 0,
        },
        {
            id: "sent",
            label: "Sent Items",
            icon: Send,
            count: statistics.sentTotal,
            highlightUnread: false,
        },
        ...(mode === "admin"
            ? [
                  {
                      id: "domains",
                      label: "Domain Alerts",
                      icon: Globe,
                      count: statistics.domainAlerts || 0,
                      highlightUnread: false,
                  },
              ]
            : []),
    ];

    const selectedCanReply =
        box === "inbox" &&
        selectedItem?.senderId?._id &&
        String(selectedItem.senderId._id) !== currentUserId;

    // Group notifications chronologically like Microsoft Outlook (Today / Yesterday / Earlier)
    const groupedMessages = notifications.reduce((acc, item) => {
        const groupName = getDateGroupLabel(item.createdAt);
        const existing = acc.find((g) => g.label === groupName);
        if (existing) {
            existing.items.push(item);
        } else {
            acc.push({ label: groupName, items: [item] });
        }
        return acc;
    }, []);

    return (
        <div
            className={`flex w-full flex-col overflow-hidden bg-[#FAF9F8] ${
                fullViewport
                    ? "min-h-[calc(100vh-4rem)] flex-1 border-t-0"
                    : "rounded-xl border border-gray-200 shadow-sm"
            }`}
        >
            {/* Outlook Top App & Command Ribbon */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-gray-200 bg-[#F3F2F1] px-3 py-2.5 sm:px-4">
                <div className="flex flex-wrap items-center gap-2">
                    {!hideRibbonDashboardLink &&
                        (portalsEnabled ? (
                            <a
                                href={dashboardExternalUrl}
                                className="inline-flex items-center gap-1.5 rounded-md border border-gray-300/80 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 shadow-2xs transition hover:bg-gray-50"
                                title="Return to main dashboard"
                            >
                                <ArrowLeft size={13} />
                                Dashboard
                            </a>
                        ) : (
                            <Link
                                to={dashboardHomePath}
                                className="inline-flex items-center gap-1.5 rounded-md border border-gray-300/80 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 shadow-2xs transition hover:bg-gray-50"
                                title="Return to main dashboard"
                            >
                                <ArrowLeft size={13} />
                                Dashboard
                            </Link>
                        ))}

                    <button
                        type="button"
                        onClick={() => openComposeModal(null)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#EA580C] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-orange-700"
                    >
                        <PenSquare size={14} />
                        New mail
                    </button>

                    <div className="hidden h-5 w-px bg-gray-300/80 sm:block" />

                    {selectedCanReply && (
                        <button
                            type="button"
                            onClick={() => {
                                setInlineReplyOpen(true);
                                setInlineReplyError("");
                            }}
                            className="hidden items-center gap-1.5 rounded-md border border-transparent px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:border-gray-300/80 hover:bg-white sm:inline-flex"
                        >
                            <Reply size={14} className="text-[#EA580C]" />
                            Reply
                        </button>
                    )}

                    {statistics.unread > 0 && box === "inbox" && (
                        <button
                            type="button"
                            onClick={handleMarkAllRead}
                            disabled={markingAll}
                            className="inline-flex items-center gap-1.5 rounded-md border border-transparent px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:border-gray-300/80 hover:bg-white disabled:opacity-50"
                        >
                            {markingAll ? (
                                <Loader2 size={14} className="animate-spin" />
                            ) : (
                                <CheckCheck size={14} className="text-[#EA580C]" />
                            )}
                            Mark all read
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={triggerReload}
                        className="inline-flex items-center gap-1.5 rounded-md border border-transparent px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:border-gray-300/80 hover:bg-white"
                        title="Sync / Refresh"
                    >
                        <RefreshCw
                            size={13}
                            className={loading ? "animate-spin text-[#EA580C]" : "text-gray-600"}
                        />
                        <span className="hidden sm:inline">Sync</span>
                    </button>
                </div>

                {/* Search & Type Filter */}
                <div className="flex flex-1 flex-wrap items-center justify-end gap-2 sm:max-w-lg">
                    <div className="relative min-w-[180px] flex-1">
                        <Search
                            size={14}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            placeholder="Search TANDAVV mail..."
                            className="w-full rounded-md border border-gray-300/80 bg-white py-1.5 pl-8 pr-7 text-xs text-gray-800 outline-none focus:border-[#EA580C] focus:ring-1 focus:ring-orange-200"
                        />
                        {search && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearch("");
                                    setPage(1);
                                }}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                aria-label="Clear search"
                            >
                                <X size={13} />
                            </button>
                        )}
                    </div>

                    {activeFolder !== "domains" && (
                        <select
                            value={typeFilter}
                            onChange={(e) => {
                                setTypeFilter(e.target.value);
                                setPage(1);
                            }}
                            className="rounded-md border border-gray-300/80 bg-white px-2.5 py-1.5 text-xs text-gray-700 outline-none focus:border-[#EA580C]"
                        >
                            <option value="all">All Categories</option>
                            <option value="internal_mail">TANDAVV Mail</option>
                            {mode === "admin" && (
                                <>
                                    <option value="subdomain_requested">Subdomain Requests</option>
                                    <option value="domain_requested">Custom Domains</option>
                                </>
                            )}
                            <option value="custom_admin_notification">Admin Notice</option>
                            <option value="domain_update">Domain Update</option>
                            <option value="system_alert">System Alert</option>
                            <option value="store_suspended">Store Suspended</option>
                            <option value="store_reactivated">Store Reactivated</option>
                        </select>
                    )}

                    <span className="hidden items-center gap-1 rounded-md border border-orange-200/80 bg-orange-50 px-2 py-1 text-[11px] font-semibold text-[#EA580C] xl:inline-flex">
                        <ShieldCheck size={12} />
                        Internal Only
                    </span>
                </div>
            </div>

            {actionMessage && (
                <div className="flex items-center justify-between gap-3 border-b border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800">
                    <span>{actionMessage}</span>
                    <button
                        type="button"
                        onClick={() => setActionMessage("")}
                        className="text-emerald-700 hover:text-emerald-900"
                    >
                        <X size={14} />
                    </button>
                </div>
            )}

            {error && (
                <div className="flex items-center gap-2 border-b border-red-200 bg-red-50 px-4 py-2 text-xs font-medium text-red-700">
                    <AlertCircle size={15} />
                    <span>{error}</span>
                </div>
            )}

            {/* Mobile Folder Selector Strip */}
            <div className="flex gap-1.5 overflow-x-auto border-b border-gray-200 bg-[#F3F2F1] px-3 py-2 lg:hidden">
                {folderItems.map((folder) => {
                    const Icon = folder.icon;
                    const active = activeFolder === folder.id;
                    return (
                        <button
                            key={folder.id}
                            type="button"
                            onClick={() => handleFolderChange(folder.id)}
                            className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition ${
                                active
                                    ? "border-[#EA580C] bg-white text-[#EA580C] shadow-2xs"
                                    : "border-transparent text-gray-600 hover:bg-white/60"
                            }`}
                        >
                            <Icon size={13} />
                            <span>{folder.label}</span>
                            {folder.count > 0 && (
                                <span
                                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                                        folder.highlightUnread
                                            ? "bg-[#EA580C] text-white"
                                            : "bg-gray-200 text-gray-700"
                                    }`}
                                >
                                    {folder.count}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>

            {/* Outlook 3-Pane Split Workspace */}
            <div
                className={`flex w-full flex-1 overflow-hidden ${
                    fullViewport
                        ? "min-h-[calc(100vh-116px)] lg:h-[calc(100vh-116px)]"
                        : "min-h-[640px] lg:h-[calc(100vh-175px)]"
                }`}
            >
                {/* Pane 1: Outlook Left Folder Rail (Desktop) */}
                <aside className="hidden w-52 shrink-0 flex-col justify-between border-r border-gray-200 bg-[#F3F2F1]/75 p-3 lg:flex xl:w-60">
                    <div className="space-y-4">
                        {/* Mailbox Identity Card */}
                        <div className="rounded-lg border border-gray-200/80 bg-white p-2.5 shadow-2xs">
                            <div className="flex items-center gap-2.5">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EA580C] text-xs font-bold text-white">
                                    {getInitials(currentUser, "TD")}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-xs font-bold text-gray-900">
                                        {selfName}
                                    </p>
                                    <p className="truncate text-[10px] text-gray-500">
                                        {selfEmail || formatRoleBadge(currentUser)}
                                    </p>
                                </div>
                            </div>
                            <div className="mt-2 flex items-center gap-1.5 border-t border-gray-100 pt-1.5 text-[10px] font-medium text-emerald-700">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                Connected • {formatRoleBadge(currentUser)}
                            </div>
                        </div>

                        {/* Folders List */}
                        <div>
                            <p className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                                Folders
                            </p>

                            <nav className="space-y-0.5">
                                {folderItems.map((folder) => {
                                    const Icon = folder.icon;
                                    const active = activeFolder === folder.id;
                                    return (
                                        <button
                                            key={folder.id}
                                            type="button"
                                            onClick={() => handleFolderChange(folder.id)}
                                            className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-xs transition ${
                                                active
                                                    ? "bg-orange-100/80 font-bold text-[#EA580C]"
                                                    : "font-medium text-gray-700 hover:bg-gray-200/60"
                                            }`}
                                        >
                                            <span className="flex items-center gap-2.5">
                                                <Icon size={15} />
                                                {folder.label}
                                            </span>

                                            {folder.count > 0 && (
                                                <span
                                                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                                                        folder.highlightUnread
                                                            ? "bg-[#EA580C] text-white"
                                                            : active
                                                            ? "text-[#EA580C]"
                                                            : "text-gray-500"
                                                    }`}
                                                >
                                                    {folder.count}
                                                </span>
                                            )}
                                        </button>
                                    );
                                })}
                            </nav>
                        </div>
                    </div>

                    <div className="rounded-lg border border-gray-200/80 bg-white p-2.5 text-[11px] leading-relaxed text-gray-500">
                        <div className="flex items-center gap-1.5 font-semibold text-gray-800">
                            <ShieldCheck size={13} className="text-[#EA580C]" />
                            TANDAVV Network Only
                        </div>
                        <p className="mt-1">
                            Internal platform mail between Super Admin, Sub-Admins & Merchants.
                            External recipients blocked.
                        </p>
                    </div>
                </aside>

                {/* Pane 2: Middle Outlook Message List */}
                <section
                    className={`flex w-full flex-col border-r border-gray-200 bg-white md:w-[340px] md:shrink-0 lg:w-[380px] xl:w-[430px] ${
                        mobileShowReading ? "hidden md:flex" : "flex"
                    }`}
                >
                    {/* List Subheader with All / Unread Toggle */}
                    <div className="flex items-center justify-between border-b border-gray-200 px-3.5 py-2.5">
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() =>
                                    handleFolderChange(
                                        activeFolder === "unread" ? "inbox" : activeFolder
                                    )
                                }
                                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                                    activeFolder !== "unread"
                                        ? "bg-orange-50 text-[#EA580C]"
                                        : "text-gray-500 hover:bg-gray-100"
                                }`}
                            >
                                {activeFolder === "sent"
                                    ? "Sent"
                                    : activeFolder === "domains"
                                    ? "Domain Alerts"
                                    : "All"}
                            </button>

                            {box === "inbox" && activeFolder !== "domains" && (
                                <button
                                    type="button"
                                    onClick={() => handleFolderChange("unread")}
                                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                                        activeFolder === "unread"
                                            ? "bg-orange-50 text-[#EA580C]"
                                            : "text-gray-500 hover:bg-gray-100"
                                    }`}
                                >
                                    Unread
                                    {statistics.unread > 0 && (
                                        <span className="rounded-full bg-[#EA580C] px-1.5 text-[10px] text-white">
                                            {statistics.unread}
                                        </span>
                                    )}
                                </button>
                            )}
                        </div>

                        <div className="flex items-center gap-1 text-xs text-gray-500">
                            <span className="text-[11px] text-gray-400">
                                {pagination.total} item{pagination.total === 1 ? "" : "s"}
                            </span>

                            {pagination.totalPages > 1 && (
                                <div className="ml-1 flex items-center gap-0.5">
                                    <button
                                        type="button"
                                        disabled={page <= 1}
                                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                                        className="rounded p-1 hover:bg-gray-100 disabled:opacity-35"
                                        title="Previous page"
                                    >
                                        <ChevronLeft size={14} />
                                    </button>
                                    <span className="text-[11px] font-medium">
                                        {pagination.page}/{pagination.totalPages}
                                    </span>
                                    <button
                                        type="button"
                                        disabled={page >= pagination.totalPages}
                                        onClick={() => setPage((p) => p + 1)}
                                        className="rounded p-1 hover:bg-gray-100 disabled:opacity-35"
                                        title="Next page"
                                    >
                                        <ChevronRight size={14} />
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Chronologically Grouped Message List */}
                    <div className="flex-1 overflow-y-auto">
                        {loading ? (
                            <div className="flex items-center justify-center gap-2 py-20 text-xs text-gray-500">
                                <Loader2 size={16} className="animate-spin text-[#EA580C]" />
                                Syncing your TANDAVV inbox...
                            </div>
                        ) : notifications.length === 0 ? (
                            <div className="px-6 py-20 text-center">
                                <MailOpen size={32} className="mx-auto text-gray-300" />
                                <p className="mt-3 text-sm font-semibold text-gray-700">
                                    Nothing in this folder
                                </p>
                                <p className="mt-1 text-xs text-gray-400">
                                    {activeFolder === "sent"
                                        ? "Messages you send to registered TANDAVV users appear here."
                                        : "Try another folder or clear your search filter."}
                                </p>
                            </div>
                        ) : (
                            groupedMessages.map((group) => (
                                <div key={group.label}>
                                    <div className="sticky top-0 z-10 border-y border-gray-100 bg-[#F8FAFC] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                                        {group.label}
                                    </div>

                                    <div className="divide-y divide-gray-100">
                                        {group.items.map((item) => {
                                            const isUnread = box === "inbox" && !item.readAt;
                                            const isSelected = selectedItem?._id === item._id;
                                            const peer =
                                                box === "sent" ? item.userId : item.senderId;
                                            const peerName =
                                                peer?.name ||
                                                peer?.username ||
                                                peer?.email ||
                                                "TANDAVV Platform";
                                            const avatarTone = getAvatarTone(
                                                peer?.email || peerName
                                            );
                                            const meta = TYPE_META[item.type] || {
                                                label: item.type || "Alert",
                                                badgeCls:
                                                    "bg-gray-100 text-gray-700 border-gray-200",
                                            };

                                            return (
                                                <div
                                                    key={item._id}
                                                    onClick={() => handleSelectMessage(item)}
                                                    role="button"
                                                    tabIndex={0}
                                                    onKeyDown={(e) => {
                                                        if (e.key === "Enter" || e.key === " ") {
                                                            e.preventDefault();
                                                            handleSelectMessage(item);
                                                        }
                                                    }}
                                                    className={`group relative flex cursor-pointer items-start gap-3 border-l-[3px] px-3.5 py-3 transition ${
                                                        isSelected
                                                            ? "border-l-[#EA580C] bg-[#FFF7ED]"
                                                            : isUnread
                                                            ? "border-l-[#EA580C] bg-white hover:bg-gray-50"
                                                            : "border-l-transparent bg-white hover:bg-gray-50"
                                                    }`}
                                                >
                                                    <div
                                                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${avatarTone}`}
                                                    >
                                                        {getInitials(peer, "TD")}
                                                    </div>

                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex items-center justify-between gap-2">
                                                            <div className="flex min-w-0 items-center gap-1.5">
                                                                {isUnread && (
                                                                    <span className="h-2 w-2 shrink-0 rounded-full bg-[#EA580C]" />
                                                                )}
                                                                <span
                                                                    className={`truncate text-xs ${
                                                                        isUnread
                                                                            ? "font-bold text-gray-950"
                                                                            : "font-semibold text-gray-700"
                                                                    }`}
                                                                >
                                                                    {box === "sent"
                                                                        ? `To: ${peerName}`
                                                                        : peerName}
                                                                </span>
                                                            </div>

                                                            <div className="flex shrink-0 items-center gap-1">
                                                                {isUnread && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            markSingleAsRead(item);
                                                                        }}
                                                                        className="hidden rounded p-0.5 text-gray-400 hover:bg-orange-100 hover:text-[#EA580C] group-hover:inline-flex"
                                                                        title="Mark as read"
                                                                    >
                                                                        <Check size={13} />
                                                                    </button>
                                                                )}

                                                                <span
                                                                    className={`text-[11px] ${
                                                                        isUnread
                                                                            ? "font-bold text-[#EA580C]"
                                                                            : "text-gray-400"
                                                                    }`}
                                                                >
                                                                    {formatListTime(item.createdAt)}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        <p
                                                            className={`mt-0.5 truncate text-xs ${
                                                                isUnread
                                                                    ? "font-bold text-gray-900"
                                                                    : "font-medium text-gray-800"
                                                            }`}
                                                        >
                                                            {item.title}
                                                        </p>

                                                        <p className="mt-0.5 line-clamp-1 text-[11px] text-gray-500">
                                                            {item.message}
                                                        </p>

                                                        <div className="mt-1.5 flex items-center gap-1.5">
                                                            <span
                                                                className={`inline-flex rounded border px-1.5 py-0.2 text-[10px] font-semibold ${meta.badgeCls}`}
                                                            >
                                                                {meta.label}
                                                            </span>

                                                            {item.metadata?.domain && (
                                                                <span className="inline-flex items-center gap-1 truncate rounded bg-gray-100 px-1.5 py-0.2 text-[10px] text-gray-600">
                                                                    <Globe size={10} />
                                                                    {item.metadata.domain}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </section>

                {/* Pane 3: Right Outlook Reading Pane */}
                <main
                    className={`min-w-0 flex-1 flex-col bg-[#FAF9F8] ${
                        mobileShowReading ? "flex" : "hidden md:flex"
                    }`}
                >
                    {!selectedItem ? (
                        <div className="flex flex-1 flex-col items-center justify-center px-6 py-20 text-center">
                            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-gray-200 bg-white text-gray-300 shadow-2xs">
                                <Mail size={30} />
                            </div>
                            <h3 className="mt-4 text-sm font-bold text-gray-800">
                                Select an item to read
                            </h3>
                            <p className="mt-1 max-w-xs text-xs text-gray-400">
                                Click any notification or TANDAVV system mail on the left to read
                                the message and reply directly.
                            </p>
                        </div>
                    ) : (
                        <div className="flex flex-1 flex-col overflow-y-auto">
                            {/* Reading Header Toolbar */}
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 bg-white px-5 py-3">
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setMobileShowReading(false)}
                                        className="inline-flex items-center gap-1 rounded-md border border-gray-200 px-2.5 py-1 text-xs font-semibold text-gray-700 md:hidden"
                                    >
                                        <ArrowLeft size={14} />
                                        Back
                                    </button>

                                    <span
                                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                            (TYPE_META[selectedItem.type] || {}).badgeCls ||
                                            "bg-gray-100 text-gray-700 border-gray-200"
                                        }`}
                                    >
                                        {(TYPE_META[selectedItem.type] || {}).label ||
                                            selectedItem.type}
                                    </span>
                                </div>

                                <div className="flex items-center gap-2">
                                    {box === "inbox" && !selectedItem.readAt && (
                                        <button
                                            type="button"
                                            onClick={() => markSingleAsRead(selectedItem)}
                                            className="inline-flex items-center gap-1.5 rounded-md border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-[#EA580C] hover:bg-orange-100"
                                        >
                                            <Check size={13} />
                                            Mark read
                                        </button>
                                    )}

                                    {selectedCanReply && (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setInlineReplyOpen(true);
                                                    setInlineReplyError("");
                                                }}
                                                className="inline-flex items-center gap-1.5 rounded-md bg-[#EA580C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-700"
                                            >
                                                <Reply size={13} />
                                                Reply
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => openComposeModal(selectedItem)}
                                                className="hidden items-center gap-1.5 rounded-md border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 sm:inline-flex"
                                            >
                                                Pop-out Reply
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* Email Subject + Message Card */}
                            <div className="space-y-4 p-4 sm:p-6">
                                <h2 className="text-lg font-bold tracking-tight text-gray-900 sm:text-xl">
                                    {selectedItem.title}
                                </h2>

                                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-2xs sm:p-6">
                                    {/* Sender / Recipient Header Block */}
                                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-4">
                                        <div className="flex items-start gap-3">
                                            <div
                                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${getAvatarTone(
                                                    selectedItem.senderId?.email ||
                                                        selectedItem.senderId?.name
                                                )}`}
                                            >
                                                {getInitials(
                                                    selectedItem.senderId || selectedItem.userId,
                                                    "TD"
                                                )}
                                            </div>

                                            <div className="space-y-0.5 text-xs">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="text-sm font-bold text-gray-900">
                                                        {selectedItem.senderId
                                                            ? selectedItem.senderId.name ||
                                                              selectedItem.senderId.username ||
                                                              selectedItem.senderId.email
                                                            : "TANDAVV Platform System"}
                                                    </span>

                                                    {selectedItem.senderId && (
                                                        <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold text-gray-600">
                                                            {formatRoleBadge(
                                                                selectedItem.senderId
                                                            )}
                                                        </span>
                                                    )}
                                                </div>

                                                {selectedItem.senderId?.email && (
                                                    <p className="text-gray-500">
                                                        &lt;{selectedItem.senderId.email}&gt;
                                                    </p>
                                                )}

                                                {selectedItem.userId && (
                                                    <p className="text-gray-500">
                                                        To:{" "}
                                                        <span className="font-medium text-gray-700">
                                                            {selectedItem.userId.name ||
                                                                selectedItem.userId.username ||
                                                                selectedItem.userId.email}
                                                        </span>{" "}
                                                        ({selectedItem.userId.email})
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        <span className="text-xs font-medium text-gray-400">
                                            {formatFullTimestamp(selectedItem.createdAt)}
                                        </span>
                                    </div>

                                    {/* Domain / Store Context Chips */}
                                    {(selectedItem.metadata?.domain ||
                                        selectedItem.storeId?.storeName) && (
                                        <div className="mt-3.5 flex flex-wrap items-center gap-2">
                                            {selectedItem.metadata?.domain &&
                                                (portalsEnabled ? (
                                                    <a
                                                        href={domainExternalUrl}
                                                        className="inline-flex items-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50/70 px-3 py-1.5 text-xs font-semibold text-[#EA580C] hover:bg-orange-100"
                                                    >
                                                        <Globe size={13} />
                                                        Domain: {selectedItem.metadata.domain}
                                                    </a>
                                                ) : (
                                                    <Link
                                                        to={domainTargetPath}
                                                        className="inline-flex items-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50/70 px-3 py-1.5 text-xs font-semibold text-[#EA580C] hover:bg-orange-100"
                                                    >
                                                        <Globe size={13} />
                                                        Domain: {selectedItem.metadata.domain}
                                                    </Link>
                                                ))}

                                            {selectedItem.storeId?.storeName && (
                                                <span className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-700">
                                                    <Paperclip size={13} />
                                                    Store: {selectedItem.storeId.storeName}
                                                </span>
                                            )}
                                        </div>
                                    )}

                                    {/* Message Body */}
                                    <div className="mt-5 min-h-[140px] whitespace-pre-line text-sm leading-7 text-gray-800">
                                        {selectedItem.message}
                                    </div>
                                </div>

                                {/* Outlook Quick-Reply Teaser or Expanded Inline Reply Editor */}
                                {selectedCanReply && !inlineReplyOpen && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setInlineReplyOpen(true);
                                            setInlineReplyError("");
                                        }}
                                        className="flex w-full items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 text-left text-xs text-gray-500 shadow-2xs transition hover:border-orange-300 hover:bg-orange-50/30"
                                    >
                                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-100 text-[11px] font-bold text-[#EA580C]">
                                            {getInitials(currentUser, "ME")}
                                        </div>
                                        <Reply size={14} className="text-[#EA580C]" />
                                        <span>
                                            Click here to reply to{" "}
                                            <strong className="text-gray-700">
                                                {selectedItem.senderId.name ||
                                                    selectedItem.senderId.email}
                                            </strong>{" "}
                                            via TANDAVV Mail...
                                        </span>
                                    </button>
                                )}

                                {inlineReplyOpen && selectedCanReply && (
                                    <form
                                        onSubmit={handleSendInlineReply}
                                        className="rounded-xl border border-orange-200 bg-white p-4 shadow-sm"
                                    >
                                        <div className="flex items-center justify-between border-b border-gray-100 pb-2.5 text-xs">
                                            <div className="flex items-center gap-2">
                                                <Reply size={14} className="text-[#EA580C]" />
                                                <span className="font-semibold text-gray-800">
                                                    To:{" "}
                                                    <span className="text-[#EA580C]">
                                                        {selectedItem.senderId.name ||
                                                            selectedItem.senderId.email}
                                                    </span>{" "}
                                                    ({selectedItem.senderId.email})
                                                </span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => setInlineReplyOpen(false)}
                                                className="rounded p-1 text-gray-400 hover:bg-gray-100"
                                            >
                                                <X size={14} />
                                            </button>
                                        </div>

                                        <textarea
                                            rows={4}
                                            required
                                            maxLength={3000}
                                            value={inlineReplyMessage}
                                            onChange={(e) =>
                                                setInlineReplyMessage(e.target.value)
                                            }
                                            placeholder="Write your reply on TANDAVV..."
                                            className="mt-3 w-full rounded-lg border border-gray-200 p-3 text-sm outline-none focus:border-[#EA580C]"
                                        />

                                        {inlineReplyError && (
                                            <p className="mt-2 text-xs font-medium text-red-600">
                                                {inlineReplyError}
                                            </p>
                                        )}

                                        <div className="mt-3 flex items-center justify-between gap-2">
                                            <span className="inline-flex items-center gap-1 text-[11px] text-gray-400">
                                                <Sparkles size={12} />
                                                Internal TANDAVV Mail
                                            </span>

                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setInlineReplyOpen(false)}
                                                    className="rounded-md border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                                                >
                                                    Discard
                                                </button>
                                                <button
                                                    type="submit"
                                                    disabled={sendingInlineReply}
                                                    className="inline-flex items-center gap-1.5 rounded-md bg-[#EA580C] px-4 py-1.5 text-xs font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
                                                >
                                                    {sendingInlineReply ? (
                                                        <Loader2 size={13} className="animate-spin" />
                                                    ) : (
                                                        <Send size={13} />
                                                    )}
                                                    Send
                                                </button>
                                            </div>
                                        </div>
                                    </form>
                                )}
                            </div>
                        </div>
                    )}
                </main>
            </div>

            {/* Outlook-Style Compose Modal */}
            {showCompose && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
                    <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-gray-200 bg-white shadow-2xl">
                        <div className="flex items-center justify-between border-b border-gray-200 bg-[#F3F2F1] px-5 py-3.5">
                            <div className="flex items-center gap-2.5">
                                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EA580C] text-white">
                                    <Mail size={16} />
                                </div>
                                <div>
                                    <h2 className="text-sm font-bold text-gray-900">
                                        {composeForm.replyToNotificationId
                                            ? "Reply — TANDAVV System Mail"
                                            : "New Message — TANDAVV System Mail"}
                                    </h2>
                                    <p className="text-[11px] text-gray-500">
                                        Internal platform mail only • External email addresses disabled
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => setShowCompose(false)}
                                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-200/70"
                            >
                                <X size={17} />
                            </button>
                        </div>

                        <form onSubmit={handleSendMail} className="space-y-4 p-5">
                            <div>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <label className="text-xs font-bold uppercase tracking-wider text-gray-500">
                                        To (Registered TANDAVV Account)
                                    </label>
                                    {selectedRecipient && (
                                        <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-[#EA580C]">
                                            {selectedRecipient.name ||
                                                selectedRecipient.username ||
                                                selectedRecipient.email}{" "}
                                            ({formatRoleBadge(selectedRecipient)})
                                        </span>
                                    )}
                                </div>

                                <div className="mt-2 flex flex-wrap gap-1.5">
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
                                            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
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
                                    placeholder="Search internal directory by name, @username, or email..."
                                    className="mt-2 w-full rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none focus:border-[#EA580C]"
                                />

                                <div className="mt-2 max-h-36 overflow-y-auto rounded-lg border border-gray-200 divide-y divide-gray-100">
                                    {loadingRecipients ? (
                                        <div className="flex items-center justify-center gap-2 py-4 text-xs text-gray-500">
                                            <Loader2 size={14} className="animate-spin" />
                                            Loading TANDAVV directory...
                                        </div>
                                    ) : recipients.length === 0 ? (
                                        <div className="px-3 py-4 text-center text-xs text-gray-500">
                                            No registered TANDAVV accounts matched.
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
                                                            : "text-gray-700 hover:bg-gray-50"
                                                    }`}
                                                >
                                                    <span className="truncate font-semibold">
                                                        {u.name || u.username}{" "}
                                                        <span className="font-normal text-gray-500">
                                                            ({u.email})
                                                        </span>
                                                    </span>
                                                    <span className="ml-2 shrink-0 rounded bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600">
                                                        {formatRoleBadge(u)}
                                                    </span>
                                                </button>
                                            );
                                        })
                                    )}
                                </div>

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
                                    className="mt-2 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs outline-none focus:border-[#EA580C] focus:bg-white"
                                />
                            </div>

                            {mode === "admin" &&
                                canManageAdminNotices &&
                                !composeForm.replyToNotificationId && (
                                    <div>
                                        <label className="text-xs font-bold uppercase tracking-wider text-gray-500">
                                            Message Type
                                        </label>
                                        <select
                                            value={composeForm.type}
                                            onChange={(e) =>
                                                setComposeForm((prev) => ({
                                                    ...prev,
                                                    type: e.target.value,
                                                }))
                                            }
                                            className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#EA580C]"
                                        >
                                            <option value="internal_mail">
                                                TANDAVV Internal Mail
                                            </option>
                                            <option value="custom_admin_notification">
                                                Official Admin Notice
                                            </option>
                                            <option value="domain_update">Domain Update</option>
                                            <option value="system_alert">System Alert</option>
                                        </select>
                                    </div>
                                )}

                            <div>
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
                                    placeholder="Add a subject"
                                    className="w-full border-b border-gray-200 px-1 py-2 text-sm font-semibold text-gray-900 outline-none focus:border-[#EA580C]"
                                />
                            </div>

                            <div>
                                <textarea
                                    required
                                    rows={6}
                                    maxLength={3000}
                                    value={composeForm.message}
                                    onChange={(e) =>
                                        setComposeForm((prev) => ({
                                            ...prev,
                                            message: e.target.value,
                                        }))
                                    }
                                    placeholder="Write your TANDAVV message..."
                                    className="w-full rounded-lg border border-gray-200 p-3 text-sm outline-none focus:border-[#EA580C]"
                                />
                            </div>

                            {composeError && (
                                <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                                    <AlertCircle size={14} className="shrink-0" />
                                    <span>{composeError}</span>
                                </div>
                            )}

                            <div className="flex items-center justify-between border-t border-gray-100 pt-3">
                                <span className="inline-flex items-center gap-1.5 text-[11px] text-gray-400">
                                    <Bell size={13} />
                                    Delivered instantly to recipient&apos;s TANDAVV inbox
                                </span>

                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setShowCompose(false)}
                                        className="rounded-md border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                                    >
                                        Discard
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={sending}
                                        className="inline-flex items-center gap-2 rounded-md bg-[#EA580C] px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-orange-700 disabled:opacity-60"
                                    >
                                        {sending ? (
                                            <Loader2 size={14} className="animate-spin" />
                                        ) : (
                                            <Send size={14} />
                                        )}
                                        Send
                                    </button>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
