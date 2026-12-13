import { useState } from "react";
import { useNavigate, useLocation, Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";
import { apiFetch, clearSession } from "../../utils/api";
import { redirectAfterLogout } from "../../utils/portalHost";

export default function DashboardLayout({ children }) {
    const location = useLocation();
    const isInboxRoute = location.pathname.startsWith("/dashboard/notifications");

    const [sidebarOverride, setSidebarOverride] = useState(null);
    const [loggingOut, setLoggingOut] = useState(false);

    const navigate = useNavigate();

    const sidebarOpen =
        sidebarOverride?.path === location.pathname
            ? sidebarOverride.open
            : false;

    const setSidebarForRoute = (nextOpen) => {
        setSidebarOverride({ path: location.pathname, open: nextOpen });
    };

    const logout = async () => {
        if (loggingOut) return;

        setLoggingOut(true);

        try {
            await apiFetch("/auth/logout", {
                method: "POST",
                auth: false,
            });
        } catch (error) {
            console.error("Logout error:", error);
        } finally {
            clearSession();
            redirectAfterLogout(navigate, "/login");
        }
    };

    return (
        <div className="min-h-screen bg-[#FAFAFA] text-[#171717]">
            <Sidebar
                open={sidebarOpen}
                collapsible={isInboxRoute}
                onClose={() => setSidebarForRoute(false)}
                onLogout={logout}
            />

            <div className={isInboxRoute ? "min-h-screen" : "min-h-screen lg:pl-64"}>
                <Header
                    showMenuOnDesktop={isInboxRoute}
                    onMenu={() => setSidebarForRoute(!sidebarOpen)}
                />

                <main
                    className={
                        isInboxRoute
                            ? "w-full p-0"
                            : "mx-auto w-full max-w-[1600px] p-4 sm:p-6 lg:p-8"
                    }
                >
                    {children || <Outlet />}
                </main>
            </div>
        </div>
    );
}
