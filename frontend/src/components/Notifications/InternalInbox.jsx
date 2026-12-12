// src/components/Notifications/InternalInbox.jsx

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    AlertCircle,
    ArrowLeft,
    Check,
    CheckCheck,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Globe,
    Inbox,
    Loader2,
    Mail,
    MailOpen,
    PenSquare,
    RefreshCw,
    Reply,
    Search,
    Send,
    ShieldCheck,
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
    hideHeader = false,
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
                `Reply sent via TANDAVV Mail to ${selectedItem.senderId.name ||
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
            className={`flex w-full flex-col overflow-hidden bg-[#F8F9FB] text-gray-900 ${fullViewport
                ? "min-h-[calc(100vh-4rem)] flex-1"
                : "min-h-[700px] rounded-2xl border border-gray-200 shadow-sm"
                }`}
        >
            {/* INBOX TOOLBAR */}
            {!hideHeader && (
                <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-white px-4 py-4 sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-[#EA580C]">
                            <Mail size={19} />
                        </div>

                        <div className="min-w-0">
                            <h1 className="text-base font-bold tracking-tight text-gray-950">
                                TANDAVV Mail
                            </h1>
                            <p className="text-[11px] text-gray-500">
                                Internal communication workspace
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {!hideRibbonDashboardLink &&
                            (portalsEnabled ? (
                                <a
                                    href={dashboardExternalUrl}
                                    className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 transition hover:bg-gray-50"
                                >
                                    <ArrowLeft size={14} />
                                    Dashboard
                                </a>
                            ) : (
                                <Link
                                    to={dashboardHomePath}
                                    className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 transition hover:bg-gray-50"
                                >
                                    <ArrowLeft size={14} />
                                    Dashboard
                                </Link>
                            ))}

                        <button
                            type="button"
                            onClick={triggerReload}
                            disabled={loading}
                            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-60"
                        >
                            <RefreshCw
                                size={14}
                                className={loading ? "animate-spin text-[#EA580C]" : ""}
                            />
                            Refresh
                        </button>

                        <button
                            type="button"
                            onClick={() => openComposeModal(null)}
                            className="inline-flex items-center gap-2 rounded-lg bg-[#EA580C] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-orange-700"
                        >
                            <PenSquare size={15} />
                            Compose
                        </button>
                    </div>
                </header>
            )}

            {/* COMPACT TOOLBAR WHEN PORTAL HEADER IS VISIBLE */}
            {hideHeader && (
                <div className="flex flex-wrap items-center justify-end gap-2 border-b border-gray-200 bg-white px-3 py-3 sm:px-5">
                    <span className="mr-auto hidden items-center gap-2 text-[11px] font-medium text-gray-500 sm:inline-flex">
                        <ShieldCheck size={14} className="text-[#EA580C]" />
                        Internal workspace
                    </span>

                    <button
                        type="button"
                        onClick={triggerReload}
                        disabled={loading}
                        className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-60"
                    >
                        <RefreshCw
                            size={14}
                            className={loading ? "animate-spin text-[#EA580C]" : ""}
                        />
                        Refresh
                    </button>

                    <button
                        type="button"
                        onClick={() => openComposeModal(null)}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#EA580C] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-orange-700"
                    >
                        <PenSquare size={14} />
                        Compose
                    </button>
                </div>
            )}

            {/* STATUS MESSAGES */}
            {actionMessage && (
                <div className="flex items-center justify-between gap-3 border-b border-emerald-200 bg-emerald-50 px-5 py-3 text-xs font-medium text-emerald-800">
                    <span className="flex items-center gap-2">
                        <CheckCircle2 size={15} />
                        {actionMessage}
                    </span>
                    <button
                        type="button"
                        onClick={() => setActionMessage("")}
                        className="rounded-md p-1 hover:bg-emerald-100"
                    >
                        <X size={14} />
                    </button>
                </div>
            )}

            {error && (
                <div className="flex items-center gap-2 border-b border-red-200 bg-red-50 px-5 py-3 text-xs font-medium text-red-700">
                    <AlertCircle size={15} />
                    {error}
                </div>
            )}

            {/* MAIN WORKSPACE */}
            <div
                className={`flex flex-1 flex-col overflow-hidden lg:flex-row ${fullViewport
                    ? "min-h-[calc(100vh-120px)] lg:h-[calc(100vh-120px)]"
                    : "min-h-[640px] lg:h-[calc(100vh-175px)]"
                    }`}
            >
                {/* LEFT SIDEBAR */}
                <aside
                    className={`w-full shrink-0 flex-col border-b border-gray-200 bg-white p-3 sm:p-4 lg:flex lg:w-[220px] lg:border-b-0 lg:border-r xl:w-[240px] ${
                        mobileShowReading ? "hidden" : "flex"
                    }`}
                >
                    {/* USER PROFILE */}
                    <div className="mb-4 hidden rounded-2xl border border-gray-100 bg-gray-50 p-3 lg:mb-7 lg:block">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EA580C] text-sm font-bold text-white">
                                {getInitials(currentUser, "TD")}
                            </div>
                            <div className="min-w-0">
                                <p className="truncate text-sm font-bold text-gray-900">
                                    {selfName}
                                </p>
                                <p className="truncate text-[11px] text-gray-500">
                                    {selfEmail || formatRoleBadge(currentUser)}
                                </p>
                            </div>
                        </div>

                        <div className="mt-3 flex items-center gap-2 border-t border-gray-200 pt-3">
                            <span className="h-2 w-2 rounded-full bg-emerald-500" />
                            <span className="text-[11px] font-medium text-gray-500">
                                Connected · {formatRoleBadge(currentUser)}
                            </span>
                        </div>
                    </div>

                    {/* FOLDER NAVIGATION */}
                    <div className="mb-3 flex items-center justify-between px-2">
                        <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400">
                            Mailbox
                        </p>
                        <span className="text-[10px] font-medium text-gray-400">
                            {statistics.inboxTotal} messages
                        </span>
                    </div>

                    <nav className="mb-0 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:mb-4 lg:grid-cols-1 lg:gap-1">
                        {folderItems.map((folder) => {
                            const Icon = folder.icon;
                            const active = activeFolder === folder.id;

                            return (
                                <button
                                    key={folder.id}
                                    type="button"
                                    onClick={() => handleFolderChange(folder.id)}
                                    className={`flex min-w-0 items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition ${
                                        active
                                            ? "bg-orange-50 text-[#EA580C] ring-1 ring-orange-100"
                                            : "text-gray-600 hover:bg-gray-50 hover:text-gray-950"
                                    }`}
                                >
                                    <span className="flex min-w-0 items-center gap-2.5">
                                        <Icon size={16} className="shrink-0" />
                                        <span className="truncate text-xs font-semibold">
                                            {folder.label}
                                        </span>
                                    </span>

                                    {folder.count > 0 && (
                                        <span
                                            className={`shrink-0 rounded-full px-2 py-1 text-center text-[10px] font-bold ${
                                                folder.highlightUnread
                                                    ? "bg-[#EA580C] text-white"
                                                    : "bg-gray-100 text-gray-500"
                                            }`}
                                        >
                                            {folder.count}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </nav>

                    {/* MAILBOX SECURITY INFO */}
                    <div className="mt-auto hidden rounded-2xl border border-orange-100 bg-orange-50/70 p-3.5 lg:block">
                        <div className="flex items-center gap-2 text-xs font-bold text-gray-800">
                            <ShieldCheck size={15} className="text-[#EA580C]" />
                            Private workspace
                        </div>
                        <p className="mt-2 text-[11px] leading-relaxed text-gray-500">
                            TANDAVV internal communication between Super Admin,
                            Sub-Admins and Merchants. External recipients are not
                            supported.
                        </p>
                    </div>
                </aside>

                <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">

                {/* MIDDLE MESSAGE LIST */}
                <section
                    className={`flex w-full shrink-0 flex-col border-r border-gray-200 bg-white md:w-[340px] lg:w-[370px] xl:w-[410px] ${mobileShowReading ? "hidden md:flex" : "flex"
                        }`}
                >
                    {/* LIST HEADER */}
                    <div className="border-b border-gray-100 p-4">
                        <div className="mb-4 flex items-center justify-between">
                            <div>
                                <h2 className="text-sm font-bold text-gray-900">
                                    {activeFolder === "sent"
                                        ? "Sent messages"
                                        : activeFolder === "unread"
                                            ? "Unread messages"
                                            : activeFolder === "domains"
                                                ? "Domain alerts"
                                                : "Inbox"}
                                </h2>
                                <p className="mt-1 text-[11px] text-gray-400">
                                    {pagination.total} messages found
                                </p>
                            </div>

                            {statistics.unread > 0 && box === "inbox" && (
                                <button
                                    type="button"
                                    onClick={handleMarkAllRead}
                                    disabled={markingAll}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-orange-100 bg-orange-50 px-2.5 py-2 text-[10px] font-bold text-[#EA580C] transition hover:bg-orange-100 disabled:opacity-50"
                                >
                                    {markingAll ? (
                                        <Loader2 size={12} className="animate-spin" />
                                    ) : (
                                        <CheckCheck size={13} />
                                    )}
                                    Read all
                                </button>
                            )}
                        </div>

                        {/* SEARCH */}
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
                                }}
                                placeholder="Search messages..."
                                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-9 pr-9 text-xs outline-none transition placeholder:text-gray-400 focus:border-orange-300 focus:bg-white focus:ring-2 focus:ring-orange-100"
                            />
                            {search && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearch("");
                                        setPage(1);
                                    }}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                                    aria-label="Clear search"
                                >
                                    <X size={14} />
                                </button>
                            )}
                        </div>

                        {/* CATEGORY FILTER */}
                        {activeFolder !== "domains" && (
                            <div className="mt-3">
                                <select
                                    value={typeFilter}
                                    onChange={(e) => {
                                        setTypeFilter(e.target.value);
                                        setPage(1);
                                    }}
                                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-600 outline-none focus:border-orange-300"
                                >
                                    <option value="all">All categories</option>
                                    <option value="internal_mail">TANDAVV Mail</option>
                                    {mode === "admin" && (
                                        <>
                                            <option value="subdomain_requested">
                                                Subdomain Requests
                                            </option>
                                            <option value="domain_requested">
                                                Custom Domains
                                            </option>
                                        </>
                                    )}
                                    <option value="custom_admin_notification">
                                        Admin Notice
                                    </option>
                                    <option value="domain_update">Domain Update</option>
                                    <option value="system_alert">System Alert</option>
                                    <option value="store_suspended">Store Suspended</option>
                                    <option value="store_reactivated">Store Reactivated</option>
                                </select>
                            </div>
                        )}
                    </div>

                    {/* MESSAGE LIST */}
                    <div className="flex-1 overflow-y-auto">
                        {loading ? (
                            <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
                                <Loader2
                                    size={23}
                                    className="animate-spin text-[#EA580C]"
                                />
                                <p className="text-xs font-medium text-gray-400">
                                    Loading your inbox...
                                </p>
                            </div>
                        ) : notifications.length === 0 ? (
                            <div className="px-6 py-24 text-center">
                                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
                                    <Inbox size={25} />
                                </div>
                                <h3 className="mt-4 text-sm font-bold text-gray-800">
                                    No messages found
                                </h3>
                                <p className="mx-auto mt-1 max-w-[230px] text-xs leading-relaxed text-gray-400">
                                    {activeFolder === "sent"
                                        ? "Messages you send to registered TANDAVV users will appear here."
                                        : "Try another folder or change your search and filters."}
                                </p>
                            </div>
                        ) : (
                            groupedMessages.map((group) => (
                                <div key={group.label}>
                                    <div className="sticky top-0 z-10 border-b border-gray-100 bg-gray-50/95 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.13em] text-gray-400 backdrop-blur">
                                        {group.label}
                                    </div>

                                    {group.items.map((item) => {
                                        const isUnread =
                                            box === "inbox" && !item.readAt;
                                        const isSelected =
                                            selectedItem?._id === item._id;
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
                                                    if (
                                                        e.key === "Enter" ||
                                                        e.key === " "
                                                    ) {
                                                        e.preventDefault();
                                                        handleSelectMessage(item);
                                                    }
                                                }}
                                                className={`group cursor-pointer border-b border-gray-100 border-l-[3px] p-4 transition ${isSelected
                                                    ? "border-l-[#EA580C] bg-orange-50/70"
                                                    : isUnread
                                                        ? "border-l-orange-400 bg-white hover:bg-orange-50/30"
                                                        : "border-l-transparent bg-white hover:bg-gray-50"
                                                    }`}
                                            >
                                                <div className="flex items-start gap-3">
                                                    <div
                                                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${avatarTone}`}
                                                    >
                                                        {getInitials(peer, "TD")}
                                                    </div>

                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex items-center justify-between gap-2">
                                                            <div className="flex min-w-0 items-center gap-1.5">
                                                                {isUnread && (
                                                                    <span className="h-2 w-2 shrink-0 rounded-full bg-[#EA580C]" />
                                                                )}
                                                                <p
                                                                    className={`truncate text-xs ${isUnread
                                                                        ? "font-bold text-gray-950"
                                                                        : "font-semibold text-gray-700"
                                                                        }`}
                                                                >
                                                                    {box === "sent"
                                                                        ? `To: ${peerName}`
                                                                        : peerName}
                                                                </p>
                                                            </div>

                                                            <span
                                                                className={`shrink-0 text-[10px] ${isUnread
                                                                    ? "font-bold text-[#EA580C]"
                                                                    : "text-gray-400"
                                                                    }`}
                                                            >
                                                                {formatListTime(item.createdAt)}
                                                            </span>
                                                        </div>

                                                        <p
                                                            className={`mt-1 truncate text-xs ${isUnread
                                                                ? "font-bold text-gray-900"
                                                                : "font-semibold text-gray-700"
                                                                }`}
                                                        >
                                                            {item.title}
                                                        </p>

                                                        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-gray-500">
                                                            {item.message}
                                                        </p>

                                                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                                            <span
                                                                className={`inline-flex rounded-md border px-2 py-1 text-[9px] font-bold ${meta.badgeCls}`}
                                                            >
                                                                {meta.label}
                                                            </span>

                                                            {item.metadata?.domain && (
                                                                <span className="inline-flex max-w-full items-center gap-1 truncate rounded-md bg-gray-100 px-2 py-1 text-[9px] font-medium text-gray-500">
                                                                    <Globe size={10} />
                                                                    {item.metadata.domain}
                                                                </span>
                                                            )}

                                                            {isUnread && (
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        markSingleAsRead(item);
                                                                    }}
                                                                    className="ml-auto rounded-lg p-1.5 text-gray-400 opacity-0 transition hover:bg-orange-100 hover:text-[#EA580C] group-hover:opacity-100"
                                                                    title="Mark as read"
                                                                >
                                                                    <Check size={14} />
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ))
                        )}
                    </div>

                    {/* PAGINATION */}
                    <div className="flex items-center justify-between border-t border-gray-100 bg-white px-4 py-3">
                        <span className="text-[10px] font-medium text-gray-400">
                            Page {pagination.page} of {pagination.totalPages}
                        </span>

                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                disabled={page <= 1}
                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                className="rounded-lg border border-gray-200 p-2 text-gray-500 transition hover:bg-gray-50 disabled:opacity-30"
                                title="Previous page"
                            >
                                <ChevronLeft size={14} />
                            </button>
                            <button
                                type="button"
                                disabled={page >= pagination.totalPages}
                                onClick={() => setPage((p) => p + 1)}
                                className="rounded-lg border border-gray-200 p-2 text-gray-500 transition hover:bg-gray-50 disabled:opacity-30"
                                title="Next page"
                            >
                                <ChevronRight size={14} />
                            </button>
                        </div>
                    </div>
                </section>

                {/* RIGHT READING PANEL */}
                <main
                    className={`min-w-0 flex-1 flex-col bg-[#F8F9FB] ${mobileShowReading ? "flex" : "hidden md:flex"
                        }`}
                >
                    {!selectedItem ? (
                        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                            <div className="flex h-20 w-20 items-center justify-center rounded-3xl border border-gray-200 bg-white text-gray-300 shadow-sm">
                                <MailOpen size={34} />
                            </div>
                            <h3 className="mt-5 text-base font-bold text-gray-800">
                                Your reading space
                            </h3>
                            <p className="mt-2 max-w-sm text-xs leading-relaxed text-gray-400">
                                Select a message from your inbox to view its complete
                                content and reply.
                            </p>
                        </div>
                    ) : (
                        <div className="flex flex-1 flex-col overflow-y-auto">
                            {/* READING TOOLBAR */}
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-white px-5 py-4 sm:px-7">
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setMobileShowReading(false)}
                                        className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-2 text-xs font-semibold text-gray-600 md:hidden"
                                    >
                                        <ArrowLeft size={14} />
                                        Back
                                    </button>

                                    <span
                                        className={`inline-flex items-center rounded-lg border px-3 py-1.5 text-[10px] font-bold ${(TYPE_META[selectedItem.type] || {}).badgeCls ||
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
                                            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-600 transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#EA580C]"
                                        >
                                            <Check size={14} />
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
                                                className="inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-4 py-2 text-xs font-bold text-white transition hover:bg-orange-700"
                                            >
                                                <Reply size={14} />
                                                Reply
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => openComposeModal(selectedItem)}
                                                className="hidden items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 transition hover:bg-gray-50 sm:inline-flex"
                                            >
                                                <PenSquare size={14} />
                                                Pop-out
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* MESSAGE CONTENT */}
                            <div className="mx-auto w-full max-w-5xl space-y-5 p-4 sm:p-7">
                                <div>
                                    <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.15em] text-gray-400">
                                        Subject
                                    </p>
                                    <h2 className="text-xl font-bold leading-snug tracking-tight text-gray-950 sm:text-2xl">
                                        {selectedItem.title}
                                    </h2>
                                </div>

                                <article className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                                    {/* SENDER INFORMATION */}
                                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 p-5 sm:p-6">
                                        <div className="flex min-w-0 items-start gap-3">
                                            <div
                                                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-sm font-bold ${getAvatarTone(
                                                    selectedItem.senderId?.email ||
                                                    selectedItem.senderId?.name
                                                )}`}
                                            >
                                                {getInitials(
                                                    selectedItem.senderId || selectedItem.userId,
                                                    "TD"
                                                )}
                                            </div>

                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <p className="text-sm font-bold text-gray-900">
                                                        {selectedItem.senderId
                                                            ? selectedItem.senderId.name ||
                                                            selectedItem.senderId.username ||
                                                            selectedItem.senderId.email
                                                            : "TANDAVV Platform System"}
                                                    </p>

                                                    {selectedItem.senderId && (
                                                        <span className="rounded-md bg-gray-100 px-2 py-1 text-[9px] font-bold text-gray-500">
                                                            {formatRoleBadge(selectedItem.senderId)}
                                                        </span>
                                                    )}
                                                </div>

                                                {selectedItem.senderId?.email && (
                                                    <p className="mt-1 break-all text-xs text-gray-400">
                                                        {selectedItem.senderId.email}
                                                    </p>
                                                )}

                                                {selectedItem.userId && (
                                                    <p className="mt-2 text-[11px] text-gray-500">
                                                        To:{" "}
                                                        <span className="font-semibold text-gray-700">
                                                            {selectedItem.userId.name ||
                                                                selectedItem.userId.username ||
                                                                selectedItem.userId.email}
                                                        </span>{" "}
                                                        ({selectedItem.userId.email})
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        <p className="text-[11px] font-medium text-gray-400">
                                            {formatFullTimestamp(selectedItem.createdAt)}
                                        </p>
                                    </div>

                                    {/* CONTEXT */}
                                    {(selectedItem.metadata?.domain ||
                                        selectedItem.storeId?.storeName) && (
                                            <div className="flex flex-wrap gap-2 border-b border-gray-100 px-5 py-3 sm:px-6">
                                                {selectedItem.metadata?.domain &&
                                                    (portalsEnabled ? (
                                                        <a
                                                            href={domainExternalUrl}
                                                            className="inline-flex items-center gap-2 rounded-lg border border-orange-100 bg-orange-50 px-3 py-2 text-[11px] font-semibold text-[#EA580C] transition hover:bg-orange-100"
                                                        >
                                                            <Globe size={13} />
                                                            Domain: {selectedItem.metadata.domain}
                                                        </a>
                                                    ) : (
                                                        <Link
                                                            to={domainTargetPath}
                                                            className="inline-flex items-center gap-2 rounded-lg border border-orange-100 bg-orange-50 px-3 py-2 text-[11px] font-semibold text-[#EA580C] transition hover:bg-orange-100"
                                                        >
                                                            <Globe size={13} />
                                                            Domain: {selectedItem.metadata.domain}
                                                        </Link>
                                                    ))}

                                                {selectedItem.storeId?.storeName && (
                                                    <span className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-[11px] font-medium text-gray-600">
                                                        <ShieldCheck size={13} />
                                                        Store: {selectedItem.storeId.storeName}
                                                    </span>
                                                )}
                                            </div>
                                        )}

                                    {/* MESSAGE BODY */}
                                    <div className="min-h-[200px] whitespace-pre-line break-words px-5 py-7 text-sm leading-8 text-gray-700 sm:px-7">
                                        {selectedItem.message}
                                    </div>

                                    <div className="flex items-center justify-between border-t border-gray-100 bg-gray-50/70 px-5 py-3 sm:px-7">
                                        <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-gray-400">
                                            <ShieldCheck size={12} />
                                            TANDAVV Internal Mail
                                        </span>
                                        {selectedCanReply && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setInlineReplyOpen(true);
                                                    setInlineReplyError("");
                                                }}
                                                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#EA580C] hover:text-orange-700"
                                            >
                                                <Reply size={13} />
                                                Reply to message
                                            </button>
                                        )}
                                    </div>
                                </article>

                                {/* QUICK REPLY */}
                                {selectedCanReply && !inlineReplyOpen && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setInlineReplyOpen(true);
                                            setInlineReplyError("");
                                        }}
                                        className="flex w-full items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 text-left shadow-sm transition hover:border-orange-200 hover:bg-orange-50/30"
                                    >
                                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-xs font-bold text-[#EA580C]">
                                            {getInitials(currentUser, "ME")}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-xs font-semibold text-gray-700">
                                                Reply to{" "}
                                                {selectedItem.senderId.name ||
                                                    selectedItem.senderId.email}
                                            </p>
                                            <p className="mt-1 text-[11px] text-gray-400">
                                                Click here to write your reply...
                                            </p>
                                        </div>
                                        <Reply size={17} className="text-[#EA580C]" />
                                    </button>
                                )}

                                {/* INLINE REPLY EDITOR */}
                                {inlineReplyOpen && selectedCanReply && (
                                    <form
                                        onSubmit={handleSendInlineReply}
                                        className="overflow-hidden rounded-2xl border border-orange-200 bg-white shadow-sm"
                                    >
                                        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
                                            <div className="flex items-center gap-2">
                                                <Reply size={15} className="text-[#EA580C]" />
                                                <span className="text-xs font-bold text-gray-800">
                                                    Reply to{" "}
                                                    {selectedItem.senderId.name ||
                                                        selectedItem.senderId.email}
                                                </span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => setInlineReplyOpen(false)}
                                                className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100"
                                            >
                                                <X size={15} />
                                            </button>
                                        </div>

                                        <textarea
                                            rows={5}
                                            required
                                            maxLength={3000}
                                            value={inlineReplyMessage}
                                            onChange={(e) =>
                                                setInlineReplyMessage(e.target.value)
                                            }
                                            placeholder="Write your reply..."
                                            className="w-full resize-y border-0 px-5 py-4 text-sm leading-relaxed text-gray-700 outline-none placeholder:text-gray-400 focus:ring-0"
                                        />

                                        {inlineReplyError && (
                                            <p className="px-5 pb-2 text-xs font-medium text-red-600">
                                                {inlineReplyError}
                                            </p>
                                        )}

                                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 bg-gray-50/70 px-4 py-3">
                                            <span className="inline-flex items-center gap-1.5 text-[10px] text-gray-400">
                                                <ShieldCheck size={12} />
                                                Internal TANDAVV Mail
                                            </span>

                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setInlineReplyOpen(false)}
                                                    className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                                                >
                                                    Discard
                                                </button>
                                                <button
                                                    type="submit"
                                                    disabled={sendingInlineReply}
                                                    className="inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-4 py-2 text-xs font-bold text-white transition hover:bg-orange-700 disabled:opacity-60"
                                                >
                                                    {sendingInlineReply ? (
                                                        <Loader2 size={14} className="animate-spin" />
                                                    ) : (
                                                        <Send size={14} />
                                                    )}
                                                    Send reply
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
            </div>

            {/* COMPOSE MESSAGE MODAL */}
            {showCompose && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/50 p-3 backdrop-blur-sm sm:p-6">
                    <div className="flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl">
                        {/* MODAL HEADER */}
                        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 sm:px-6">
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-[#EA580C]">
                                    <PenSquare size={19} />
                                </div>
                                <div>
                                    <h2 className="text-sm font-bold text-gray-950">
                                        {composeForm.replyToNotificationId
                                            ? "Reply to message"
                                            : "Compose new message"}
                                    </h2>
                                    <p className="mt-1 text-[11px] text-gray-400">
                                        Send a message to a registered TANDAVV account
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => setShowCompose(false)}
                                className="rounded-xl p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* COMPOSE FORM */}
                        <form
                            onSubmit={handleSendMail}
                            className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6"
                        >
                            {/* RECIPIENT */}
                            <div>
                                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                    <label className="text-xs font-bold text-gray-800">
                                        Recipient
                                    </label>
                                    {selectedRecipient && (
                                        <span className="rounded-lg bg-orange-50 px-3 py-1.5 text-[10px] font-bold text-[#EA580C]">
                                            Selected:{" "}
                                            {selectedRecipient.name ||
                                                selectedRecipient.username ||
                                                selectedRecipient.email}
                                        </span>
                                    )}
                                </div>

                                {/* ROLE FILTERS */}
                                <div className="mb-3 flex flex-wrap gap-2">
                                    {[
                                        { key: "all", label: "All accounts" },
                                        { key: "superadmin", label: "Super Admin" },
                                        { key: "subadmin", label: "Sub Admins" },
                                        { key: "user", label: "Merchants" },
                                    ].map((tab) => (
                                        <button
                                            key={tab.key}
                                            type="button"
                                            onClick={() =>
                                                setRecipientRoleFilter(tab.key)
                                            }
                                            className={`rounded-lg px-3 py-2 text-[10px] font-bold transition ${recipientRoleFilter === tab.key
                                                ? "bg-[#EA580C] text-white"
                                                : "border border-gray-200 bg-white text-gray-500 hover:bg-gray-50"
                                                }`}
                                        >
                                            {tab.label}
                                        </button>
                                    ))}
                                </div>

                                {/* RECIPIENT SEARCH */}
                                <div className="relative">
                                    <Search
                                        size={14}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                    />
                                    <input
                                        type="text"
                                        value={recipientSearch}
                                        onChange={(e) =>
                                            setRecipientSearch(e.target.value)
                                        }
                                        placeholder="Search by name, username or email..."
                                        className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-9 pr-3 text-xs outline-none transition focus:border-orange-300 focus:bg-white focus:ring-2 focus:ring-orange-100"
                                    />
                                </div>

                                {/* RECIPIENT DIRECTORY */}
                                <div className="mt-2 max-h-40 overflow-y-auto rounded-xl border border-gray-200">
                                    {loadingRecipients ? (
                                        <div className="flex items-center justify-center gap-2 py-6 text-xs text-gray-400">
                                            <Loader2
                                                size={15}
                                                className="animate-spin"
                                            />
                                            Loading accounts...
                                        </div>
                                    ) : recipients.length === 0 ? (
                                        <div className="px-4 py-7 text-center">
                                            <Inbox
                                                size={22}
                                                className="mx-auto text-gray-300"
                                            />
                                            <p className="mt-2 text-xs text-gray-500">
                                                No registered accounts found.
                                            </p>
                                        </div>
                                    ) : (
                                        recipients.map((u) => {
                                            const active =
                                                String(composeForm.recipientId) ===
                                                String(u._id);

                                            return (
                                                <button
                                                    key={u._id}
                                                    type="button"
                                                    onClick={() =>
                                                        handleSelectRecipient(u)
                                                    }
                                                    className={`flex w-full items-center justify-between gap-3 border-b border-gray-100 px-3 py-3 text-left last:border-0 transition ${active
                                                        ? "bg-orange-50"
                                                        : "hover:bg-gray-50"
                                                        }`}
                                                >
                                                    <div className="flex min-w-0 items-center gap-3">
                                                        <div
                                                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[10px] font-bold ${getAvatarTone(
                                                                u.email || u.name
                                                            )}`}
                                                        >
                                                            {getInitials(u, "TD")}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="truncate text-xs font-bold text-gray-800">
                                                                {u.name || u.username}
                                                            </p>
                                                            <p className="truncate text-[10px] text-gray-400">
                                                                {u.email}
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <div className="flex shrink-0 items-center gap-2">
                                                        <span className="rounded-md bg-gray-100 px-2 py-1 text-[9px] font-bold text-gray-500">
                                                            {formatRoleBadge(u)}
                                                        </span>
                                                        {active && (
                                                            <Check
                                                                size={15}
                                                                className="text-[#EA580C]"
                                                            />
                                                        )}
                                                    </div>
                                                </button>
                                            );
                                        })
                                    )}
                                </div>

                                {/* MANUAL REGISTERED IDENTIFIER */}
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
                                    className="mt-3 w-full rounded-xl border border-gray-200 px-3 py-2.5 text-xs outline-none transition focus:border-orange-300"
                                />
                            </div>

                            {/* ADMIN MESSAGE TYPE */}
                            {mode === "admin" &&
                                canManageAdminNotices &&
                                !composeForm.replyToNotificationId && (
                                    <div>
                                        <label className="mb-2 block text-xs font-bold text-gray-800">
                                            Message category
                                        </label>
                                        <select
                                            value={composeForm.type}
                                            onChange={(e) =>
                                                setComposeForm((prev) => ({
                                                    ...prev,
                                                    type: e.target.value,
                                                }))
                                            }
                                            className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-orange-300"
                                        >
                                            <option value="internal_mail">
                                                TANDAVV Internal Mail
                                            </option>
                                            <option value="custom_admin_notification">
                                                Official Admin Notice
                                            </option>
                                            <option value="domain_update">
                                                Domain Update
                                            </option>
                                            <option value="system_alert">
                                                System Alert
                                            </option>
                                        </select>
                                    </div>
                                )}

                            {/* SUBJECT */}
                            <div>
                                <label className="mb-2 block text-xs font-bold text-gray-800">
                                    Subject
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
                                    placeholder="Enter message subject"
                                    className="w-full rounded-xl border border-gray-200 px-3 py-3 text-sm font-semibold text-gray-900 outline-none transition placeholder:font-normal focus:border-orange-300 focus:ring-2 focus:ring-orange-100"
                                />
                            </div>

                            {/* MESSAGE */}
                            <div>
                                <div className="mb-2 flex items-center justify-between">
                                    <label className="text-xs font-bold text-gray-800">
                                        Message
                                    </label>
                                    <span className="text-[10px] text-gray-400">
                                        {composeForm.message.length}/3000
                                    </span>
                                </div>
                                <textarea
                                    required
                                    rows={7}
                                    maxLength={3000}
                                    value={composeForm.message}
                                    onChange={(e) =>
                                        setComposeForm((prev) => ({
                                            ...prev,
                                            message: e.target.value,
                                        }))
                                    }
                                    placeholder="Write your message here..."
                                    className="w-full resize-y rounded-xl border border-gray-200 px-3 py-3 text-sm leading-relaxed text-gray-700 outline-none transition placeholder:text-gray-400 focus:border-orange-300 focus:ring-2 focus:ring-orange-100"
                                />
                            </div>

                            {composeError && (
                                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-3 text-xs font-medium text-red-700">
                                    <AlertCircle
                                        size={15}
                                        className="mt-0.5 shrink-0"
                                    />
                                    {composeError}
                                </div>
                            )}

                            {/* MODAL FOOTER */}
                            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
                                <span className="inline-flex items-center gap-1.5 text-[10px] text-gray-400">
                                    <ShieldCheck size={13} />
                                    TANDAVV internal delivery
                                </span>

                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setShowCompose(false)}
                                        className="rounded-xl border border-gray-200 px-4 py-2.5 text-xs font-bold text-gray-600 transition hover:bg-gray-50"
                                    >
                                        Discard
                                    </button>

                                    <button
                                        type="submit"
                                        disabled={sending}
                                        className="inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {sending ? (
                                            <Loader2
                                                size={14}
                                                className="animate-spin"
                                            />
                                        ) : (
                                            <Send size={14} />
                                        )}
                                        Send message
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
