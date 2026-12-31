// src/components/BusinessDashboard/Templates/TemplatePricing.jsx

import { useState } from "react";
import { Check, Sparkles } from "lucide-react";
import { formatPaiseToINR } from "../../services/templateService";

export default function TemplatePricing({ template, plans = [] }) {
    const [cycle, setCycle] = useState("monthly");

    const isFree =
        Boolean(template?.isFree) || Number(template?.price || 0) === 0;
    const templatePriceLabel = formatPaiseToINR(template?.price, { isFree });

    return (
        <div className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
            {/* Template License Price */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
                <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                        Template License
                    </p>
                    <div className="mt-1 flex items-baseline gap-2">
                        <span className="text-3xl font-extrabold text-gray-900">
                            {templatePriceLabel}
                        </span>
                        <span className="text-xs font-medium text-gray-500">
                            {isFree
                                ? "Included at no cost"
                                : "One-time template license"}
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
                <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gray-500">
                            <Sparkles size={13} className="text-[#FF7200]" />
                            Compatible Store Plans
                        </div>

                        <div className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-0.5">
                            {["monthly", "yearly"].map((option) => (
                                <button
                                    key={option}
                                    type="button"
                                    onClick={() => setCycle(option)}
                                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold capitalize transition ${
                                        cycle === option
                                            ? "bg-white text-[#FF7200] shadow-sm"
                                            : "text-gray-500 hover:text-gray-900"
                                    }`}
                                >
                                    {option}
                                </button>
                            ))}
                        </div>
                    </div>

                    <p className="text-xs text-gray-500">
                        Activate this template on any TANDAVV plan during checkout.
                    </p>

                    <div className="space-y-2.5">
                        {plans.map((plan) => {
                            const amountPaise =
                                cycle === "yearly"
                                    ? plan.yearlyPricePaise
                                    : plan.monthlyPricePaise;
                            const durationDays =
                                cycle === "yearly"
                                    ? plan.yearlyDurationDays
                                    : plan.monthlyDurationDays;
                            const expiryLabel =
                                durationDays === undefined || durationDays === null
                                    ? null
                                    : Number(durationDays) <= 0
                                    ? "Lifetime access"
                                    : `${Number(durationDays)}-day validity`;
                            const priceText = formatPaiseToINR(amountPaise, {
                                isFree: amountPaise === 0,
                            });

                            return (
                                <div
                                    key={plan.id}
                                    className="rounded-xl border border-gray-200 bg-gray-50/70 p-3.5 transition hover:border-orange-200"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-sm font-bold text-gray-900">
                                            {plan.name}
                                        </span>
                                        <span className="text-xs font-bold text-gray-900">
                                            {amountPaise === 0
                                                ? "Free"
                                                : `${priceText}/${
                                                      cycle === "yearly"
                                                          ? "yr"
                                                          : "mo"
                                                  }`}
                                        </span>
                                    </div>
                                    {expiryLabel && (
                                        <p className="mt-1 text-[11px] font-medium text-gray-500">
                                            {expiryLabel}
                                            {Number(plan.gstRatePercent || 0) > 0
                                                ? ` • ${Number(plan.gstRatePercent)}% GST (${
                                                      plan.gstMode === "exclusive"
                                                          ? "extra"
                                                          : "incl."
                                                  })`
                                                : ""}
                                        </p>
                                    )}

                                    <p className="mt-1 text-[11px] text-gray-500">
                                        {plan.maxStores || 1} StoreFront
                                        {Number(plan.maxStores || 1) === 1 ? "" : "s"} •{" "}
                                        {plan.allowSeo === false
                                            ? "No SEO"
                                            : plan.seoLevel === "advanced"
                                            ? "Advanced SEO"
                                            : "Basic SEO"}{" "}
                                        •{" "}
                                        {plan.allowCustomDomain
                                            ? "Custom Domain"
                                            : plan.allowSubdomain
                                            ? "Subdomain"
                                            : "/s/:slug URL"}
                                    </p>

                                    {Array.isArray(plan.features) &&
                                        plan.features.length > 0 && (
                                            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                                                {plan.features
                                                    .slice(0, 3)
                                                    .map((feat) => (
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
