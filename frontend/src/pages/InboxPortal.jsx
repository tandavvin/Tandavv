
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
        <div className="flex min-h-screen w-full flex-col bg-[#F8F8F7] text-[#171717]">

            {/* Portal Header */}
            <header className="sticky top-0 z-30 flex min-h-[68px] items-center justify-between border-b border-gray-200/80 bg-white/95 px-3 shadow-sm backdrop-blur-md sm:px-6 lg:px-8">

                {/* Brand */}
                <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EA580C] text-white shadow-sm shadow-orange-200">
                        <Mail size={19} strokeWidth={2.2} />
                    </div>

                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[15px] font-extrabold tracking-tight text-[#171717] sm:text-base">
                                TANDAVV Inbox
                            </span>

                            <span className="hidden items-center gap-1 rounded-full border border-orange-100 bg-orange-50 px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#EA580C] sm:inline-flex">
                                <ShieldCheck size={11} />
                                INTERNAL PORTAL
                            </span>
                        </div>

                        <p className="mt-0.5 max-w-[180px] truncate text-[11px] font-medium text-gray-500 sm:max-w-none">
                            {currentUser?.email || "TANDAVV System Account"}
                        </p>
                    </div>
                </div>

                {/* Account Actions */}
                <div className="flex shrink-0 items-center gap-2 sm:gap-3">

                    {/* Account Information */}
                    <div className="hidden items-center gap-2.5 rounded-xl border border-gray-100 bg-gray-50 px-3 py-2 md:flex">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-100 text-xs font-bold text-[#EA580C]">
                            {(currentUser?.name || currentUser?.username || "A")
                                .trim()
                                .charAt(0)
                                .toUpperCase()}
                        </div>

                        <div className="max-w-[170px]">
                            <p className="truncate text-xs font-bold text-gray-800">
                                {currentUser?.name || currentUser?.username || "Account"}
                            </p>
                            <p className="text-[10px] font-medium text-gray-500">
                                {roleLabel}
                            </p>
                        </div>
                    </div>

                    {/* Dashboard */}
                    <a
                        href={dashboardUrl}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 text-xs font-semibold text-gray-700 transition-all hover:border-gray-300 hover:bg-gray-50 sm:px-3"
                    >
                        <ArrowLeft size={14} />
                        <span className="hidden sm:inline">
                            {isAdmin ? "Admin Dashboard" : "Dashboard"}
                        </span>
                        <span className="sm:hidden">Back</span>
                    </a>

                    {/* Logout */}
                    <button
                        type="button"
                        onClick={handleLogout}
                        disabled={loggingOut}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-100 bg-red-50 px-2.5 text-xs font-semibold text-red-600 transition-all hover:border-red-200 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50 sm:px-3"
                    >
                        <LogOut size={14} />
                        <span className="hidden sm:inline">
                            {loggingOut ? "Signing out..." : "Logout"}
                        </span>
                    </button>
                </div>
            </header>

            {/* Inbox Content */}
            <main className="flex w-full flex-1 flex-col p-0">
                <InternalInbox
                    mode={isAdmin ? "admin" : "business"}
                    currentUser={currentUser}
                    canManageAdminNotices={canManageNotifications}
                    hideRibbonDashboardLink
                    hideHeader
                    fullViewport
                />
            </main>
        </div>
    );
}
