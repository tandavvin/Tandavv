// src/components/BusinessDashboard/Billing/SubscriptionStatusBadge.jsx

const STATUS_MAPS = {
    subscription: {
        active: {
            label: "Active",
            badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
            dotClass: "bg-emerald-500",
        },
        grace_period: {
            label: "Grace Period",
            badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
            dotClass: "bg-amber-500",
        },
        expired: {
            label: "Expired",
            badgeClass: "bg-red-50 text-red-700 border-red-200",
            dotClass: "bg-red-500",
        },
        cancelled: {
            label: "Cancelled",
            badgeClass: "bg-gray-100 text-gray-700 border-gray-200",
            dotClass: "bg-gray-500",
        },
        pending: {
            label: "Pending",
            badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
            dotClass: "bg-blue-500",
        },
        none: {
            label: "No Plan",
            badgeClass: "bg-gray-100 text-gray-600 border-gray-200",
            dotClass: "bg-gray-400",
        },
    },
    invoice: {
        paid: {
            label: "Paid",
            badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
            dotClass: "bg-emerald-500",
        },
        issued: {
            label: "Issued",
            badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
            dotClass: "bg-blue-500",
        },
        void: {
            label: "Void",
            badgeClass: "bg-gray-100 text-gray-600 border-gray-200",
            dotClass: "bg-gray-400",
        },
        refunded: {
            label: "Refunded",
            badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
            dotClass: "bg-amber-500",
        },
    },
    payment: {
        captured: {
            label: "Captured",
            badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
            dotClass: "bg-emerald-500",
        },
        created: {
            label: "Pending",
            badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
            dotClass: "bg-amber-500",
        },
        attempted: {
            label: "Attempted",
            badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
            dotClass: "bg-blue-500",
        },
        failed: {
            label: "Failed",
            badgeClass: "bg-red-50 text-red-700 border-red-200",
            dotClass: "bg-red-500",
        },
        refunded: {
            label: "Refunded",
            badgeClass: "bg-gray-100 text-gray-700 border-gray-200",
            dotClass: "bg-gray-500",
        },
    },
};

export function StatusPill({ status, variant = "subscription" }) {
    const key = String(status || "").toLowerCase();
    const map = STATUS_MAPS[variant] || STATUS_MAPS.subscription;
    const meta = map[key] || {
        label: key ? key.replace(/_/g, " ") : "Unknown",
        badgeClass: "bg-gray-100 text-gray-700 border-gray-200",
        dotClass: "bg-gray-400",
    };

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${meta.badgeClass}`}
        >
            <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
            {meta.label}
        </span>
    );
}

export default function SubscriptionStatusBadge({
    status = "active",
    cancelAtPeriodEnd = false,
}) {
    const key = String(status || "active").toLowerCase();

    return (
        <div className="inline-flex flex-wrap items-center gap-1.5">
            <StatusPill status={key} variant="subscription" />
            {cancelAtPeriodEnd && key === "active" && (
                <span className="inline-flex items-center rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-orange-700">
                    Cancels at Period End
                </span>
            )}
        </div>
    );
}
