// src/components/BusinessDashboard/Templates/PaymentStatus.jsx

import { CheckCircle2, Clock, XCircle, RotateCcw } from "lucide-react";

const STATUS_META = {
    completed: {
        title: "Purchase Confirmed & Activated",
        badge: "Completed",
        description:
            "Your payment has been verified on the server and your storefront has been activated.",
        Icon: CheckCircle2,
        containerClass: "border-emerald-200 bg-emerald-50",
        iconBgClass: "bg-emerald-100 text-emerald-700",
        badgeClass: "bg-emerald-600 text-white",
    },
    pending: {
        title: "Payment Verification Pending",
        badge: "Pending",
        description:
            "This order has not been confirmed yet. If you completed payment, refresh in a moment while we confirm with Razorpay.",
        Icon: Clock,
        containerClass: "border-amber-200 bg-amber-50",
        iconBgClass: "bg-amber-100 text-amber-700",
        badgeClass: "bg-amber-600 text-white",
    },
    failed: {
        title: "Payment Failed",
        badge: "Failed",
        description:
            "This purchase did not complete and no storefront activation took place.",
        Icon: XCircle,
        containerClass: "border-red-200 bg-red-50",
        iconBgClass: "bg-red-100 text-red-700",
        badgeClass: "bg-red-600 text-white",
    },
    refunded: {
        title: "Purchase Refunded",
        badge: "Refunded",
        description:
            "This purchase has been refunded.",
        Icon: RotateCcw,
        containerClass: "border-gray-200 bg-gray-100",
        iconBgClass: "bg-gray-200 text-gray-700",
        badgeClass: "bg-gray-700 text-white",
    },
};

export default function PaymentStatus({
    status = "pending",
    isFree = false,
}) {
    const meta = STATUS_META[status] || STATUS_META.pending;
    const { Icon } = meta;

    const description =
        status === "completed" && isFree
            ? "Your free template has been activated and is ready to customize in the editor."
            : meta.description;

    return (
        <div
            className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center sm:p-6 ${meta.containerClass}`}
        >
            <div className="flex items-start gap-4">
                <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${meta.iconBgClass}`}
                >
                    <Icon size={24} />
                </div>

                <div>
                    <div className="flex flex-wrap items-center gap-2">
                        <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">
                            {meta.title}
                        </h1>
                        <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${meta.badgeClass}`}
                        >
                            {meta.badge}
                        </span>
                    </div>
                    <p className="mt-1 text-sm text-gray-700">{description}</p>
                </div>
            </div>
        </div>
    );
}
