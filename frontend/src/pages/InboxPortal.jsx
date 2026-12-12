// src/pages/InboxPortal.jsx

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, LogOut, Mail, ShieldCheck } from "lucide-react";
import InternalInbox from "../components/Notifications/InternalInbox";
import { apiFetch, clearSession, getStoredUser } from "../utils/api";
import { buildPortalUrl } from "../utils/portalHost";

export default function InboxPortal() {
    const navigate = useNavigate();
    const currentUser = getStoredUser();

    const [loggingOut, setLoggingOut] = useState(false);

    const role = currentUser?.role || "user";
    const isAdmin = role === "superadmin" || role === "subadmin";
    const isSuperAdmin = role === "superadmin";
    const permissions = Array.isArray(currentUser?.permissions)
        ? currentUser.permissions
        : [];
    const canManageNotifications =
        isSuperAdmin || permissions.includes("Manage Notifications");

    const dashboardUrl = buildPortalUrl(isAdmin ? "admin" : "dashboard", "/");
    const roleLabel = isSuperAdmin
        ? "Super Admin"
        : role === "subadmin"
        ? currentUser?.adminTitle || "Sub Admin"
        : "Merchant";

    const handleLogout = async () => {
        if (loggingOut) return;
        setLoggingOut(true);
        try {
            await apiFetch("/auth/logout", { method: "POST" });
        } catch {
            // Clear local session regardless
        } finally {
            clearSession();
            navigate("/login", { replace: true });
        }
    };

    return (
        <div className="flex min-h-screen w-full flex-col bg-[#F3F2F1] text-gray-900">
            {/* Top Portal Bar */}
            <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-gray-200 bg-white px-4 shadow-2xs sm:px-6">
                <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EA580C] text-white shadow-xs">
                        <Mail size={18} />
                    </div>

                    <div>
                        <div className="flex items-center gap-2">
                            <span className="text-base font-bold tracking-tight text-gray-950">
                                TANDAVV Inbox
                            </span>
                            <span className="hidden items-center gap-1 rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-[#EA580C] sm:inline-flex">
                                <ShieldCheck size={11} />
                                Internal Mail Portal
                            </span>
                        </div>
                        <p className="hidden text-[11px] text-gray-500 sm:block">
                            {currentUser?.email || "TANDAVV System Account"}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 sm:gap-3">
                    <span className="hidden rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs font-semibold text-gray-700 md:inline-block">
                        {currentUser?.name || currentUser?.username || "Account"} • {roleLabel}
                    </span>

                    <a
                        href={dashboardUrl}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50"
                    >
                        <ArrowLeft size={14} />
                        <span>{isAdmin ? "Admin Dashboard" : "Dashboard"}</span>
                    </a>

                    <button
                        type="button"
                        onClick={handleLogout}
                        disabled={loggingOut}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50/70 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                    >
                        <LogOut size={14} />
                        <span className="hidden sm:inline">
                            {loggingOut ? "Signing out..." : "Logout"}
                        </span>
                    </button>
                </div>
            </header>

            <main className="flex flex-1 w-full flex-col p-0">
                <InternalInbox
                    mode={isAdmin ? "admin" : "business"}
                    currentUser={currentUser}
                    canManageAdminNotices={canManageNotifications}
                    hideRibbonDashboardLink
                    fullViewport
                />
            </main>
        </div>
    );
}
