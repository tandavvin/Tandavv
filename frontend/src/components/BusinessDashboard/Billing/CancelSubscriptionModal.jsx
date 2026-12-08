// src/components/BusinessDashboard/Billing/CancelSubscriptionModal.jsx

import { useState } from "react";
import { AlertTriangle, Loader2, X } from "lucide-react";
import { formatBillingDate, formatPlanName } from "../../../utils/billingApi";

export default function CancelSubscriptionModal({
    open,
    subscription,
    storeName,
    submitting = false,
    error = "",
    onClose,
    onConfirm,
}) {
    const isGracePeriod =
        (subscription?.lifecycle?.effectiveStatus || subscription?.status) === "grace_period";

    const [mode, setMode] = useState(isGracePeriod ? "immediate" : "period_end");
    const [reason, setReason] = useState("");

    if (!open || !subscription) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        onConfirm({
            immediate: mode === "immediate",
            reason,
        });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-6 shadow-xl">
                <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600">
                            <AlertTriangle size={20} />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-gray-900">
                                Cancel Subscription
                            </h3>
                            <p className="text-xs text-gray-500">
                                {storeName || "Storefront"} ·{" "}
                                {formatPlanName(subscription.plan)}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={submitting}
                        className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                    >
                        <X size={18} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                    {error && (
                        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                            {error}
                        </div>
                    )}

                    <div className="space-y-2.5">
                        {!isGracePeriod && (
                            <label
                                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                                    mode === "period_end"
                                        ? "border-[#FF7200] bg-orange-50/40"
                                        : "border-gray-200 hover:border-gray-300"
                                }`}
                            >
                                <input
                                    type="radio"
                                    name="cancelMode"
                                    value="period_end"
                                    checked={mode === "period_end"}
                                    onChange={() => setMode("period_end")}
                                    className="mt-1 accent-[#FF7200]"
                                />
                                <div>
                                    <p className="text-sm font-semibold text-gray-900">
                                        Cancel at end of billing period (Recommended)
                                    </p>
                                    <p className="mt-0.5 text-xs text-gray-600">
                                        Keep paid features active until{" "}
                                        <strong>
                                            {formatBillingDate(subscription.expiryDate)}
                                        </strong>
                                        . You can resume anytime before expiry.
                                    </p>
                                </div>
                            </label>
                        )}

                        <label
                            className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                                mode === "immediate"
                                    ? "border-red-500 bg-red-50/40"
                                    : "border-gray-200 hover:border-gray-300"
                            }`}
                        >
                            <input
                                type="radio"
                                name="cancelMode"
                                value="immediate"
                                checked={mode === "immediate"}
                                onChange={() => setMode("immediate")}
                                className="mt-1 accent-red-600"
                            />
                            <div>
                                <p className="text-sm font-semibold text-gray-900">
                                    Cancel immediately
                                </p>
                                <p className="mt-0.5 text-xs text-gray-600">
                                    Moves your store to the free Starter plan right away
                                    (no grace period). Existing storefront pages and
                                    products are preserved.
                                </p>
                            </div>
                        </label>
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                            Reason for cancelling (Optional)
                        </label>
                        <textarea
                            rows={2}
                            maxLength={500}
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="Tell us why you are cancelling..."
                            className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm text-gray-900 outline-none focus:border-[#FF7200]"
                        />
                    </div>

                    <div className="flex flex-wrap justify-end gap-2.5 border-t border-gray-100 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={submitting}
                            className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                        >
                            Keep Subscription
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                        >
                            {submitting && <Loader2 size={15} className="animate-spin" />}
                            <span>
                                {mode === "immediate"
                                    ? "Confirm Immediate Cancel"
                                    : "Schedule Cancellation"}
                            </span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
