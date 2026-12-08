// src/components/BusinessDashboard/Templates/TemplatePricing.jsx

import { Check, Sparkles } from "lucide-react";
import { formatPaiseToINR } from "../../../utils/templateApi";

export default function TemplatePricing({ template, plans = [] }) {
    const isFree = Boolean(template?.isFree) || Number(template?.price || 0) === 0;
    const templatePriceLabel = formatPaiseToINR(template?.price, { isFree });

    return (
        <div className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
            {/* Template License Price */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
                <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                        Template Price
                    </p>
                    <div className="mt-1 flex items-baseline gap-2">
                        <span className="text-3xl font-bold text-gray-900">
                            {templatePriceLabel}
                        </span>
                        <span className="text-xs font-medium text-gray-500">
                            {isFree ? "Included at no cost" : "One-time template license"}
                        </span>
                    </div>
                </div>

                <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                        isFree
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-orange-50 text-[#FF7200]"
                    }`}
                >
                    {isFree ? "Free Template" : "Premium Template"}
                </span>
            </div>

            {/* Available Plans */}
            {plans.length > 0 && (
                <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gray-500">
                        <Sparkles size={13} className="text-[#FF7200]" />
                        Compatible Store Plans
                    </div>
                    <p className="mt-1 text-xs text-gray-500">
                        You can activate this template on any TANDAVV plan during checkout.
                    </p>

                    <div className="mt-3 space-y-2.5">
                        {plans.map((plan) => {
                            const monthly = formatPaiseToINR(plan.monthlyPricePaise, {
                                isFree: plan.monthlyPricePaise === 0,
                            });
                            const yearly = formatPaiseToINR(plan.yearlyPricePaise, {
                                isFree: plan.yearlyPricePaise === 0,
                            });

                            return (
                                <div
                                    key={plan.id}
                                    className="rounded-xl border border-gray-200 bg-gray-50/60 p-3.5"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-sm font-bold text-gray-900">
                                            {plan.name}
                                        </span>
                                        <span className="text-xs font-semibold text-gray-800">
                                            {plan.monthlyPricePaise === 0
                                                ? "Free"
                                                : `${monthly}/mo · ${yearly}/yr`}
                                        </span>
                                    </div>

                                    {Array.isArray(plan.features) && plan.features.length > 0 && (
                                        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                                            {plan.features.slice(0, 3).map((feat) => (
                                                <span
                                                    key={feat}
                                                    className="inline-flex items-center gap-1 text-[11px] text-gray-600"
                                                >
                                                    <Check
                                                        size={11}
                                                        className="text-emerald-600"
                                                    />
                                                    {feat}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
