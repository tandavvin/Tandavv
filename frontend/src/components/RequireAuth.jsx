// components/RequireAuth.jsx

import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { apiFetch, saveSession } from "../utils/api";
import { buildPortalUrl, getHostType } from "../utils/portalHost";
import ExternalRedirect from "./ExternalRedirect";

function RequireAuth({ children, allowedRoles }) {
    const location = useLocation();

    const [user, setUser] = useState(null);
    const [checking, setChecking] = useState(true);

    useEffect(() => {
        let isActive = true;

        const handleLogout = () => {
            if (isActive) {
                setUser(null);
                setChecking(false);
            }
        };

        window.addEventListener("auth:logout", handleLogout);

        const checkAuthentication = async () => {
            try {
                const data = await apiFetch("/auth/me");

                if (isActive) {
                    if (data?.user) {
                        saveSession(data.user);
                    }
                    setUser(data.user || null);
                }
            } catch {
                if (isActive) {
                    setUser(null);
                }
            } finally {
                if (isActive) {
                    setChecking(false);
                }
            }
        };

        checkAuthentication();

        return () => {
            isActive = false;
            window.removeEventListener("auth:logout", handleLogout);
        };
    }, []);

    if (checking) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <p className="text-sm text-gray-500">
                    Checking authentication...
                </p>
            </div>
        );
    }

    if (!user) {
        const hostType = getHostType();
        if (hostType === "dashboard" || hostType === "admin" || hostType === "inbox") {
            const loginUrl = buildPortalUrl("main", "/login");
            if (typeof loginUrl === "string" && /^https?:\/\//i.test(loginUrl)) {
                return <ExternalRedirect to={loginUrl} />;
            }
        }
        return (
            <Navigate
                to="/login"
                replace
                state={{ from: location.pathname }}
            />
        );
    }

    if (
        allowedRoles &&
        !allowedRoles.includes(user.role || "user")
    ) {
        const hostType = getHostType();
        if (hostType === "admin") {
            return <ExternalRedirect to={buildPortalUrl("dashboard", "/")} />;
        }
        return <Navigate to="/dashboard" replace />;
    }

    return children;
}

export default RequireAuth;
