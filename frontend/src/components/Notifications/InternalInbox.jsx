// src/components/Notifications/InternalInbox.jsx

import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
    AlertCircle,
    ArrowLeft,
    Check,
    CheckCheck,
    CheckCircle2,
    Globe,
    HardDrive,
    Inbox,
    Loader2,
    Mail,
    Maximize2,
    Minimize2,
    Minus,
    PenSquare,
    RefreshCw,
    Reply,
    RotateCcw,
    Search,
    Send,
    ShieldCheck,
    Trash2,
    X,
} from "lucide-react";

import { apiFetch, getStoredUser } from "../../utils/api";
import { subscribeToRealtimeEvents } from "../../utils/socket";
import { buildPortalUrl, isSubdomainPortalsEnabled } from "../../utils/portalHost";

const ITEMS_PER_PAGE = 25;

// Logo served from your /public folder. Change this one line to the right file.
const LOGO_SRC = "/logo.png";

const LS_SIDEBAR_W = "tandavv_inbox_sidebar_w";
const LS_LIST_W = "tandavv_inbox_list_w";
const LS_COMPOSE_W = "tandavv_inbox_compose_w";
const LS_COMPOSE_H = "tandavv_inbox_compose_h";
const DEFAULT_SIDEBAR_W = 232;
const DEFAULT_LIST_W = 380;
const DEFAULT_COMPOSE = { w: 560, h: 560 };

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

const readStoredNumber = (key, fallback) => {
    try {
        const v = Number(localStorage.getItem(key));
        return Number.isFinite(v) && v > 0 ? v : fallback;
    } catch {
        return fallback;
    }
};

export function BrandLogo({ size = 36, className = "" }) {
    const [failed, setFailed] = useState(false);

    if (failed) {
        return (
            <div
                style={{ height: size, width: size }}
                className={`flex shrink-0 items-center justify-center rounded-lg bg-[#EA580C] text-white ${className}`}
            >
                <Mail size={Math.round(size * 0.5)} />
            </div>
        );
    }

    return (
        <img
            src={LOGO_SRC}
            alt="TANDAVV"
            style={{ height: size }}
            onError={() => setFailed(true)}
            className={`w-auto shrink-0 select-none object-contain ${className}`}
            draggable={false}
        />
    );
}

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
    subadmin: "Tandavv Employee",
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
    if (person.recipientTypeLabel) {
        return person.recipientTypeLabel;
    }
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

const formatBytes = (bytes = 0) => {
    const n = Number(bytes || 0);
    if (!Number.isFinite(n) || n <= 0) return "0 B";
    if (n < 1024) return `${Math.round(n)} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
    const gb = n / (1024 * 1024 * 1024);
    return `${Number.isInteger(gb) ? gb : gb.toFixed(2)} GB`;
};

export default function InternalInbox({
    mode = "business",
    currentUser: propUser = null,
    canManageAdminNotices = false,
    hideRibbonDashboardLink = false,
    hideHeader = false,
    fullViewport = false,
    // Optional: search controlled by the parent (e.g. the portal header)
    search: externalSearch,
    onSearchChange,
}) {
    const currentUser = propUser || getStoredUser();
    const currentUserId = String(currentUser?._id || currentUser?.id || "");

    const searchIsControlled = typeof onSearchChange === "function";

    const [activeFolder, setActiveFolder] = useState("inbox");
    const [typeFilter, setTypeFilter] = useState("all");
    const [internalSearch, setInternalSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [page, setPage] = useState(1);
    const [refreshKey, setRefreshKey] = useState(0);
    const [loadingMore, setLoadingMore] = useState(false);
    const listScrollRef = useRef(null);

    // Resizable layout (remembered between visits)
    const [sidebarWidth, setSidebarWidth] = useState(() =>
        readStoredNumber(LS_SIDEBAR_W, DEFAULT_SIDEBAR_W)
    );
    const [listWidth, setListWidth] = useState(() =>
        readStoredNumber(LS_LIST_W, DEFAULT_LIST_W)
    );
    const [composeSize, setComposeSize] = useState(() => ({
        w: readStoredNumber(LS_COMPOSE_W, DEFAULT_COMPOSE.w),
        h: readStoredNumber(LS_COMPOSE_H, DEFAULT_COMPOSE.h),
    }));

    const search = searchIsControlled ? externalSearch || "" : internalSearch;

    const [notifications, setNotifications] = useState([]);
    const [selectedId, setSelectedId] = useState("");
    const [mobileShowReading, setMobileShowReading] = useState(false);

    const [statistics, setStatistics] = useState({
        unread: 0,
        inboxTotal: 0,
        sentTotal: 0,
        binTotal: 0,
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
    const [deletingId, setDeletingId] = useState("");
    const [recoveringId, setRecoveringId] = useState("");
    const [selectedIds, setSelectedIds] = useState([]);
    const [bulkBusy, setBulkBusy] = useState(false);
    const [markingAll, setMarkingAll] = useState(false);
    const [storage, setStorage] = useState(() => {
        const limitMb = Number(currentUser?.inboxStorageLimitMb || 2048);
        return {
            usedBytes: 0,
            limitMb,
            limitBytes: limitMb * 1024 * 1024,
            percentUsed: 0,
        };
    });

    // Inline Quick Reply inside Reading Pane
    const [inlineReplyOpen, setInlineReplyOpen] = useState(false);
    const [inlineReplyAll, setInlineReplyAll] = useState(false);
    const [inlineReplyMessage, setInlineReplyMessage] = useState("");
    const [sendingInlineReply, setSendingInlineReply] = useState(false);
    const [inlineReplyError, setInlineReplyError] = useState("");

    // New Message / Pop-out Compose Modal
    const [showCompose, setShowCompose] = useState(false);
    const [composeMinimized, setComposeMinimized] = useState(false);
    const [composeMaximized, setComposeMaximized] = useState(false);
    const [recipientFocused, setRecipientFocused] = useState(false);
    const [recipientSearch, setRecipientSearch] = useState("");
    const [recipients, setRecipients] = useState([]);
    const [loadingRecipients, setLoadingRecipients] = useState(false);
    const [selectedRecipient, setSelectedRecipient] = useState(null);
    const [showCcField, setShowCcField] = useState(false);
    const [ccRecipients, setCcRecipients] = useState([]);
    const [ccInput, setCcInput] = useState("");
    const [ccFocused, setCcFocused] = useState(false);
    const [ccSearch, setCcSearch] = useState("");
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

    const box =
        activeFolder === "sent"
            ? "sent"
            : activeFolder === "bin"
                ? "bin"
                : "inbox";
    const isBinFolder = activeFolder === "bin";
    const statusFilter = activeFolder === "unread" ? "unread" : "all";
    const effectiveTypeFilter =
        activeFolder === "domains" ? "domain_alerts" : typeFilter;

    const setSearchValue = (value) => {
        if (searchIsControlled) onSearchChange(value);
        else setInternalSearch(value);
        setPage(1);
    };

    const triggerReload = () => {
        setLoading(true);
        setError("");
        setPage(1);
        if (listScrollRef.current) listScrollRef.current.scrollTop = 0;
        setRefreshKey((k) => k + 1);
    };

    // Debounce search so we don't hit the API on every keystroke
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch((prev) => {
                if (prev !== search) setPage(1);
                return search;
            });
        }, 300);
        return () => clearTimeout(timer);
    }, [search]);

    useEffect(() => {
        const controller = new AbortController();
        const params = new URLSearchParams({
            box,
            page: String(page),
            limit: String(ITEMS_PER_PAGE),
            status: statusFilter,
            type: effectiveTypeFilter,
            search: debouncedSearch,
        });

        apiFetch(`/notifications?${params.toString()}`, {
            signal: controller.signal,
        })
            .then((res) => {
                setError("");
                const rows = Array.isArray(res?.data) ? res.data : [];
                setNotifications((prev) => {
                    if (page === 1) return rows;
                    const seen = new Set(prev.map((row) => row._id));
                    return [...prev, ...rows.filter((row) => !seen.has(row._id))];
                });
                if (res?.statistics) setStatistics(res.statistics);
                if (res?.pagination) setPagination(res.pagination);
                if (res?.storage) setStorage(res.storage);
            })
            .catch((err) => {
                if (err.name === "AbortError") return;
                console.error("Failed to fetch notification inbox:", err);
                setError(err.message || "Failed to load notifications.");
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoading(false);
                    setLoadingMore(false);
                }
            });

        return () => controller.abort();
    }, [box, page, statusFilter, effectiveTypeFilter, debouncedSearch, refreshKey]);

    // Real-time inbox updates via Socket.IO (new internal mail, domain alerts, read/bin sync)
    useEffect(() => {
        const handleRealtimeSync = () => {
            setPage(1);
            setRefreshKey((k) => k + 1);
        };

        return subscribeToRealtimeEvents({
            onNotificationNew: handleRealtimeSync,
            onInboxSync: handleRealtimeSync,
        });
    }, []);

    useEffect(() => {
        if (!showCompose) return undefined;

        const activeSearch = (ccFocused ? ccSearch : recipientSearch).trim();
        if (!activeSearch) {
            return undefined;
        }

        const controller = new AbortController();
        const timer = setTimeout(() => {
            setLoadingRecipients(true);
            const params = new URLSearchParams({
                search: activeSearch,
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
    }, [showCompose, ccFocused, ccSearch, recipientSearch]);

    useEffect(() => {
        try {
            localStorage.setItem(LS_SIDEBAR_W, String(sidebarWidth));
            localStorage.setItem(LS_LIST_W, String(listWidth));
            localStorage.setItem(LS_COMPOSE_W, String(composeSize.w));
            localStorage.setItem(LS_COMPOSE_H, String(composeSize.h));
        } catch {
            // storage unavailable, sizes simply won't be remembered
        }
    }, [sidebarWidth, listWidth, composeSize]);

    const hasMore = pagination.page < pagination.totalPages;

    const loadMore = () => {
        if (loading || loadingMore || !hasMore || pagination.page !== page) return;
        setLoadingMore(true);
        setPage((p) => p + 1);
    };

    const handleListScroll = (e) => {
        const el = e.currentTarget;
        if (el.scrollHeight - el.scrollTop - el.clientHeight < 240) loadMore();
    };

    const startPaneResize = (e, kind) => {
        e.preventDefault();
        const startX = e.clientX;
        const startW = kind === "sidebar" ? sidebarWidth : listWidth;

        const onMove = (ev) => {
            const next = startW + (ev.clientX - startX);
            if (kind === "sidebar") setSidebarWidth(clamp(next, 200, 360));
            else setListWidth(clamp(next, 300, 620));
        };
        const onUp = () => {
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
            document.body.style.cursor = "";
            document.body.style.userSelect = "";
        };

        document.body.style.cursor = "col-resize";
        document.body.style.userSelect = "none";
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
    };

    // Compose window is docked bottom-right, so it grows up and to the left
    const startComposeResize = (e, axis = "both") => {
        e.preventDefault();
        e.stopPropagation();
        const startX = e.clientX;
        const startY = e.clientY;
        const startW = composeSize.w;
        const startH = composeSize.h;

        const onMove = (ev) => {
            setComposeSize({
                w:
                    axis === "y"
                        ? startW
                        : clamp(
                            startW + (startX - ev.clientX),
                            420,
                            Math.min(980, window.innerWidth - 48)
                        ),
                h:
                    axis === "x"
                        ? startH
                        : clamp(
                            startH + (startY - ev.clientY),
                            380,
                            Math.floor(window.innerHeight * 0.92)
                        ),
            });
        };
        const onUp = () => {
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
            document.body.style.cursor = "";
            document.body.style.userSelect = "";
        };

        document.body.style.cursor =
            axis === "x" ? "ew-resize" : axis === "y" ? "ns-resize" : "nwse-resize";
        document.body.style.userSelect = "none";
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
    };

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

    const handleDeleteNotification = async (item, e, { permanent = false } = {}) => {
        if (e) e.stopPropagation();
        if (!item?._id || deletingId || bulkBusy) return;

        const targetId = item._id;
        const isPermanentDelete = permanent || isBinFolder;
        try {
            setDeletingId(targetId);
            setError("");
            const res = await apiFetch(
                `/notifications/${targetId}?box=${encodeURIComponent(box)}${
                    isPermanentDelete ? "&permanent=true" : ""
                }`,
                { method: "DELETE" }
            );

            setNotifications((prev) => {
                const next = prev.filter((row) => row._id !== targetId);
                if (selectedId === targetId) {
                    setSelectedId(next[0]?._id || "");
                    if (next.length === 0) setMobileShowReading(false);
                }
                return next;
            });
            setSelectedIds((prev) => prev.filter((id) => id !== targetId));

            if (isBinFolder) {
                setStatistics((prev) => ({
                    ...prev,
                    binTotal: Math.max(0, Number(prev.binTotal || 0) - 1),
                }));
            } else if (box === "inbox") {
                setStatistics((prev) => ({
                    ...prev,
                    inboxTotal: Math.max(0, Number(prev.inboxTotal || 0) - 1),
                    binTotal: Number(prev.binTotal || 0) + 1,
                    unread: !item.readAt
                        ? Math.max(0, Number(prev.unread || 0) - 1)
                        : prev.unread,
                }));
            } else {
                setStatistics((prev) => ({
                    ...prev,
                    sentTotal: Math.max(0, Number(prev.sentTotal || 0) - 1),
                    binTotal: Number(prev.binTotal || 0) + 1,
                }));
            }

            if (res?.storage) {
                setStorage(res.storage);
            }
            setActionMessage(
                isPermanentDelete
                    ? "Message permanently deleted from database."
                    : "Message moved to Bin."
            );
        } catch (err) {
            setError(err.message || "Failed to delete message.");
        } finally {
            setDeletingId("");
        }
    };

    const handleRecoverNotification = async (item, e) => {
        if (e) e.stopPropagation();
        if (!item?._id || recoveringId || bulkBusy) return;

        const targetId = item._id;
        try {
            setRecoveringId(targetId);
            setError("");
            const res = await apiFetch(`/notifications/${targetId}/recover`, {
                method: "POST",
            });

            setNotifications((prev) => {
                const next = prev.filter((row) => row._id !== targetId);
                if (selectedId === targetId) {
                    setSelectedId(next[0]?._id || "");
                    if (next.length === 0) setMobileShowReading(false);
                }
                return next;
            });
            setSelectedIds((prev) => prev.filter((id) => id !== targetId));
            setStatistics((prev) => ({
                ...prev,
                binTotal: Math.max(0, Number(prev.binTotal || 0) - 1),
            }));
            if (res?.storage) {
                setStorage(res.storage);
            }
            setActionMessage("Message recovered from Bin.");
        } catch (err) {
            setError(err.message || "Failed to recover message.");
        } finally {
            setRecoveringId("");
        }
    };

    const toggleSelectOne = (id, e) => {
        if (e) e.stopPropagation();
        setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id]
        );
    };

    const allVisibleSelected =
        notifications.length > 0 &&
        notifications.every((row) => selectedIds.includes(row._id));

    const toggleSelectAll = () => {
        if (allVisibleSelected) {
            setSelectedIds([]);
        } else {
            setSelectedIds(notifications.map((row) => row._id));
        }
    };

    const handleBulkDelete = async ({ permanent = false } = {}) => {
        if (selectedIds.length === 0 || bulkBusy) return;
        const isPermanentDelete = permanent || isBinFolder;

        try {
            setBulkBusy(true);
            setError("");
            const res = await apiFetch("/notifications/bulk-delete", {
                method: "POST",
                body: {
                    ids: selectedIds,
                    box,
                    permanent: isPermanentDelete,
                },
            });

            setSelectedIds([]);
            setSelectedId("");
            setMobileShowReading(false);
            if (res?.storage) {
                setStorage(res.storage);
            }
            setActionMessage(
                isPermanentDelete
                    ? `${res?.count || 0} selected message(s) permanently deleted.`
                    : `${res?.count || 0} selected message(s) moved to Bin.`
            );
            triggerReload();
        } catch (err) {
            setError(err.message || "Failed to delete selected messages.");
        } finally {
            setBulkBusy(false);
        }
    };

    const handleBulkRecover = async () => {
        if (selectedIds.length === 0 || bulkBusy) return;

        try {
            setBulkBusy(true);
            setError("");
            const res = await apiFetch("/notifications/bulk-recover", {
                method: "POST",
                body: { ids: selectedIds },
            });

            setSelectedIds([]);
            setSelectedId("");
            setMobileShowReading(false);
            if (res?.storage) {
                setStorage(res.storage);
            }
            setActionMessage(
                `${res?.count || 0} selected message(s) recovered from Bin.`
            );
            triggerReload();
        } catch (err) {
            setError(err.message || "Failed to recover selected messages.");
        } finally {
            setBulkBusy(false);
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
        setSelectedIds([]);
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

    const getReplyAllCcUsers = (item) => {
        if (!item) return [];
        const candidates = [];
        const senderIdStr = String(item.senderId?._id || "");
        if (Array.isArray(item.metadata?.cc)) {
            candidates.push(...item.metadata.cc);
        }
        if (
            (item.deliveryRole === "cc" || item.metadata?.deliveryRole === "cc") &&
            item.metadata?.recipientId
        ) {
            candidates.push({
                _id: item.metadata.recipientId,
                name: item.metadata.recipientName || "",
                email: item.metadata.recipientEmail || "",
                role: item.metadata.recipientRole || "user",
            });
        }
        const seen = new Set();
        return candidates.filter((c) => {
            const idStr = String(c._id || "");
            if (!idStr || idStr === currentUserId || idStr === senderIdStr || seen.has(idStr)) {
                return false;
            }
            seen.add(idStr);
            return true;
        });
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

        const ccUsersForReply = inlineReplyAll ? getReplyAllCcUsers(selectedItem) : [];

        try {
            setSendingInlineReply(true);
            setInlineReplyError("");
            await apiFetch("/notifications/send", {
                method: "POST",
                body: {
                    recipientId: String(selectedItem.senderId._id),
                    ccIds: ccUsersForReply.map((u) => String(u._id)),
                    storeId: selectedItem.storeId?._id
                        ? String(selectedItem.storeId._id)
                        : undefined,
                    subject: replySubject,
                    message: bodyText,
                    replyToNotificationId: String(selectedItem._id),
                },
            });

            setInlineReplyOpen(false);
            setInlineReplyAll(false);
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

    const closeCompose = () => {
        setShowCompose(false);
        setComposeMinimized(false);
        setComposeMaximized(false);
        setRecipientFocused(false);
        setCcFocused(false);
    };

    const clearRecipient = () => {
        setSelectedRecipient(null);
        setRecipientSearch("");
        setComposeForm((prev) => ({
            ...prev,
            recipientId: "",
            recipientIdentifier: "",
        }));
    };

    const addCcRecipient = (userObj) => {
        if (!userObj) return;
        const uid = String(userObj._id || "");
        const ident = String(userObj.identifier || userObj.email || "").trim().toLowerCase();
        if (uid && uid === currentUserId) return;
        if (uid && selectedRecipient?._id && uid === String(selectedRecipient._id)) {
            setComposeError("This user is already set in the To field.");
            return;
        }
        setCcRecipients((prev) => {
            const exists = prev.some(
                (item) =>
                    (uid && item._id && String(item._id) === uid) ||
                    (ident && (item.email || item.identifier || "").toLowerCase() === ident)
            );
            if (exists) return prev;
            return [...prev, userObj];
        });
        setCcInput("");
        setCcSearch("");
        setComposeError("");
        setShowCcField(true);
    };

    const removeCcRecipient = (keyToRemove) => {
        setCcRecipients((prev) =>
            prev.filter(
                (item, idx) => String(item._id || item.identifier || idx) !== keyToRemove
            )
        );
    };

    const handleCcKeyDown = (e) => {
        if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            const raw = ccInput.replace(/,/g, "").trim();
            if (!raw) return;

            const exactMatch = recipients.find(
                (u) =>
                    (u.email || "").toLowerCase() === raw.toLowerCase() ||
                    (u.username || "").toLowerCase() === raw.toLowerCase()
            );
            if (exactMatch) {
                addCcRecipient(exactMatch);
            } else {
                addCcRecipient({
                    identifier: raw.toLowerCase(),
                    name: raw,
                    email: raw.toLowerCase(),
                });
            }
        } else if (e.key === "Backspace" && !ccInput && ccRecipients.length > 0) {
            setCcRecipients((prev) => prev.slice(0, -1));
        }
    };

    const openComposeModal = (replyItem = null, { replyAll = false } = {}) => {
        setComposeMinimized(false);
        setComposeMaximized(false);
        setRecipientFocused(false);
        setCcFocused(false);
        setComposeError("");
        setActionMessage("");
        setRecipientSearch("");
        setCcInput("");
        setCcSearch("");

        if (replyItem?.senderId) {
            const target = replyItem.senderId;
            setSelectedRecipient(target);
            const baseTitle = String(replyItem.title || "").trim();
            const replySubject = baseTitle.toLowerCase().startsWith("re:")
                ? baseTitle
                : `Re: ${baseTitle || "TANDAVV Message"}`.slice(0, 160);

            const prefilledCc = replyAll ? getReplyAllCcUsers(replyItem) : [];
            setCcRecipients(prefilledCc);
            setShowCcField(prefilledCc.length > 0);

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
            setCcRecipients([]);
            setShowCcField(false);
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
        setCcRecipients((prev) =>
            prev.filter((c) => !c._id || String(c._id) !== String(userObj._id))
        );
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

        const pendingTypedCc = ccInput
            .split(",")
            .map((v) => v.trim())
            .filter(Boolean);
        const ccIds = ccRecipients
            .filter((u) => u._id)
            .map((u) => String(u._id));
        const ccIdentifiers = [
            ...ccRecipients.filter((u) => !u._id && u.identifier).map((u) => u.identifier),
            ...pendingTypedCc,
        ];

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
                        ccIds,
                        ccIdentifiers,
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
                        ccIds,
                        ccIdentifiers,
                        storeId: composeForm.storeId || undefined,
                        subject: composeForm.subject.trim(),
                        message: composeForm.message.trim(),
                        replyToNotificationId:
                            composeForm.replyToNotificationId || undefined,
                    },
                });
            }

            closeCompose();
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
            count: statistics.unread > 0 ? statistics.unread : 0,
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
            count: 0,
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
        {
            id: "bin",
            label: "Bin",
            icon: Trash2,
            count: statistics.binTotal || 0,
            highlightUnread: false,
        },
    ];

    const folderTitle =
        activeFolder === "sent"
            ? "Sent Items"
            : activeFolder === "unread"
                ? "Unread"
                : activeFolder === "domains"
                    ? "Domain Alerts"
                    : activeFolder === "bin"
                        ? "Bin"
                        : "Inbox";

    const selectedCanReply =
        !isBinFolder &&
        box === "inbox" &&
        selectedItem?.senderId?._id &&
        String(selectedItem.senderId._id) !== currentUserId;

    // Group notifications chronologically like Outlook (Today / Yesterday / Earlier)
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

    const openReply = (replyAll = false) => {
        setInlineReplyAll(Boolean(replyAll));
        setInlineReplyOpen(true);
        setInlineReplyError("");
    };

    const selectedCcList = Array.isArray(selectedItem?.metadata?.cc)
        ? selectedItem.metadata.cc
        : [];
    const selectedHasCc = selectedCcList.length > 0;

    return (
        <div
            className={`flex w-full flex-col overflow-hidden bg-white text-gray-900 ${fullViewport
                ? "h-full min-h-0 flex-1"
                : "min-h-[700px] rounded-xl border border-gray-200 shadow-sm"
                }`}
        >
            {/* STANDALONE HEADER (search centered) */}
            {!hideHeader && (
                <header className="grid grid-cols-[auto_1fr_auto] items-center gap-4 border-b border-gray-200 bg-white px-4 py-2.5 sm:px-5">
                    <div className="flex min-w-0 items-center gap-2.5">
                        <BrandLogo size={34} />
                        <div className="hidden min-w-0 sm:block">
                            <h1 className="text-sm font-bold leading-tight text-gray-950">
                                TANDAVV Mail
                            </h1>
                            <p className="text-[11px] leading-tight text-gray-500">
                                Internal communication
                            </p>
                        </div>
                    </div>

                    <div className="mx-auto w-full max-w-xl">
                        <div className="relative">
                            <Search
                                size={15}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                            />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearchValue(e.target.value)}
                                placeholder="Search mail"
                                className="h-9 w-full rounded-md border border-gray-200 bg-gray-100 pl-9 pr-9 text-sm outline-none transition placeholder:text-gray-500 focus:border-[#EA580C] focus:bg-white focus:ring-2 focus:ring-orange-100"
                            />
                            {search && (
                                <button
                                    type="button"
                                    onClick={() => setSearchValue("")}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-gray-400 hover:bg-gray-200 hover:text-gray-700"
                                    aria-label="Clear search"
                                >
                                    <X size={14} />
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {!hideRibbonDashboardLink &&
                            (portalsEnabled ? (
                                <a
                                    href={dashboardExternalUrl}
                                    className="inline-flex h-9 items-center gap-2 rounded-md border border-gray-200 px-3 text-xs font-semibold text-gray-700 transition hover:bg-gray-50"
                                >
                                    <ArrowLeft size={14} />
                                    <span className="hidden sm:inline">Dashboard</span>
                                </a>
                            ) : (
                                <Link
                                    to={dashboardHomePath}
                                    className="inline-flex h-9 items-center gap-2 rounded-md border border-gray-200 px-3 text-xs font-semibold text-gray-700 transition hover:bg-gray-50"
                                >
                                    <ArrowLeft size={14} />
                                    <span className="hidden sm:inline">Dashboard</span>
                                </Link>
                            ))}
                    </div>
                </header>
            )}

            {/* STATUS MESSAGES */}
            {actionMessage && (
                <div className="flex items-center justify-between gap-3 border-b border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800">
                    <span className="flex items-center gap-2">
                        <CheckCircle2 size={14} />
                        {actionMessage}
                    </span>
                    <button
                        type="button"
                        onClick={() => setActionMessage("")}
                        className="rounded p-1 hover:bg-emerald-100"
                        aria-label="Dismiss"
                    >
                        <X size={13} />
                    </button>
                </div>
            )}

            {error && (
                <div className="flex items-center gap-2 border-b border-red-200 bg-red-50 px-4 py-2 text-xs font-medium text-red-700">
                    <AlertCircle size={14} />
                    {error}
                </div>
            )}

            {/* MAIN WORKSPACE */}
            <div
                className={`flex flex-1 flex-col overflow-hidden lg:flex-row ${fullViewport
                    ? "min-h-0"
                    : "min-h-[640px] lg:h-[calc(100vh-175px)]"
                    }`}
            >
                {/* LEFT FOLDER PANE */}
                <aside
                    style={{ "--sw": `${sidebarWidth}px` }}
                    className={`relative w-full shrink-0 items-center gap-2 overflow-x-auto border-b border-gray-200 bg-[#FAFAF9] px-3 py-2 [scrollbar-width:none] lg:w-[var(--sw)] lg:flex-col lg:items-stretch lg:gap-0 lg:overflow-visible lg:border-b-0 lg:border-r lg:p-3 ${mobileShowReading ? "hidden md:flex" : "flex"
                        }`}
                >
                    <button
                        type="button"
                        onClick={() => openComposeModal(null)}
                        className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#EA580C] px-3.5 text-sm font-semibold text-white shadow-sm shadow-orange-600/20 transition hover:bg-orange-700 active:scale-[0.99] lg:mb-4 lg:h-10 lg:w-full lg:px-4"
                    >
                        <PenSquare size={15} />
                        New mail
                    </button>

                    <p className="mb-1 hidden px-2 pt-1 text-[11px] font-semibold uppercase tracking-wider text-gray-500 lg:block">
                        Folders
                    </p>

                    <nav className="flex items-center gap-1.5 lg:grid lg:grid-cols-1 lg:gap-1">
                        {folderItems.map((folder) => {
                            const Icon = folder.icon;
                            const active = activeFolder === folder.id;

                            return (
                                <button
                                    key={folder.id}
                                    type="button"
                                    onClick={() => handleFolderChange(folder.id)}
                                    className={`relative flex shrink-0 items-center justify-between gap-2 whitespace-nowrap rounded-lg px-3 py-1.5 text-left text-sm transition lg:min-w-0 lg:py-2 ${active
                                        ? "bg-orange-50 font-semibold text-[#C2410C]"
                                        : "text-gray-700 hover:bg-gray-100"
                                        }`}
                                >
                                    {active && (
                                        <span className="absolute left-0 top-1/2 hidden h-5 w-[3px] -translate-y-1/2 rounded-r bg-[#EA580C] lg:block" />
                                    )}
                                    <span className="flex min-w-0 items-center gap-2.5">
                                        <Icon
                                            size={16}
                                            className={`shrink-0 ${active ? "text-[#EA580C]" : "text-gray-500"}`}
                                        />
                                        <span className="truncate">{folder.label}</span>
                                    </span>

                                    {folder.count > 0 && (
                                        <span
                                            className={`shrink-0 text-xs font-semibold ${folder.highlightUnread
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

                    <div className="mt-auto hidden space-y-2.5 lg:block">
                        {/* MAILBOX MEMORY SPACE */}
                        <div className="rounded-lg border border-gray-200 bg-white p-3">
                            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-gray-800">
                                <span className="flex items-center gap-1.5">
                                    <HardDrive size={14} className="text-[#EA580C]" />
                                    Memory space
                                </span>
                                <span className="text-[11px] font-bold text-gray-600">
                                    {storage.percentUsed || 0}%
                                </span>
                            </div>

                            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
                                <div
                                    style={{
                                        width: `${Math.min(100, Math.max(storage.usedBytes > 0 ? 2 : 0, Number(storage.percentUsed || 0)))}%`,
                                    }}
                                    className={`h-full rounded-full transition-all ${
                                        Number(storage.percentUsed || 0) >= 95
                                            ? "bg-red-600"
                                            : Number(storage.percentUsed || 0) >= 80
                                                ? "bg-amber-500"
                                                : "bg-[#EA580C]"
                                    }`}
                                />
                            </div>

                            <p className="mt-1.5 text-[11px] text-gray-500">
                                {formatBytes(storage.usedBytes)} of{" "}
                                {formatBytes(storage.limitBytes)} used
                            </p>
                        </div>

                        <div className="rounded-lg border border-gray-200 bg-white p-3">
                            <div className="flex items-center gap-2 text-xs font-semibold text-gray-800">
                                <ShieldCheck size={14} className="text-[#EA580C]" />
                                Private workspace
                            </div>
                            <p className="mt-1.5 text-[11px] leading-relaxed text-gray-500">
                                Internal mail between Super Admin, Sub-Admins and
                                Merchants. External recipients are not supported.
                            </p>
                        </div>
                    </div>

                    {/* sidebar resize handle */}
                    <div
                        onPointerDown={(e) => startPaneResize(e, "sidebar")}
                        onDoubleClick={() => setSidebarWidth(DEFAULT_SIDEBAR_W)}
                        title="Drag to resize, double-click to reset"
                        className="group absolute right-0 top-0 z-20 hidden h-full w-2 translate-x-1/2 cursor-col-resize touch-none lg:block"
                    >
                        <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-transparent transition group-hover:w-[3px] group-hover:bg-orange-400 group-active:w-[3px] group-active:bg-[#EA580C]" />
                    </div>
                </aside>

                <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
                    {/* MESSAGE LIST */}
                    <section
                        style={{ "--lw": `${listWidth}px` }}
                        className={`relative flex min-h-0 w-full shrink-0 flex-col border-r border-gray-200 bg-white md:w-[var(--lw)] md:max-w-[55%] ${mobileShowReading ? "hidden md:flex" : "flex"
                            }`}
                    >
                        {/* LIST HEADER */}
                        <div className="border-b border-gray-200 px-4 pb-2.5 pt-3">
                            <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                    <h2 className="truncate text-base font-semibold text-gray-950">
                                        {folderTitle}
                                    </h2>
                                    <p className="text-[11px] text-gray-500">
                                        {pagination.total} message
                                        {pagination.total === 1 ? "" : "s"}
                                        <span className="lg:hidden">
                                            {" "}
                                            · {formatBytes(storage.usedBytes)} /{" "}
                                            {formatBytes(storage.limitBytes)}
                                        </span>
                                    </p>
                                </div>

                                <div className="flex items-center gap-1">
                                    {statistics.unread > 0 && box === "inbox" && (
                                        <button
                                            type="button"
                                            onClick={handleMarkAllRead}
                                            disabled={markingAll}
                                            title="Mark all as read"
                                            className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-100 disabled:opacity-50"
                                        >
                                            {markingAll ? (
                                                <Loader2 size={13} className="animate-spin" />
                                            ) : (
                                                <CheckCheck size={14} className="text-[#EA580C]" />
                                            )}
                                            <span className="hidden xl:inline">Mark all read</span>
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={triggerReload}
                                        disabled={loading}
                                        title="Refresh"
                                        aria-label="Refresh"
                                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-600 transition hover:bg-gray-100 disabled:opacity-60"
                                    >
                                        <RefreshCw
                                            size={14}
                                            className={loading ? "animate-spin text-[#EA580C]" : ""}
                                        />
                                    </button>
                                </div>
                            </div>

                            {/* Fallback search if no header search is wired in */}
                            {hideHeader && !searchIsControlled && (
                                <div className="relative mt-3">
                                    <Search
                                        size={14}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                                    />
                                    <input
                                        type="text"
                                        value={search}
                                        onChange={(e) => setSearchValue(e.target.value)}
                                        placeholder="Search mail"
                                        className="h-9 w-full rounded-md border border-gray-200 bg-gray-100 pl-9 pr-3 text-sm outline-none placeholder:text-gray-500 focus:border-[#EA580C] focus:bg-white focus:ring-2 focus:ring-orange-100"
                                    />
                                </div>
                            )}

                            {/* FILTER & SELECT ALL ROW */}
                            <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-2">
                                {notifications.length > 0 && (
                                    <label className="inline-flex cursor-pointer select-none items-center gap-1.5 text-xs font-medium text-gray-600">
                                        <input
                                            type="checkbox"
                                            checked={allVisibleSelected}
                                            onChange={toggleSelectAll}
                                            className="h-3.5 w-3.5 rounded accent-[#EA580C]"
                                        />
                                        <span>Select all</span>
                                    </label>
                                )}

                                {selectedIds.length > 0 ? (
                                    <div className="ml-auto flex flex-wrap items-center gap-1.5">
                                        <span className="text-[11px] font-semibold text-gray-500">
                                            {selectedIds.length} selected
                                        </span>

                                        {isBinFolder ? (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={handleBulkRecover}
                                                    disabled={bulkBusy}
                                                    className="inline-flex h-7 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                                                >
                                                    <RotateCcw size={12} />
                                                    Recover
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleBulkDelete({ permanent: true })
                                                    }
                                                    disabled={bulkBusy}
                                                    className="inline-flex h-7 items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 text-[11px] font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50"
                                                >
                                                    <Trash2 size={12} />
                                                    Delete forever
                                                </button>
                                            </>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleBulkDelete({ permanent: false })
                                                }
                                                disabled={bulkBusy}
                                                className="inline-flex h-7 items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 text-[11px] font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50"
                                            >
                                                <Trash2 size={12} />
                                                Delete
                                            </button>
                                        )}

                                        <button
                                            type="button"
                                            onClick={() => setSelectedIds([])}
                                            className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                                            title="Clear selection"
                                            aria-label="Clear selection"
                                        >
                                            <X size={13} />
                                        </button>
                                    </div>
                                ) : (
                                    <>
                                        {[
                                            { id: "inbox", label: "All" },
                                            { id: "unread", label: "Unread" },
                                        ].map((tab) => {
                                            const isTabActive =
                                                (tab.id === "unread" &&
                                                    activeFolder === "unread") ||
                                                (tab.id === "inbox" &&
                                                    (activeFolder === "inbox" ||
                                                        activeFolder === "domains"));
                                            if (activeFolder === "sent" || isBinFolder) return null;
                                            return (
                                                <button
                                                    key={tab.id}
                                                    type="button"
                                                    onClick={() => handleFolderChange(tab.id)}
                                                    className={`relative px-2 pb-1 text-xs font-semibold transition ${
                                                        isTabActive
                                                            ? "text-gray-950"
                                                            : "text-gray-500 hover:text-gray-800"
                                                    }`}
                                                >
                                                    {tab.label}
                                                    {isTabActive && (
                                                        <span className="absolute inset-x-1 -bottom-px h-[2px] rounded bg-[#EA580C]" />
                                                    )}
                                                </button>
                                            );
                                        })}

                                        {activeFolder !== "domains" && (
                                            <select
                                                value={typeFilter}
                                                onChange={(e) => {
                                                    setTypeFilter(e.target.value);
                                                    setPage(1);
                                                }}
                                                className="ml-auto h-7 max-w-[160px] rounded-md border border-gray-200 bg-white px-2 text-xs font-medium text-gray-700 outline-none focus:border-[#EA580C]"
                                                aria-label="Filter by category"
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
                                                <option value="store_suspended">
                                                    Store Suspended
                                                </option>
                                                <option value="store_reactivated">
                                                    Store Reactivated
                                                </option>
                                            </select>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>

                        {/* MESSAGE ROWS */}
                        <div
                            ref={listScrollRef}
                            onScroll={handleListScroll}
                            className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
                        >
                            {loading ? (
                                <div aria-busy="true" aria-label="Loading messages">
                                    {Array.from({ length: 8 }).map((_, i) => (
                                        <div
                                            key={i}
                                            className="flex gap-3 border-b border-gray-100 px-4 py-3"
                                        >
                                            <div className="h-9 w-9 shrink-0 animate-pulse rounded-full bg-gray-200" />
                                            <div className="flex-1 space-y-2">
                                                <div className="h-3 w-1/2 animate-pulse rounded bg-gray-200" />
                                                <div className="h-3 w-3/4 animate-pulse rounded bg-gray-200" />
                                                <div className="h-2.5 w-full animate-pulse rounded bg-gray-100" />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : notifications.length === 0 ? (
                                <div className="px-6 py-24 text-center">
                                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                                        <Inbox size={24} />
                                    </div>
                                    <h3 className="mt-4 text-sm font-semibold text-gray-800">
                                        {debouncedSearch
                                            ? "No results found"
                                            : "Nothing here"}
                                    </h3>
                                    <p className="mx-auto mt-1 max-w-[230px] text-xs leading-relaxed text-gray-500">
                                        {debouncedSearch
                                            ? `No messages match "${debouncedSearch}".`
                                            : activeFolder === "sent"
                                                ? "Messages you send to registered TANDAVV users will appear here."
                                                : "Try another folder or change your filters."}
                                    </p>
                                </div>
                            ) : (
                                groupedMessages.map((group) => (
                                    <div key={group.label}>
                                        <div className="sticky top-0 z-10 bg-white/95 px-4 pb-1 pt-3 text-xs font-semibold text-gray-600 backdrop-blur">
                                            {group.label}
                                        </div>

                                        {group.items.map((item) => {
                                            const isUnread = box === "inbox" && !item.readAt;
                                            const isSelected = selectedItem?._id === item._id;
                                            const isChecked = selectedIds.includes(item._id);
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
                                                    className={`group relative flex cursor-pointer gap-3 border-b border-gray-100 px-4 py-2.5 transition ${isSelected
                                                        ? "bg-orange-50"
                                                        : "bg-white hover:bg-gray-50"
                                                        }`}
                                                >
                                                    {/* selection / unread bar */}
                                                    <span
                                                        className={`absolute inset-y-0 left-0 w-[3px] ${isSelected
                                                            ? "bg-[#EA580C]"
                                                            : isUnread
                                                                ? "bg-orange-300"
                                                                : "bg-transparent"
                                                            }`}
                                                    />

                                                    <label
                                                        onClick={(e) => e.stopPropagation()}
                                                        className="mt-2.5 flex shrink-0 cursor-pointer items-center"
                                                        aria-label={`Select ${item.title}`}
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={isChecked}
                                                            onChange={(e) =>
                                                                toggleSelectOne(item._id, e)
                                                            }
                                                            className="h-3.5 w-3.5 rounded accent-[#EA580C]"
                                                        />
                                                    </label>

                                                    <div
                                                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${avatarTone}`}
                                                    >
                                                        {getInitials(peer, "TD")}
                                                    </div>

                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex items-baseline justify-between gap-2">
                                                            <p
                                                                className={`truncate text-[13px] ${isUnread
                                                                    ? "font-bold text-gray-950"
                                                                    : "font-medium text-gray-800"
                                                                    }`}
                                                            >
                                                                {box === "sent"
                                                                    ? `To: ${peerName}`
                                                                    : peerName}
                                                            </p>
                                                            <span
                                                                className={`shrink-0 text-[11px] ${isUnread
                                                                    ? "font-semibold text-[#EA580C]"
                                                                    : "text-gray-500"
                                                                    }`}
                                                            >
                                                                {formatListTime(item.createdAt)}
                                                            </span>
                                                        </div>

                                                        <p
                                                            className={`truncate text-[13px] ${isUnread
                                                                ? "font-semibold text-[#C2410C]"
                                                                : "text-gray-700"
                                                                }`}
                                                        >
                                                            {item.title}
                                                        </p>

                                                        <div className="flex items-center gap-2">
                                                            <p className="min-w-0 flex-1 truncate text-xs text-gray-500">
                                                                {item.message}
                                                            </p>

                                                            {isUnread && !isBinFolder && (
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        markSingleAsRead(item);
                                                                    }}
                                                                    className="shrink-0 rounded p-1 text-gray-400 opacity-0 transition hover:bg-orange-100 hover:text-[#EA580C] group-hover:opacity-100"
                                                                    title="Mark as read"
                                                                    aria-label="Mark as read"
                                                                >
                                                                    <Check size={13} />
                                                                </button>
                                                            )}
                                                            {isBinFolder && (
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) =>
                                                                        handleRecoverNotification(
                                                                            item,
                                                                            e
                                                                        )
                                                                    }
                                                                    disabled={recoveringId === item._id}
                                                                    className="shrink-0 rounded p-1 text-gray-400 opacity-0 transition hover:bg-emerald-50 hover:text-emerald-600 group-hover:opacity-100 disabled:opacity-50"
                                                                    title="Recover message"
                                                                    aria-label="Recover message"
                                                                >
                                                                    {recoveringId === item._id ? (
                                                                        <Loader2
                                                                            size={13}
                                                                            className="animate-spin"
                                                                        />
                                                                    ) : (
                                                                        <RotateCcw size={13} />
                                                                    )}
                                                                </button>
                                                            )}
                                                            <button
                                                                type="button"
                                                                onClick={(e) =>
                                                                    handleDeleteNotification(
                                                                        item,
                                                                        e,
                                                                        { permanent: isBinFolder }
                                                                    )
                                                                }
                                                                disabled={deletingId === item._id}
                                                                className="shrink-0 rounded p-1 text-gray-400 opacity-0 transition hover:bg-red-50 hover:text-red-600 group-hover:opacity-100 disabled:opacity-50"
                                                                title={
                                                                    isBinFolder
                                                                        ? "Delete permanently"
                                                                        : "Move to Bin"
                                                                }
                                                                aria-label={
                                                                    isBinFolder
                                                                        ? "Delete permanently"
                                                                        : "Move to Bin"
                                                                }
                                                            >
                                                                {deletingId === item._id ? (
                                                                    <Loader2
                                                                        size={13}
                                                                        className="animate-spin"
                                                                    />
                                                                ) : (
                                                                    <Trash2 size={13} />
                                                                )}
                                                            </button>
                                                        </div>

                                                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                                            <span
                                                                className={`inline-flex rounded border px-1.5 py-0.5 text-[10px] font-semibold ${meta.badgeCls}`}
                                                            >
                                                                {meta.label}
                                                            </span>
                                                            {(item.deliveryRole === "cc" ||
                                                                item.metadata?.deliveryRole === "cc") && (
                                                                <span className="inline-flex rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                                                                    CC
                                                                </span>
                                                            )}
                                                            {box === "sent" &&
                                                                Array.isArray(item.metadata?.cc) &&
                                                                item.metadata.cc.length > 0 && (
                                                                    <span className="inline-flex rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                                                                        Cc: +{item.metadata.cc.length}
                                                                    </span>
                                                                )}
                                                            {item.metadata?.domain && (
                                                                <span className="inline-flex max-w-full items-center gap-1 truncate rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-600">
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
                                ))
                            )}

                            {!loading && notifications.length > 0 && (
                                <div className="flex items-center justify-center gap-2 px-4 py-5 text-[11px] text-gray-400">
                                    {loadingMore ? (
                                        <>
                                            <Loader2
                                                size={13}
                                                className="animate-spin text-[#EA580C]"
                                            />
                                            Loading more...
                                        </>
                                    ) : hasMore ? (
                                        <button
                                            type="button"
                                            onClick={loadMore}
                                            className="font-semibold text-[#EA580C] hover:underline"
                                        >
                                            Load more
                                        </button>
                                    ) : (
                                        "You're all caught up"
                                    )}
                                </div>
                            )}
                        </div>

                        {/* list resize handle */}
                        <div
                            onPointerDown={(e) => startPaneResize(e, "list")}
                            onDoubleClick={() => setListWidth(DEFAULT_LIST_W)}
                            title="Drag to resize, double-click to reset"
                            className="group absolute right-0 top-0 z-20 hidden h-full w-2 translate-x-1/2 cursor-col-resize touch-none md:block"
                        >
                            <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-transparent transition group-hover:w-[3px] group-hover:bg-orange-400 group-active:w-[3px] group-active:bg-[#EA580C]" />
                        </div>
                    </section>

                    {/* READING PANE */}
                    <main
                        className={`min-h-0 min-w-0 flex-1 flex-col bg-white md:min-w-[300px] ${mobileShowReading ? "flex" : "hidden md:flex"
                            }`}
                    >
                        {!selectedItem ? (
                            <div className="flex flex-1 flex-col items-center justify-center bg-[#FAFAF9] px-6 text-center">
                                <BrandLogo size={64} className="opacity-70" />
                                <h3 className="mt-5 text-base font-semibold text-gray-800">
                                    Select an item to read
                                </h3>
                                <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-gray-500">
                                    Nothing is selected. Choose a message from the list to
                                    read it here.
                                </p>
                            </div>
                        ) : (
                            <div className="flex flex-1 flex-col overflow-y-auto">
                                {/* COMMAND BAR */}
                                <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 bg-white px-4 py-2">
                                    <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            onClick={() => setMobileShowReading(false)}
                                            className="mr-1 inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-semibold text-gray-700 hover:bg-gray-100 md:hidden"
                                        >
                                            <ArrowLeft size={14} />
                                            Back
                                        </button>

                                        {selectedCanReply && (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => openReply(false)}
                                                    className="inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-semibold text-gray-800 transition hover:bg-orange-50 hover:text-[#EA580C]"
                                                >
                                                    <Reply size={15} className="text-[#EA580C]" />
                                                    Reply
                                                </button>
                                                {selectedHasCc && (
                                                    <button
                                                        type="button"
                                                        onClick={() => openReply(true)}
                                                        className="inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-semibold text-gray-800 transition hover:bg-orange-50 hover:text-[#EA580C]"
                                                    >
                                                        <Reply size={15} className="text-[#EA580C]" />
                                                        Reply all
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        openComposeModal(selectedItem, {
                                                            replyAll: selectedHasCc,
                                                        })
                                                    }
                                                    className="hidden h-8 items-center gap-1.5 rounded-md px-3 text-xs font-semibold text-gray-800 transition hover:bg-gray-100 sm:inline-flex"
                                                >
                                                    <PenSquare size={14} className="text-gray-500" />
                                                    Pop out
                                                </button>
                                            </>
                                        )}

                                        {box === "inbox" && !selectedItem.readAt && (
                                            <button
                                                type="button"
                                                onClick={() => markSingleAsRead(selectedItem)}
                                                className="inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-semibold text-gray-800 transition hover:bg-gray-100"
                                            >
                                                <Check size={14} className="text-gray-500" />
                                                Mark as read
                                            </button>
                                        )}

                                        {isBinFolder && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleRecoverNotification(selectedItem)
                                                }
                                                disabled={recoveringId === selectedItem._id}
                                                className="inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-50"
                                            >
                                                {recoveringId === selectedItem._id ? (
                                                    <Loader2 size={14} className="animate-spin" />
                                                ) : (
                                                    <RotateCcw size={14} />
                                                )}
                                                Recover
                                            </button>
                                        )}

                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleDeleteNotification(selectedItem, null, {
                                                    permanent: isBinFolder,
                                                })
                                            }
                                            disabled={deletingId === selectedItem._id}
                                            className="inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                                        >
                                            {deletingId === selectedItem._id ? (
                                                <Loader2 size={14} className="animate-spin" />
                                            ) : (
                                                <Trash2 size={14} />
                                            )}
                                            {isBinFolder ? "Delete permanently" : "Move to Bin"}
                                        </button>
                                    </div>

                                    <span
                                        className={`inline-flex items-center rounded border px-2 py-0.5 text-[10px] font-semibold ${(TYPE_META[selectedItem.type] || {}).badgeCls ||
                                            "bg-gray-100 text-gray-700 border-gray-200"
                                            }`}
                                    >
                                        {(TYPE_META[selectedItem.type] || {}).label ||
                                            selectedItem.type}
                                    </span>
                                </div>

                                {/* MESSAGE */}
                                <div className="mx-auto w-full max-w-4xl px-5 py-6 sm:px-8">
                                    <h2 className="text-xl font-semibold leading-snug text-gray-950 sm:text-[22px]">
                                        {selectedItem.title}
                                    </h2>

                                    {/* SENDER */}
                                    <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
                                        <div className="flex min-w-0 items-start gap-3">
                                            <div
                                                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${getAvatarTone(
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
                                                    <p className="text-sm font-semibold text-gray-950">
                                                        {selectedItem.senderId
                                                            ? selectedItem.senderId.name ||
                                                            selectedItem.senderId.username ||
                                                            selectedItem.senderId.email
                                                            : "TANDAVV Platform System"}
                                                    </p>
                                                    {selectedItem.senderId && (
                                                        <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold text-gray-600">
                                                            {formatRoleBadge(selectedItem.senderId)}
                                                        </span>
                                                    )}
                                                </div>

                                                {selectedItem.senderId?.email && (
                                                    <p className="break-all text-xs text-gray-500">
                                                        {selectedItem.senderId.email}
                                                    </p>
                                                )}

                                                {(selectedItem.userId || selectedItem.metadata?.recipientEmail) && (
                                                    <p className="mt-0.5 text-xs text-gray-500">
                                                        To:{" "}
                                                        <span className="font-medium text-gray-700">
                                                            {(selectedItem.deliveryRole === "cc" ||
                                                                selectedItem.metadata?.deliveryRole === "cc") &&
                                                            selectedItem.metadata?.recipientEmail
                                                                ? selectedItem.metadata.recipientName ||
                                                                  selectedItem.metadata.recipientEmail
                                                                : selectedItem.userId?.name ||
                                                                  selectedItem.userId?.username ||
                                                                  selectedItem.userId?.email}
                                                        </span>
                                                        {(selectedItem.deliveryRole === "cc" ||
                                                            selectedItem.metadata?.deliveryRole === "cc") &&
                                                        selectedItem.metadata?.recipientEmail
                                                            ? ` (${selectedItem.metadata.recipientEmail})`
                                                            : selectedItem.userId?.email
                                                                ? ` (${selectedItem.userId.email})`
                                                                : ""}
                                                    </p>
                                                )}

                                                {selectedCcList.length > 0 && (
                                                    <p className="mt-0.5 text-xs text-gray-500">
                                                        Cc:{" "}
                                                        <span className="font-medium text-gray-700">
                                                            {selectedCcList
                                                                .map((c) =>
                                                                    c.email
                                                                        ? `${c.name || c.username || c.email} (${c.email})`
                                                                        : c.name || c.username
                                                                )
                                                                .filter(Boolean)
                                                                .join(", ")}
                                                        </span>
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        <p className="text-xs text-gray-500">
                                            {formatFullTimestamp(selectedItem.createdAt)}
                                        </p>
                                    </div>

                                    {/* CONTEXT CHIPS */}
                                    {(selectedItem.metadata?.domain ||
                                        selectedItem.storeId?.storeName) && (
                                            <div className="mt-4 flex flex-wrap gap-2">
                                                {selectedItem.metadata?.domain &&
                                                    (portalsEnabled ? (
                                                        <a
                                                            href={domainExternalUrl}
                                                            className="inline-flex items-center gap-1.5 rounded-md border border-orange-200 bg-orange-50 px-2.5 py-1.5 text-xs font-semibold text-[#C2410C] transition hover:bg-orange-100"
                                                        >
                                                            <Globe size={13} />
                                                            {selectedItem.metadata.domain}
                                                        </a>
                                                    ) : (
                                                        <Link
                                                            to={domainTargetPath}
                                                            className="inline-flex items-center gap-1.5 rounded-md border border-orange-200 bg-orange-50 px-2.5 py-1.5 text-xs font-semibold text-[#C2410C] transition hover:bg-orange-100"
                                                        >
                                                            <Globe size={13} />
                                                            {selectedItem.metadata.domain}
                                                        </Link>
                                                    ))}

                                                {selectedItem.storeId?.storeName && (
                                                    <span className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs font-medium text-gray-700">
                                                        <ShieldCheck size={13} />
                                                        Store: {selectedItem.storeId.storeName}
                                                    </span>
                                                )}
                                            </div>
                                        )}

                                    <hr className="my-5 border-gray-200" />

                                    {/* BODY */}
                                    <div className="min-h-[160px] whitespace-pre-line break-words text-sm leading-7 text-gray-800">
                                        {selectedItem.message}
                                    </div>

                                    <div className="mt-6 flex items-center gap-1.5 border-t border-gray-100 pt-3 text-[11px] text-gray-400">
                                        <ShieldCheck size={12} />
                                        TANDAVV Internal Mail
                                    </div>

                                    {/* QUICK REPLY */}
                                    {selectedCanReply && !inlineReplyOpen && (
                                        <div className="mt-5 flex flex-wrap gap-2">
                                            <button
                                                type="button"
                                                onClick={() => openReply(false)}
                                                className="inline-flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-800 transition hover:border-[#EA580C] hover:bg-orange-50 hover:text-[#EA580C]"
                                            >
                                                <Reply size={14} />
                                                Reply
                                            </button>
                                            {selectedHasCc && (
                                                <button
                                                    type="button"
                                                    onClick={() => openReply(true)}
                                                    className="inline-flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-800 transition hover:border-[#EA580C] hover:bg-orange-50 hover:text-[#EA580C]"
                                                >
                                                    <Reply size={14} />
                                                    Reply all
                                                </button>
                                            )}
                                        </div>
                                    )}

                                    {/* INLINE REPLY EDITOR */}
                                    {inlineReplyOpen && selectedCanReply && (
                                        <form
                                            onSubmit={handleSendInlineReply}
                                            className="mt-5 overflow-hidden rounded-lg border border-gray-300 bg-white shadow-sm focus-within:border-[#EA580C]"
                                        >
                                            <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-4 py-2">
                                                <div className="min-w-0 space-y-0.5 text-xs text-gray-700">
                                                    <div className="flex items-center gap-2">
                                                        <Reply size={14} className="shrink-0 text-[#EA580C]" />
                                                        <span className="font-semibold">To:</span>
                                                        <span className="truncate">
                                                            {selectedItem.senderId.name ||
                                                                selectedItem.senderId.email}
                                                        </span>
                                                    </div>
                                                    {inlineReplyAll && getReplyAllCcUsers(selectedItem).length > 0 && (
                                                        <div className="flex items-center gap-2 pl-5 text-[11px] text-gray-500">
                                                            <span className="font-semibold">Cc:</span>
                                                            <span className="truncate">
                                                                {getReplyAllCcUsers(selectedItem)
                                                                    .map((u) => u.name || u.email)
                                                                    .join(", ")}
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => setInlineReplyOpen(false)}
                                                    className="rounded p-1 text-gray-500 transition hover:bg-gray-200"
                                                    aria-label="Close reply"
                                                >
                                                    <X size={14} />
                                                </button>
                                            </div>

                                            <textarea
                                                rows={6}
                                                required
                                                maxLength={3000}
                                                value={inlineReplyMessage}
                                                onChange={(e) =>
                                                    setInlineReplyMessage(e.target.value)
                                                }
                                                placeholder="Write your reply..."
                                                className="w-full resize-y border-0 px-4 py-3 text-sm leading-relaxed text-gray-800 outline-none placeholder:text-gray-400 focus:ring-0"
                                            />

                                            {inlineReplyError && (
                                                <p className="px-4 pb-2 text-xs font-medium text-red-600">
                                                    {inlineReplyError}
                                                </p>
                                            )}

                                            <div className="flex items-center justify-between gap-3 border-t border-gray-200 bg-gray-50 px-4 py-2.5">
                                                <button
                                                    type="submit"
                                                    disabled={sendingInlineReply}
                                                    className="inline-flex items-center gap-2 rounded-md bg-[#EA580C] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-orange-700 disabled:opacity-60"
                                                >
                                                    {sendingInlineReply ? (
                                                        <Loader2 size={13} className="animate-spin" />
                                                    ) : (
                                                        <Send size={13} />
                                                    )}
                                                    Send
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setInlineReplyOpen(false)}
                                                    className="rounded-md px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-200"
                                                >
                                                    Discard
                                                </button>
                                            </div>
                                        </form>
                                    )}
                                </div>
                            </div>
                        )}
                    </main>
                </div>
            </div>

            {/* COMPOSE WINDOW (Gmail style) */}
            {showCompose && (
                <>
                    {composeMaximized && !composeMinimized && (
                        <div
                            className="fixed inset-0 z-40 bg-gray-950/40"
                            onClick={() => setComposeMaximized(false)}
                        />
                    )}

                    <div
                        style={{
                            "--cw": `${composeSize.w}px`,
                            "--ch": `${composeSize.h}px`,
                        }}
                        className={`fixed z-50 flex flex-col overflow-hidden border border-orange-200 bg-white shadow-[0_12px_40px_rgba(234,88,12,0.28)] sm:rounded-t-xl ${composeMaximized && !composeMinimized
                            ? "inset-0 sm:inset-x-[8%] sm:bottom-[6%] sm:top-[6%] sm:rounded-xl"
                            : composeMinimized
                                ? "bottom-0 right-0 w-full sm:right-6 sm:w-[300px]"
                                : "inset-0 sm:inset-auto sm:bottom-0 sm:right-6 sm:h-[var(--ch)] sm:max-h-[92vh] sm:w-[var(--cw)] sm:max-w-[calc(100vw-3rem)]"
                            }`}
                    >
                        {!composeMaximized && !composeMinimized && (
                            <>
                                <div
                                    onPointerDown={(e) => startComposeResize(e, "y")}
                                    className="absolute inset-x-3 top-0 z-20 hidden h-1.5 cursor-ns-resize touch-none sm:block"
                                />
                                <div
                                    onPointerDown={(e) => startComposeResize(e, "x")}
                                    className="absolute inset-y-3 left-0 z-20 hidden w-1.5 cursor-ew-resize touch-none sm:block"
                                />
                                <div
                                    onPointerDown={(e) => startComposeResize(e, "both")}
                                    title="Drag to resize"
                                    className="absolute left-0 top-0 z-30 hidden h-3.5 w-3.5 cursor-nwse-resize touch-none sm:block"
                                />
                            </>
                        )}
                        {/* TITLE BAR */}
                        <div
                            className="flex shrink-0 cursor-pointer items-center justify-between bg-[#EA580C] px-3 py-2 text-white"
                            onClick={() => composeMinimized && setComposeMinimized(false)}
                        >
                            <h2 className="min-w-0 truncate text-sm font-medium">
                                {composeMinimized && composeForm.subject.trim()
                                    ? composeForm.subject.trim()
                                    : composeForm.replyToNotificationId
                                        ? "Reply"
                                        : "New Message"}
                            </h2>

                            <div className="flex shrink-0 items-center gap-0.5">
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setComposeMinimized((v) => !v);
                                    }}
                                    className="rounded p-1.5 transition hover:bg-white/20"
                                    title="Minimize"
                                    aria-label="Minimize"
                                >
                                    <Minus size={15} />
                                </button>
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setComposeMinimized(false);
                                        setComposeMaximized((v) => !v);
                                    }}
                                    className="hidden rounded p-1.5 transition hover:bg-white/20 sm:block"
                                    title={composeMaximized ? "Exit full screen" : "Full screen"}
                                    aria-label="Toggle full screen"
                                >
                                    {composeMaximized ? (
                                        <Minimize2 size={14} />
                                    ) : (
                                        <Maximize2 size={14} />
                                    )}
                                </button>
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        closeCompose();
                                    }}
                                    className="rounded p-1.5 transition hover:bg-white/20"
                                    title="Close"
                                    aria-label="Close"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                        </div>

                        {/* FORM */}
                        <form
                            onSubmit={handleSendMail}
                            className={`min-h-0 flex-1 flex-col ${composeMinimized ? "hidden" : "flex"}`}
                        >
                            {/* TO */}
                            <div className="relative border-b border-orange-100">
                                <div className="flex items-center gap-2 px-4 py-1.5">
                                    <span className="w-14 shrink-0 text-sm text-gray-500">
                                        To
                                    </span>

                                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                                        {selectedRecipient ? (
                                            <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 py-0.5 pl-0.5 pr-2 text-xs text-gray-800">
                                                <span
                                                    className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-semibold ${getAvatarTone(
                                                        selectedRecipient.email ||
                                                        selectedRecipient.name
                                                    )}`}
                                                >
                                                    {getInitials(selectedRecipient, "TD")}
                                                </span>
                                                <span className="truncate font-medium">
                                                    {selectedRecipient.name ||
                                                        selectedRecipient.username ||
                                                        selectedRecipient.email}
                                                </span>
                                                {!composeForm.replyToNotificationId && (
                                                    <button
                                                        type="button"
                                                        onClick={clearRecipient}
                                                        className="rounded-full p-0.5 text-orange-600 hover:bg-orange-100"
                                                        aria-label="Remove recipient"
                                                    >
                                                        <X size={12} />
                                                    </button>
                                                )}
                                            </span>
                                        ) : (
                                            <input
                                                type="text"
                                                value={composeForm.recipientIdentifier}
                                                onChange={(e) => {
                                                    const v = e.target.value;
                                                    setRecipientSearch(v);
                                                    setComposeForm((prev) => ({
                                                        ...prev,
                                                        recipientId: "",
                                                        recipientIdentifier: v,
                                                    }));
                                                }}
                                                onFocus={() => {
                                                    setRecipientFocused(true);
                                                    setCcFocused(false);
                                                }}
                                                onBlur={() => setRecipientFocused(false)}
                                                placeholder="Recipients"
                                                autoComplete="off"
                                                className="h-8 min-w-[120px] flex-1 border-0 bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:ring-0"
                                            />
                                        )}
                                    </div>

                                    {!showCcField && (
                                        <button
                                            type="button"
                                            onClick={() => setShowCcField(true)}
                                            className="shrink-0 rounded px-2 py-1 text-xs font-semibold text-gray-500 transition hover:bg-orange-50 hover:text-[#EA580C]"
                                        >
                                            Cc
                                        </button>
                                    )}
                                </div>

                                {/* SUGGESTIONS */}
                                {recipientFocused &&
                                    !selectedRecipient &&
                                    recipientSearch.trim().length > 0 && (
                                    <div className="absolute inset-x-3 top-full z-20 mt-0.5 overflow-hidden rounded-lg border border-orange-200 bg-white shadow-xl">
                                        <div className="max-h-52 overflow-y-auto">
                                            {loadingRecipients ? (
                                                <div className="flex items-center justify-center gap-2 py-5 text-xs text-gray-500">
                                                    <Loader2 size={14} className="animate-spin" />
                                                    Loading accounts...
                                                </div>
                                            ) : recipients.length === 0 ? (
                                                <p className="px-4 py-5 text-center text-xs text-gray-500">
                                                    No registered accounts found.
                                                </p>
                                            ) : (
                                                recipients.map((u) => (
                                                    <button
                                                        key={u._id}
                                                        type="button"
                                                        onMouseDown={(e) => {
                                                            e.preventDefault();
                                                            handleSelectRecipient(u);
                                                            setRecipientFocused(false);
                                                        }}
                                                        className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left transition hover:bg-orange-50"
                                                    >
                                                        <div className="flex min-w-0 items-center gap-2.5">
                                                            <div
                                                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${getAvatarTone(
                                                                    u.email || u.name
                                                                )}`}
                                                            >
                                                                {getInitials(u, "TD")}
                                                            </div>
                                                            <div className="min-w-0">
                                                                <p className="truncate text-xs font-semibold text-gray-800">
                                                                    {u.name || u.username}
                                                                </p>
                                                                <p className="truncate text-[11px] text-gray-500">
                                                                    {u.email}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <span className="shrink-0 rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold text-gray-600">
                                                            {formatRoleBadge(u)}
                                                        </span>
                                                    </button>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* CC (CARBON COPY) */}
                            {showCcField && (
                                <div className="relative border-b border-orange-100">
                                    <div className="flex items-start gap-2 px-4 py-1.5">
                                        <span className="w-14 shrink-0 pt-1.5 text-sm text-gray-500">
                                            Cc
                                        </span>

                                        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                                            {ccRecipients.map((ccUser, idx) => {
                                                const keyVal = String(
                                                    ccUser._id || ccUser.identifier || idx
                                                );
                                                return (
                                                    <span
                                                        key={keyVal}
                                                        className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 py-0.5 pl-0.5 pr-2 text-xs text-gray-800"
                                                    >
                                                        <span
                                                            className={`flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-semibold ${getAvatarTone(
                                                                ccUser.email || ccUser.name
                                                            )}`}
                                                        >
                                                            {getInitials(ccUser, "CC")}
                                                        </span>
                                                        <span className="truncate font-medium">
                                                            {ccUser.name ||
                                                                ccUser.username ||
                                                                ccUser.email}
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() => removeCcRecipient(keyVal)}
                                                            className="rounded-full p-0.5 text-orange-600 hover:bg-orange-100"
                                                            aria-label="Remove CC recipient"
                                                        >
                                                            <X size={11} />
                                                        </button>
                                                    </span>
                                                );
                                            })}

                                            <input
                                                type="text"
                                                value={ccInput}
                                                onChange={(e) => {
                                                    const v = e.target.value;
                                                    setCcInput(v);
                                                    setCcSearch(v);
                                                }}
                                                onKeyDown={handleCcKeyDown}
                                                onFocus={() => {
                                                    setCcFocused(true);
                                                    setRecipientFocused(false);
                                                }}
                                                onBlur={() => setCcFocused(false)}
                                                placeholder={
                                                    ccRecipients.length > 0
                                                        ? "Add more..."
                                                        : "Add Cc recipients (TANDAVV accounts)"
                                                }
                                                autoComplete="off"
                                                className="h-8 min-w-[140px] flex-1 border-0 bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:ring-0"
                                            />
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setCcRecipients([]);
                                                setCcInput("");
                                                setCcSearch("");
                                                setShowCcField(false);
                                            }}
                                            className="mt-1 shrink-0 rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                                            title="Clear Cc"
                                            aria-label="Clear Cc"
                                        >
                                            <X size={13} />
                                        </button>
                                    </div>

                                    {ccFocused && ccInput.trim().length > 0 && (
                                        <div className="absolute inset-x-3 top-full z-20 mt-0.5 overflow-hidden rounded-lg border border-orange-200 bg-white shadow-xl">
                                            <div className="max-h-52 overflow-y-auto">
                                                {loadingRecipients ? (
                                                    <div className="flex items-center justify-center gap-2 py-5 text-xs text-gray-500">
                                                        <Loader2 size={14} className="animate-spin" />
                                                        Loading accounts...
                                                    </div>
                                                ) : (
                                                    recipients
                                                        .filter((u) => {
                                                            const uid = String(u._id);
                                                            if (
                                                                selectedRecipient?._id &&
                                                                uid === String(selectedRecipient._id)
                                                            ) {
                                                                return false;
                                                            }
                                                            return !ccRecipients.some(
                                                                (c) => c._id && String(c._id) === uid
                                                            );
                                                        })
                                                        .map((u) => (
                                                            <button
                                                                key={u._id}
                                                                type="button"
                                                                onMouseDown={(e) => {
                                                                    e.preventDefault();
                                                                    addCcRecipient(u);
                                                                }}
                                                                className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left transition hover:bg-orange-50"
                                                            >
                                                                <div className="flex min-w-0 items-center gap-2.5">
                                                                    <div
                                                                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${getAvatarTone(
                                                                            u.email || u.name
                                                                        )}`}
                                                                    >
                                                                        {getInitials(u, "TD")}
                                                                    </div>
                                                                    <div className="min-w-0">
                                                                        <p className="truncate text-xs font-semibold text-gray-800">
                                                                            {u.name || u.username}
                                                                        </p>
                                                                        <p className="truncate text-[11px] text-gray-500">
                                                                            {u.email}
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                                <span className="shrink-0 rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold text-gray-600">
                                                                    {formatRoleBadge(u)}
                                                                </span>
                                                            </button>
                                                        ))
                                                )}
                                                {!loadingRecipients &&
                                                    recipients.filter((u) => {
                                                        const uid = String(u._id);
                                                        if (
                                                            selectedRecipient?._id &&
                                                            uid === String(selectedRecipient._id)
                                                        ) {
                                                            return false;
                                                        }
                                                        return !ccRecipients.some(
                                                            (c) => c._id && String(c._id) === uid
                                                        );
                                                    }).length === 0 && (
                                                        <p className="px-4 py-5 text-center text-xs text-gray-500">
                                                            No more matching TANDAVV accounts.
                                                        </p>
                                                    )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* ADMIN CATEGORY */}
                            {mode === "admin" &&
                                canManageAdminNotices &&
                                !composeForm.replyToNotificationId && (
                                    <div className="flex items-center gap-2 border-b border-orange-100 px-4 py-1.5">
                                        <span className="w-14 shrink-0 text-sm text-gray-500">
                                            Type
                                        </span>
                                        <select
                                            value={composeForm.type}
                                            onChange={(e) =>
                                                setComposeForm((prev) => ({
                                                    ...prev,
                                                    type: e.target.value,
                                                }))
                                            }
                                            className="h-8 flex-1 border-0 bg-transparent text-sm text-gray-900 outline-none focus:ring-0"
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

                            {/* SUBJECT */}
                            <div className="border-b border-orange-100 px-4 py-1.5">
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
                                    placeholder="Subject"
                                    className="h-8 w-full border-0 bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:ring-0"
                                />
                            </div>

                            {/* BODY */}
                            <textarea
                                required
                                maxLength={3000}
                                value={composeForm.message}
                                onChange={(e) =>
                                    setComposeForm((prev) => ({
                                        ...prev,
                                        message: e.target.value,
                                    }))
                                }
                                className="min-h-[160px] w-full flex-1 resize-none border-0 bg-transparent px-4 py-3 text-sm leading-relaxed text-gray-900 outline-none focus:ring-0"
                                aria-label="Message body"
                            />

                            {composeError && (
                                <div className="mx-4 mb-2 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                                    <AlertCircle size={14} className="mt-0.5 shrink-0" />
                                    {composeError}
                                </div>
                            )}

                            {/* BOTTOM BAR */}
                            <div className="flex shrink-0 items-center justify-between gap-3 border-t border-orange-100 bg-orange-50/40 px-3 py-2.5">
                                <div className="flex items-center gap-3">
                                    <button
                                        type="submit"
                                        disabled={sending}
                                        className="inline-flex h-9 items-center gap-2 rounded-full bg-[#EA580C] px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700 hover:shadow disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {sending ? (
                                            <Loader2 size={14} className="animate-spin" />
                                        ) : (
                                            <Send size={14} />
                                        )}
                                        Send
                                    </button>

                                    <span className="hidden items-center gap-1.5 text-[11px] text-gray-400 sm:inline-flex">
                                        <ShieldCheck size={12} />
                                        Internal delivery
                                    </span>
                                </div>

                                <div className="flex items-center gap-2">
                                    <span className="text-[11px] text-gray-400">
                                        {composeForm.message.length}/3000
                                    </span>
                                    <button
                                        type="button"
                                        onClick={closeCompose}
                                        className="rounded-full p-2 text-gray-500 transition hover:bg-orange-50 hover:text-[#EA580C]"
                                        title="Discard draft"
                                        aria-label="Discard draft"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>
                        </form>
                    </div>
                </>
            )}
        </div>
    );
}
