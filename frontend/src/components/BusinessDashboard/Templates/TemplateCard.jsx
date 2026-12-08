// src/components/BusinessDashboard/Templates/TemplateCard.jsx

import { useState } from "react";
import { Eye, Info, ArrowRight, LayoutTemplate, Check } from "lucide-react";
import { formatPaiseToINR } from "../../../utils/templateApi";

export default function TemplateCard({
    template,
    onPreview,
    onDetails,
    onSelect,
}) {
    const [imgError, setImgError] = useState(false);

    const isFree = Boolean(template?.isFree) || Number(template?.price || 0) === 0;
    const priceLabel = formatPaiseToINR(template?.price, { isFree });
    const features = Array.isArray(template?.features)
        ? template.features.slice(0, 3)
        : [];

    return (
        <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-lg">
            {/* Thumbnail */}
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-gray-100">
                {template?.thumbnail && !imgError ? (
                    <img
                        src={template.thumbnail}
                        alt={template.name}
                        loading="lazy"
                        onError={() => setImgError(true)}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-orange-50 to-amber-50 text-orange-400">
                        <LayoutTemplate size={36} />
                        <span className="mt-2 text-xs font-medium text-orange-600/80">
                            {template?.category || "Template"}
                        </span>
                    </div>
                )}

                {/* Top Badges */}
                <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
                    <span className="rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-gray-800 shadow-sm backdrop-blur">
                        {template?.category || "General"}
                    </span>

                    <span
                        className={`rounded-full px-3 py-1 text-xs font-bold shadow-sm ${
                            isFree
                                ? "bg-emerald-600 text-white"
                                : "bg-gray-900 text-white"
                        }`}
                    >
                        {priceLabel}
                    </span>
                </div>
            </div>

            {/* Body */}
            <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                    <h3 className="text-lg font-bold text-gray-900">
                        {template?.name}
                    </h3>

                    {template?.version && (
                        <span className="shrink-0 rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-500">
                            v{template.version}
                        </span>
                    )}
                </div>

                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-gray-500">
                    {template?.description || "Ready-to-customize storefront template."}
                </p>

                {features.length > 0 && (
                    <ul className="mt-4 space-y-1.5">
                        {features.map((feature) => (
                            <li
                                key={feature}
                                className="flex items-start gap-2 text-xs text-gray-600"
                            >
                                <Check
                                    size={14}
                                    className="mt-0.5 shrink-0 text-[#FF7200]"
                                />
                                <span>{feature}</span>
                            </li>
                        ))}
                    </ul>
                )}

                {/* Actions */}
                <div className="mt-auto pt-5">
                    <div className="grid grid-cols-2 gap-2">
                        <button
                            type="button"
                            onClick={() => onPreview?.(template)}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 transition hover:border-orange-300 hover:bg-orange-50 hover:text-[#FF7200]"
                        >
                            <Eye size={14} />
                            Preview
                        </button>

                        <button
                            type="button"
                            onClick={() => onDetails?.(template)}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 transition hover:border-gray-300 hover:bg-gray-50"
                        >
                            <Info size={14} />
                            Details
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={() => onSelect?.(template)}
                        className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF7200] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
                    >
                        <span>
                            {isFree ? "Select Free Template" : `Select Template (${priceLabel})`}
                        </span>
                        <ArrowRight size={15} />
                    </button>
                </div>
            </div>
        </article>
    );
}
