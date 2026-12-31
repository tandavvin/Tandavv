// src/components/BusinessDashboard/Templates/PurchaseSummary.jsx

import { useState } from "react";
import { LayoutTemplate, ShieldCheck, Store } from "lucide-react";
import { formatPaiseToINR } from "../../services/templateService";

export default function PurchaseSummary({
    template,
    selectedPlan,
    billingCycle,
    templateAmountPaise,
    planAmountPaise,
    gstRatePercent = 0,
    gstMode = "inclusive",
    gstAmountPaise = 0,
    totalAmountPaise,
    targetStoreLabel,
    serverVerified = false,
}) {
    const [imgError, setImgError] = useState(false);

    const isFreeTemplate = templateAmountPaise === 0;
    const isFreePlan = planAmountPaise === 0;
    const isTotalFree = totalAmountPaise === 0;

    return (
        <aside className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
            <h2 className="text-lg font-bold text-gray-900">Order Summary</h2>

            {/* Template Snapshot */}
            <div className="flex items-center gap-3.5 rounded-xl border border-gray-100 bg-gray-50 p-3">
                <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-gray-200">
                    {template?.thumbnail && !imgError ? (
                        <img
                            src={template.thumbnail}
                            alt={template.name}
                            onError={() => setImgError(true)}
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        <div className="flex h-full w-full items-center justify-center bg-orange-50 text-orange-400">
                            <LayoutTemplate size={22} />
                        </div>
                    )}
                </div>

                <div className="min-w-0 flex-1">
                    <span className="inline-block rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-semibold text-[#FF7200]">
                        {template?.category || "Template"}
                    </span>
                    <p className="mt-1 truncate text-sm font-bold text-gray-900">
                        {template?.name}
                    </p>
                    {template?.version && (
                        <p className="text-[11px] text-gray-500">
                            v{template.version} · {isFreeTemplate ? "Free license" : "One-time license"}
                        </p>
                    )}
                </div>
            </div>

            {/* Store Target */}
            {targetStoreLabel && (
                <div className="flex items-start gap-2.5 rounded-xl border border-gray-100 bg-gray-50/70 p-3 text-xs">
                    <Store size={15} className="mt-0.5 shrink-0 text-[#FF7200]" />
                    <div className="min-w-0">
                        <p className="font-semibold text-gray-800">Store Destination</p>
                        <p className="mt-0.5 truncate text-gray-600">{targetStoreLabel}</p>
                    </div>
                </div>
            )}

            {/* Breakdown */}
            <div className="space-y-2.5 border-t border-gray-100 pt-4 text-sm">
                <div className="flex items-center justify-between text-gray-600">
                    <span>Template License</span>
                    <span className="font-semibold text-gray-900">
                        {formatPaiseToINR(templateAmountPaise, { isFree: isFreeTemplate })}
                    </span>
                </div>

                <div className="flex items-center justify-between text-gray-600">
                    <span>
                        {selectedPlan?.name || "Starter"} ({billingCycle === "yearly" ? "Yearly" : "Monthly"})
                    </span>
                    <span className="font-semibold text-gray-900">
                        {formatPaiseToINR(planAmountPaise, { isFree: isFreePlan })}
                    </span>
                </div>

                {Number(gstRatePercent || 0) > 0 && Number(gstAmountPaise || 0) > 0 && (
                    <div className="flex items-center justify-between text-gray-600">
                        <span>
                            GST ({Number(gstRatePercent)}%{" "}
                            {gstMode === "exclusive" ? "Added" : "Included"})
                        </span>
                        <span className="font-semibold text-gray-900">
                            {gstMode === "exclusive" ? "+" : ""}
                            {formatPaiseToINR(gstAmountPaise)}
                        </span>
                    </div>
                )}

                <div className="flex items-center justify-between border-t border-gray-200 pt-3 text-base font-bold text-gray-900">
                    <span>Total Payable</span>
                    <span className="text-lg text-[#FF7200]">
                        {formatPaiseToINR(totalAmountPaise, { isFree: isTotalFree })}
                    </span>
                </div>
            </div>

            <div className="flex items-start gap-2 rounded-xl bg-emerald-50/70 p-3 text-xs text-emerald-800">
                <ShieldCheck size={16} className="mt-0.5 shrink-0 text-emerald-600" />
                <span>
                    {serverVerified
                        ? "Final amount verified by TANDAVV server."
                        : "Final amount is always calculated and verified by the TANDAVV server."}
                    {!isTotalFree && " Secured by Razorpay (UPI, Cards, Netbanking)."}
                </span>
            </div>
        </aside>
    );
}
