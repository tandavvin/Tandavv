// src/pages/BusinessDashboard/Notifications/Inbox.jsx

import InternalInbox from "../../../components/Notifications/InternalInbox";
import { getStoredUser } from "../../../utils/api";

export default function BusinessNotificationsInbox() {
    const currentUser = getStoredUser();

    return (
        <InternalInbox
            mode="business"
            currentUser={currentUser}
            canManageAdminNotices={false}
        />
    );
}
