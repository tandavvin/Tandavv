// src/admin/components/RequireAdminPermission.jsx

import { ShieldAlert, ArrowLeft } from "lucide-react";
import { Link, useOutletContext } from "react-router-dom";
import { getStoredUser } from "../../utils/api";

export default function RequireAdminPermission({
    permission,
    superAdminOnly = false,
    children,
}) {
    const outletContext = useOutletContext() || {};
    const currentUser = outletContext.currentUser || getStoredUser();

    const isSuperAdmin = currentUser?.role === "superadmin";
    const permissions = Array.isArray(currentUser?.permissions)
        ? currentUser.permissions
        : [];

    const allowed = isSuperAdmin
        ? true
        : superAdminOnly
        ? false
        : !permission || permissions.includes(permission);

    if (!allowed) {
        return (
            <div className="mx-auto max-w-lg rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                    <ShieldAlert size={24} />
                </div>

                <h2 className="mt-4 text-lg font-bold text-gray-900">
                    Access Restricted
                </h2>

                <p className="mt-2 text-sm text-gray-500">
                    {superAdminOnly
                        ? "This section is restricted to Super Admin accounts."
                        : `Your Sub Admin account requires the "${permission}" permission to view this section.`}
                </p>

                <Link
                    to="/admin/dashboard"
                    className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-700"
                >
                    <ArrowLeft size={15} />
                    Back to Dashboard
                </Link>
            </div>
        );
    }

    return children;
}
