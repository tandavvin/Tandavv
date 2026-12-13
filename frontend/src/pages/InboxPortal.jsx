// src/pages/InboxPortal.jsx

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, LogOut, Search, ShieldCheck, X } from "lucide-react";
import InternalInbox, { BrandLogo } from "../components/Notifications/InternalInbox";
import { apiFetch, clearSession, getStoredUser } from "../utils/api";
import { buildPortalUrl, redirectAfterLogout } from "../utils/portalHost";

export default function InboxPortal() {
    const navigate = useNavigate();
    const currentUser = getStoredUser();

    const [loggingOut, setLoggingOut] = useState(false);
    const [search, setSearch] = useState("");

    const role = currentUser?.role || "user";
    const isAdmin = role === "superadmin" || role === "subadmin";
    const isSuperAdmin = role === "superadmin";
    const permissions = Array.isArray(currentUser?.permissions)
        ? currentUser.permissions
        : [];
    const canManageNotifications =
        isSuperAdmin || permissions.includes("Manage Notifications");
    const hasInboxAccess =
        isSuperAdmin ||
        (role === "subadmin"
            ? currentUser?.canUseInbox !== false &&
              permissions.includes("Use Tandavv Inbox")
            : currentUser?.canUseInbox !== false);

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
            // Local session still clears cleanly
        } finally {
            clearSession();
            redirectAfterLogout(navigate, "/login");
        }
    };

    const searchInput = (
        <div className="relative w-full">
            <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
            />
            <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search mail"
                aria-label="Search mail"
                className="h-10 w-full rounded-md border border-gray-200 bg-gray-100 pl-9 pr-9 text-sm text-gray-900 outline-none transition placeholder:text-gray-500 focus:border-[#EA580C] focus:bg-white focus:ring-2 focus:ring-orange-100"
            />
            {search && (
                <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-gray-400 transition hover:bg-gray-200 hover:text-gray-700"
                >
                    <X size={14} />
                </button>
            )}
        </div>
    );

    return (
        <div className="flex h-dvh w-full flex-col overflow-hidden bg-[#F8F8F7] text-[#171717]">
            {/* Portal Header */}
            <header className="relative z-30 shrink-0 border-b border-gray-200 bg-white shadow-sm">
                <div className="grid min-h-[68px] grid-cols-[auto_1fr_auto] items-center gap-3 px-3 sm:px-6 md:grid-cols-[auto_minmax(0,1fr)_auto] lg:px-8 xl:grid-cols-[1fr_minmax(0,40rem)_1fr]">
                    {/* Brand */}
                    <div className="flex min-w-0 items-center gap-3">
                        <BrandLogo size={38} />

                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[15px] font-bold tracking-tight text-[#171717] sm:text-base">
                                    TANDAVV Inbox
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Centered search (md and up) */}
                    <div className="mx-auto hidden w-full max-w-xl md:block xl:max-w-none">{searchInput}</div>

                    {/* Account Actions */}
                    <div className="col-start-3 flex shrink-0 items-center justify-end gap-2 sm:gap-3 md:col-start-auto">
                        <div className="hidden items-center gap-2.5 rounded-lg border border-gray-100 bg-gray-50 px-2.5 py-1.5 xl:flex">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-[#EA580C]">
                                {(currentUser?.name || currentUser?.username || "A")
                                    .trim()
                                    .charAt(0)
                                    .toUpperCase()}
                            </div>

                            <div className="max-w-[150px]">
                                <p className="truncate text-xs font-bold text-gray-800">
                                    {currentUser?.name || currentUser?.username || "Account"}
                                </p>
                                <p className="text-[10px] font-medium text-gray-500">
                                    {roleLabel}
                                </p>
                            </div>
                        </div>

                        <a
                            href={dashboardUrl}
                            className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-gray-200 bg-white px-2.5 text-xs font-semibold text-gray-700 transition-all hover:border-gray-300 hover:bg-gray-50 sm:px-3"
                        >
                            <ArrowLeft size={14} />
                            <span className="hidden lg:inline">
                                {isAdmin ? "Admin Dashboard" : "Dashboard"}
                            </span>
                            <span className="lg:hidden">Back</span>
                        </a>

                        <button
                            type="button"
                            onClick={handleLogout}
                            disabled={loggingOut}
                            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-red-100 bg-red-50 px-2.5 text-xs font-semibold text-red-600 transition-all hover:border-red-200 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50 sm:px-3"
                        >
                            <LogOut size={14} />
                            <span className="hidden sm:inline">
                                {loggingOut ? "Signing out..." : "Logout"}
                            </span>
                        </button>
                    </div>
                </div>

                {/* Search row for small screens */}
                <div className="border-t border-gray-100 px-3 pb-2.5 pt-2 md:hidden">
                    {searchInput}
                </div>
            </header>

            {/* Inbox Content */}
            <main className="flex min-h-0 w-full flex-1 flex-col p-0">
                {!hasInboxAccess ? (
                    <div className="flex flex-1 items-center justify-center p-6">
                        <div className="max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
                            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                                <ShieldCheck size={24} />
                            </div>
                            <h2 className="mt-4 text-lg font-bold text-gray-900">
                                TANDAVV Inbox Access Restricted
                            </h2>
                            <p className="mt-2 text-sm text-gray-500">
                                {role === "subadmin"
                                    ? 'Your Sub-Admin account does not currently have the "Use Tandavv Inbox" permission enabled.'
                                    : "Your account does not currently have permission to use TANDAVV Inbox."}
                            </p>
                            <a
                                href={dashboardUrl}
                                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700"
                            >
                                <ArrowLeft size={14} />
                                Return to Dashboard
                            </a>
                        </div>
                    </div>
                ) : (
                    <InternalInbox
                        mode={isAdmin ? "admin" : "business"}
                        currentUser={currentUser}
                        canManageAdminNotices={canManageNotifications}
                        hideRibbonDashboardLink
                        hideHeader
                        fullViewport
                        search={search}
                        onSearchChange={setSearch}
                    />
                )}
            </main>
        </div>
    );
}
