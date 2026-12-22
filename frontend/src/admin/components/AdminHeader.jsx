// /src/admin/components/AdminHeader.jsx

import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    Search,
    Bell,
    ChevronDown,
    User,
    Settings,
    LogOut,
    ShieldCheck,
    PanelLeft,
    Check,
    CheckCheck,
    X,
    Globe,
    Mail,
    Loader2,
} from "lucide-react";

import {
    apiFetch,
    clearSession,
    getStoredUser,
} from "../../utils/api";
import { subscribeToRealtimeEvents } from "../../utils/socket";
import {
    buildPortalUrl,
    isSubdomainPortalsEnabled,
    navigateToDestination,
    redirectAfterLogout,
} from "../../utils/portalHost";

const formatShortDate = (value) => {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const AdminHeader = ({ onToggleSidebar, currentUser: propUser }) => {
    const navigate = useNavigate();

    const [showProfile, setShowProfile] = useState(false);
    const [showNotifications, setShowNotifications] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState("");
    const [unreadCount, setUnreadCount] = useState(0);
    const [notifications, setNotifications] = useState([]);
    const [loadingNotifications, setLoadingNotifications] = useState(false);
    const [markingAll, setMarkingAll] = useState(false);

    const notifRef = useRef(null);
    const profileRef = useRef(null);

    // Get logged-in user
    const currentUser = propUser || getStoredUser();

    const isSuperAdmin = currentUser?.role === "superadmin";
    const permissions = Array.isArray(currentUser?.permissions)
        ? currentUser.permissions
        : [];
    const hasInboxAccess =
        isSuperAdmin ||
        (currentUser?.canUseInbox !== false &&
            permissions.includes("Use Tandavv Inbox"));

    const loadHeaderNotifications = ({ withSpinner = false } = {}) => {
        if (withSpinner) {
            setLoadingNotifications(true);
        }

        apiFetch("/notifications?box=inbox&limit=8")
            .then((res) => {
                setUnreadCount(Number(res?.unreadCount || 0));
                setNotifications(Array.isArray(res?.data) ? res.data : []);
            })
            .catch(() => {
                // Header indicator ignores transient polling failures
            })
            .finally(() => {
                if (withSpinner) {
                    setLoadingNotifications(false);
                }
            });
    };

    useEffect(() => {
        if (!hasInboxAccess) return undefined;

        let active = true;
        const fetchLatestNotifications = () => {
            apiFetch("/notifications?box=inbox&limit=8")
                .then((res) => {
                    if (!active) return;
                    setUnreadCount(Number(res?.unreadCount || 0));
                    setNotifications(Array.isArray(res?.data) ? res.data : []);
                })
                .catch(() => {
                    // Header indicator ignores transient fetch failures
                });
        };

        fetchLatestNotifications();

        const unsubscribe = subscribeToRealtimeEvents({
            onNotificationNew: fetchLatestNotifications,
            onInboxSync: fetchLatestNotifications,
        });

        return () => {
            active = false;
            unsubscribe();
        };
    }, [hasInboxAccess]);

    useEffect(() => {
        const handleOutside = (e) => {
            if (notifRef.current && !notifRef.current.contains(e.target)) {
                setShowNotifications(false);
            }
            if (profileRef.current && !profileRef.current.contains(e.target)) {
                setShowProfile(false);
            }
        };

        document.addEventListener("mousedown", handleOutside);
        return () => document.removeEventListener("mousedown", handleOutside);
    }, []);

    const handleMarkRead = async (notificationId) => {
        try {
            await apiFetch(`/notifications/${notificationId}/read`, {
                method: "PATCH",
            });
            setNotifications((prev) =>
                prev.map((item) =>
                    item._id === notificationId
                        ? { ...item, readAt: new Date().toISOString() }
                        : item
                )
            );
            setUnreadCount((prev) => Math.max(0, prev - 1));
        } catch {
            // Keep UI stable if mark-read fails
        }
    };

    const handleMarkAllRead = async () => {
        if (markingAll || unreadCount === 0) return;
        try {
            setMarkingAll(true);
            await apiFetch("/notifications/read-all", {
                method: "PATCH",
            });
            const nowIso = new Date().toISOString();
            setNotifications((prev) =>
                prev.map((item) => ({ ...item, readAt: item.readAt || nowIso }))
            );
            setUnreadCount(0);
        } catch {
            // Keep UI stable if mark-all fails
        } finally {
            setMarkingAll(false);
        }
    };

    const fullName = currentUser?.name || currentUser?.username || "Admin";

    const email = currentUser?.email || "";

    const roleLabel = isSuperAdmin
        ? "Super Admin"
        : currentUser?.adminTitle || "Sub Admin";

    // Generate initials dynamically
    const initials = fullName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word.charAt(0).toUpperCase())
        .join("");

    // Logout
    const handleLogout = async () => {
        if (loggingOut) return;

        setLoggingOut(true);
        setLogoutError("");

        try {
            await apiFetch("/auth/logout", {
                method: "POST",
            });

            clearSession();

            redirectAfterLogout(navigate, "/login");

        } catch (error) {
            setLogoutError(
                error.message || "Unable to logout. Please try again."
            );
        } finally {
            setLoggingOut(false);
        }
    };

    return (
        <header className="sticky top-0 z-30 h-20 min-h-20 bg-white border-b border-gray-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">

            {/* Left Section */}
            <div className="flex items-center gap-4 flex-1 min-w-0">

                {/* Sidebar Toggle */}
                <button
                    onClick={onToggleSidebar}
                    className="p-2 rounded-lg hover:bg-gray-100 text-gray-600 transition shrink-0"
                    aria-label="Toggle sidebar"
                >
                    <PanelLeft size={21} />
                </button>

                {/* Search */}
                <div className="relative w-full max-w-96">

                    <Search
                        size={19}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                        type="text"
                        placeholder="Search anything..."
                        className="w-full pl-11 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                    />

                </div>
            </div>

            {/* Right Section */}
            <div className="flex items-center gap-2 sm:gap-5 shrink-0">

                {/* Notifications Bell & Dropdown */}
                {hasInboxAccess && (
                <div className="relative" ref={notifRef}>
                    <button
                        type="button"
                        onClick={() => {
                            const nextOpen = !showNotifications;
                            setShowNotifications(nextOpen);
                            setShowProfile(false);
                            if (nextOpen) {
                                loadHeaderNotifications({ withSpinner: true });
                            }
                        }}
                        className="relative p-2.5 rounded-xl text-gray-500 hover:bg-gray-100 transition"
                        aria-label="Notifications"
                        title="Notifications & TANDAVV Inbox"
                    >
                        <Bell size={21} />

                        {unreadCount > 0 && (
                            <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-600 px-1 text-[10px] font-bold text-white border-2 border-white">
                                {unreadCount > 99 ? "99+" : unreadCount}
                            </span>
                        )}
                    </button>

                    {showNotifications && (
                        <div className="absolute right-0 top-14 z-50 w-[340px] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl sm:w-[400px]">
                            <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3.5">
                                <div>
                                    <h3 className="text-sm font-bold text-gray-900">
                                        Notifications & Domain Alerts
                                    </h3>
                                    <p className="text-xs text-gray-500">
                                        {unreadCount} unread item{unreadCount === 1 ? "" : "s"}
                                    </p>
                                </div>

                                <div className="flex items-center gap-1.5">
                                    {unreadCount > 0 && (
                                        <button
                                            type="button"
                                            onClick={handleMarkAllRead}
                                            disabled={markingAll}
                                            title="Mark all as read"
                                            className="rounded-lg p-1.5 text-gray-500 hover:bg-orange-50 hover:text-orange-600 disabled:opacity-50"
                                        >
                                            <CheckCheck size={17} />
                                        </button>
                                    )}

                                    <button
                                        type="button"
                                        onClick={() => setShowNotifications(false)}
                                        className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
                                        aria-label="Close notifications"
                                    >
                                        <X size={17} />
                                    </button>
                                </div>
                            </div>

                            <div className="max-h-[380px] overflow-y-auto divide-y divide-gray-100">
                                {loadingNotifications ? (
                                    <div className="flex items-center justify-center gap-2 py-10 text-xs text-gray-500">
                                        <Loader2 size={16} className="animate-spin text-orange-600" />
                                        Loading notifications...
                                    </div>
                                ) : notifications.length === 0 ? (
                                    <div className="px-5 py-10 text-center">
                                        <Bell size={28} className="mx-auto mb-2 text-gray-300" />
                                        <p className="text-sm font-medium text-gray-700">
                                            No notifications yet
                                        </p>
                                        <p className="mt-1 text-xs text-gray-400">
                                            Domain registrations and internal TANDAVV mail will appear here.
                                        </p>
                                    </div>
                                ) : (
                                    notifications.map((item) => {
                                        const isDomainAlert =
                                            item.type === "subdomain_requested" ||
                                            item.type === "domain_requested";
                                        const isMail = item.type === "internal_mail";

                                        return (
                                            <div
                                                key={item._id}
                                                className={`px-4 py-3.5 transition hover:bg-gray-50 ${
                                                    !item.readAt ? "bg-orange-50/40" : ""
                                                }`}
                                            >
                                                <div className="flex items-start gap-3">
                                                    <div
                                                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                                                            isDomainAlert
                                                                ? "bg-orange-100 text-orange-700"
                                                                : isMail
                                                                ? "bg-indigo-50 text-indigo-600"
                                                                : "bg-gray-100 text-gray-600"
                                                        }`}
                                                    >
                                                        {isDomainAlert ? (
                                                            <Globe size={15} />
                                                        ) : isMail ? (
                                                            <Mail size={15} />
                                                        ) : (
                                                            <Bell size={15} />
                                                        )}
                                                    </div>

                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex items-start justify-between gap-2">
                                                            <p className="text-xs font-semibold text-gray-900">
                                                                {item.title}
                                                            </p>
                                                            {!item.readAt && (
                                                                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-orange-600" />
                                                            )}
                                                        </div>

                                                        <p className="mt-1 text-xs leading-5 text-gray-600 line-clamp-2">
                                                            {item.message}
                                                        </p>

                                                        <div className="mt-1.5 flex items-center justify-between gap-2">
                                                            <span className="text-[11px] text-gray-400">
                                                                {formatShortDate(item.createdAt)}
                                                            </span>

                                                            {!item.readAt && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleMarkRead(item._id)
                                                                    }
                                                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-600 hover:underline"
                                                                >
                                                                    <Check size={12} />
                                                                    Mark read
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>

                            <div className="border-t border-gray-100 bg-gray-50/70 px-4 py-2.5">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowNotifications(false);
                                        if (isSubdomainPortalsEnabled()) {
                                            window.open(
                                                buildPortalUrl("inbox", "/"),
                                                "_blank",
                                                "noopener,noreferrer"
                                            );
                                            return;
                                        }
                                        navigateToDestination(
                                            navigate,
                                            "/admin/notifications",
                                            { replace: false }
                                        );
                                    }}
                                    className="w-full rounded-lg py-1.5 text-center text-xs font-semibold text-orange-600 hover:bg-orange-50"
                                >
                                    Open Notification Inbox & Compose Mail
                                </button>
                            </div>
                        </div>
                    )}
                </div>
                )}

                <div className="hidden sm:block h-9 w-px bg-gray-200" />

                {/* Profile */}
                <div className="relative" ref={profileRef}>

                    <button
                        onClick={() => {
                            setShowProfile((prev) => !prev);
                            setShowNotifications(false);
                            setLogoutError("");
                        }}
                        className="flex items-center gap-2 sm:gap-3 hover:bg-gray-50 p-2 rounded-xl transition"
                    >
                        {/* Profile Initials */}
                        <div className="w-10 h-10 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center font-bold shrink-0">
                            {initials}
                        </div>

                        <div className="hidden sm:block text-left max-w-40">
                            <p className="text-sm font-semibold text-gray-900 truncate">
                                {fullName}
                            </p>

                            <p className="text-xs text-gray-400 truncate">
                                {roleLabel}
                            </p>
                        </div>

                        <ChevronDown
                            size={17}
                            className={`text-gray-400 hidden sm:block transition-transform ${
                                showProfile ? "rotate-180" : ""
                            }`}
                        />
                    </button>

                    {/* Profile Dropdown */}
                    {showProfile && (
                        <div className="absolute right-0 top-14 w-64 bg-white border border-gray-200 rounded-xl shadow-lg p-2 z-50">

                            {/* User Information */}
                            <div className="px-3 py-3 border-b border-gray-100 mb-2">

                                <div className="flex items-center gap-3 mb-2">

                                    <div className="w-10 h-10 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center font-bold shrink-0">
                                        {initials}
                                    </div>

                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold text-gray-900 truncate">
                                            {fullName}
                                        </p>

                                        <p className="text-xs text-orange-600 font-medium">
                                            {roleLabel}
                                        </p>
                                    </div>

                                </div>

                                <p className="text-xs text-gray-400 truncate">
                                    {email}
                                </p>

                            </div>

                            {/* Profile Options */}
                            <button
                                onClick={() => setShowProfile(false)}
                                className="flex items-center gap-3 w-full p-2.5 text-sm text-gray-600 hover:bg-gray-50 rounded-lg"
                            >
                                <User size={17} />
                                My Profile
                            </button>

                            <button
                                onClick={() => setShowProfile(false)}
                                className="flex items-center gap-3 w-full p-2.5 text-sm text-gray-600 hover:bg-gray-50 rounded-lg"
                            >
                                <ShieldCheck size={17} />
                                Security
                            </button>

                            {isSuperAdmin && (
                                <button
                                    onClick={() => {
                                        setShowProfile(false);
                                        navigate("/admin/settings");
                                    }}
                                    className="flex items-center gap-3 w-full p-2.5 text-sm text-gray-600 hover:bg-gray-50 rounded-lg"
                                >
                                    <Settings size={17} />
                                    Settings
                                </button>
                            )}

                            {/* Logout */}
                            <div className="border-t border-gray-100 mt-2 pt-2">

                                {logoutError && (
                                    <p className="px-2 py-1 text-xs text-red-500">
                                        {logoutError}
                                    </p>
                                )}

                                <button
                                    onClick={handleLogout}
                                    disabled={loggingOut}
                                    className="flex items-center gap-3 w-full p-2.5 text-sm text-red-500 hover:bg-red-50 rounded-lg disabled:opacity-50"
                                >
                                    <LogOut size={17} />

                                    {loggingOut
                                        ? "Logging out..."
                                        : "Logout"}
                                </button>

                            </div>

                        </div>
                    )}

                </div>
            </div>
        </header>
    );
};

export default AdminHeader;
