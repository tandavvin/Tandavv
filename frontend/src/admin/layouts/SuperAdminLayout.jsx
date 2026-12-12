// /admin/layouts/SuperAdminLayout.jsx

import { Outlet, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";

import AdminSidebar from "../components/AdminSidebar";
import AdminHeader from "../components/AdminHeader";
import { apiFetch, getStoredUser, saveSession } from "../../utils/api";

const SuperAdminLayout = () => {
    const location = useLocation();
    const isInboxRoute = location.pathname.startsWith("/admin/notifications");

    const [isDesktop, setIsDesktop] = useState(() =>
        typeof window !== "undefined" ? window.innerWidth >= 1024 : true
    );
    const [sidebarOverride, setSidebarOverride] = useState(null);
    const [currentUser, setCurrentUser] = useState(() => getStoredUser());

    // Keep admin role & sub-admin permissions synced with backend
    useEffect(() => {
        let active = true;

        apiFetch("/auth/me")
            .then((data) => {
                if (active && data?.user) {
                    saveSession(data.user);
                    setCurrentUser(data.user);
                }
            })
            .catch(() => {
                // Auth guard in RequireAuth handles invalid sessions
            });

        return () => {
            active = false;
        };
    }, []);

    // Track desktop breakpoint; inbox routes automatically keep sidebar closed by default
    useEffect(() => {
        const handleResize = () => {
            setIsDesktop(window.innerWidth >= 1024);
        };

        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    const sidebarOpen =
        sidebarOverride?.path === location.pathname
            ? sidebarOverride.open
            : isDesktop && !isInboxRoute;

    const setSidebarForRoute = (nextOpen) => {
        setSidebarOverride({ path: location.pathname, open: nextOpen });
    };

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Overlay on mobile or when manually opened on Notification Inbox */}
            {sidebarOpen && (
                <div
                    className={`fixed inset-0 z-40 bg-black/40 ${
                        isInboxRoute ? "" : "lg:hidden"
                    }`}
                    onClick={() => setSidebarForRoute(false)}
                />
            )}

            {/* Sidebar */}
            <div
                className={`fixed left-0 top-0 z-50 h-screen w-64 transition-transform duration-300 ${
                    sidebarOpen ? "translate-x-0" : "-translate-x-full"
                }`}
            >
                <AdminSidebar
                    currentUser={currentUser}
                    onClose={() => setSidebarForRoute(false)}
                    onNavigate={() => {
                        if (window.innerWidth < 1024 || isInboxRoute) {
                            setSidebarForRoute(false);
                        }
                    }}
                />
            </div>

            {/* Main Content */}
            <div
                className={`flex min-h-screen flex-col transition-all duration-300 ${
                    !isInboxRoute && sidebarOpen ? "lg:ml-64" : "ml-0"
                }`}
            >
                <AdminHeader
                    currentUser={currentUser}
                    onToggleSidebar={() => setSidebarForRoute(!sidebarOpen)}
                />

                <main
                    className={`flex-1 ${
                        isInboxRoute ? "p-2 sm:p-4" : "p-5 sm:p-6 lg:p-8"
                    }`}
                >
                    <Outlet context={{ currentUser }} />
                </main>
            </div>
        </div>
    );
};

export default SuperAdminLayout;
