// src/admin/pages/Notifications.jsx

import { useOutletContext } from "react-router-dom";
import InternalInbox from "../../components/Notifications/InternalInbox";
import { getStoredUser } from "../../utils/api";

export default function AdminNotifications() {
    const outletContext = useOutletContext() || {};
    const currentUser = outletContext.currentUser || getStoredUser();

    const isSuperAdmin = currentUser?.role === "superadmin";
    const permissions = Array.isArray(currentUser?.permissions)
        ? currentUser.permissions
        : [];
    const canManageNotifications =
        isSuperAdmin || permissions.includes("Manage Notifications");

    return (
        <InternalInbox
            mode="admin"
            currentUser={currentUser}
            canManageAdminNotices={canManageNotifications}
        />
    );
}
