// src/components/BusinessDashboard/Templates/TemplateCard.jsx

import { useState } from "react";
import {
    Eye,
    Info,
    ArrowRight,
    LayoutTemplate,
    Check,
} from "lucide-react";
import { formatPaiseToINR } from "../../services/templateService";

export default function TemplateCard({
    template,
    onPreview,
    onDetails,
    onSelect,
    freeLimitReached = false,
    activatedFreeSlug = null,
}) {
    const [imgError, setImgError] = useState(false);

    const isFree =
        Boolean(template?.isFree) || Number(template?.price || 0) === 0;

    const isFreeBlocked = isFree && freeLimitReached;
    const isClaimedFree =
        isFreeBlocked &&
        activatedFreeSlug &&
        template?.slug === activatedFreeSlug;

    const priceLabel = isFreeBlocked
        ? isClaimedFree
            ? "Claimed (Free)"
            : "Pro / Business"
        : formatPaiseToINR(template?.price, { isFree });

    const features = Array.isArray(template?.features)
        ? template.features.slice(0, 3)
        : [];

    return (
        <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-orange-200 hover:shadow-xl hover:shadow-orange-950/5">

            {/* Template Preview */}
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-gray-100">

                {/* Browser Frame */}
                <div className="absolute inset-x-0 top-0 z-10 flex h-8 items-center gap-1.5 border-b border-gray-200/80 bg-white/95 px-3 backdrop-blur-sm">
                    <span className="h-2 w-2 rounded-full bg-red-400" />
                    <span className="h-2 w-2 rounded-full bg-amber-400" />
                    <span className="h-2 w-2 rounded-full bg-green-400" />

                    <div className="ml-3 flex h-4 flex-1 items-center justify-center rounded-md bg-gray-100 px-3">
                        <span className="truncate text-[9px] font-medium tracking-wide text-gray-400">
                            {template?.slug || "store-preview"}
                        </span>
                    </div>
                </div>

                {/* Thumbnail */}
                <div className="absolute inset-x-0 bottom-0 top-8 overflow-hidden bg-gradient-to-br from-orange-50 to-gray-100">
                    {template?.thumbnail && !imgError ? (
                        <img
                            src={template.thumbnail}
                            alt={template.name}
                            loading="lazy"
                            onError={() => setImgError(true)}
                            className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.04]"
                        />
                    ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center text-orange-400">
                            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-orange-100 bg-white shadow-sm">
                                <LayoutTemplate size={28} />
                            </div>

                            <span className="mt-3 text-xs font-semibold text-orange-700/80">
                                {template?.category || "Template"}
                            </span>
                        </div>
                    )}
                </div>

                {/* Category and Price Badges */}
                <div className="absolute left-3 right-3 top-11 z-10 flex items-center justify-between gap-2">
                    <span className="max-w-[60%] truncate rounded-full border border-white/70 bg-white/95 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-700 shadow-sm backdrop-blur-md">
                        {template?.category || "General"}
                    </span>

                    <span
                        className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold shadow-md ${
                            isFreeBlocked
                                ? isClaimedFree
                                    ? "bg-amber-600 text-white"
                                    : "bg-slate-800 text-white"
                                : isFree
                                    ? "bg-emerald-600 text-white"
                                    : "bg-gray-950 text-white"
                        }`}
                    >
                        {priceLabel}
                    </span>
                </div>

                {/* Hover Preview Action */}
                <button
                    type="button"
                    onClick={() => onPreview?.(template)}
                    className="absolute inset-0 z-[5] flex items-center justify-center bg-gray-950/0 opacity-0 transition-all duration-300 group-hover:bg-gray-950/35 group-hover:opacity-100 focus-visible:bg-gray-950/35 focus-visible:opacity-100"
                    aria-label={`Preview ${template?.name || "template"}`}
                >
                    <span className="inline-flex translate-y-2 items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-gray-900 shadow-xl transition-transform duration-300 group-hover:translate-y-0 group-focus-visible:translate-y-0">
                        <Eye size={16} />
                        Live Preview
                    </span>
                </button>
            </div>

            {/* Template Information */}
            <div className="flex flex-1 flex-col p-5">

                {/* Name and Version */}
                <div className="flex items-start justify-between gap-3">
                    <h3 className="text-base font-bold leading-snug text-gray-950 transition-colors group-hover:text-[#EA580C] sm:text-lg">
                        {template?.name}
                    </h3>

                    {template?.version && (
                        <span className="shrink-0 rounded-lg border border-gray-100 bg-gray-50 px-2 py-1 text-[10px] font-semibold text-gray-500">
                            v{template.version}
                        </span>
                    )}
                </div>

                {/* Description */}
                <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-relaxed text-gray-500">
                    {template?.description ||
                        "Ready-to-customize storefront template."}
                </p>

                {/* Features */}
                {features.length > 0 && (
                    <ul className="mt-4 space-y-2">
                        {features.map((feature) => (
                            <li
                                key={feature}
                                className="flex items-start gap-2 text-xs font-medium text-gray-600"
                            >
                                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-orange-50 text-[#EA580C]">
                                    <Check size={10} strokeWidth={3} />
                                </span>

                                <span className="line-clamp-1">
                                    {feature}
                                </span>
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
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-xs font-bold text-gray-700 transition-all hover:border-orange-300 hover:bg-orange-50 hover:text-[#EA580C] active:scale-[0.98]"
                        >
                            <Eye size={15} />
                            Preview
                        </button>

                        <button
                            type="button"
                            onClick={() => onDetails?.(template)}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-xs font-bold text-gray-700 transition-all hover:border-gray-300 hover:bg-gray-50 active:scale-[0.98]"
                        >
                            <Info size={15} />
                            Details
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={() => onSelect?.(template)}
                        className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#EA580C] px-4 py-3 text-sm font-bold text-white shadow-sm shadow-orange-600/15 transition-all hover:bg-orange-700 hover:shadow-md hover:shadow-orange-600/20 active:scale-[0.98]"
                    >
                        <span>
                            {isFreeBlocked
                                ? isClaimedFree
                                    ? "Already Claimed · Upgrade Plan"
                                    : "Select with Pro / Business"
                                : isFree
                                    ? "Select Free Template"
                                    : `Select Template (${priceLabel})`}
                        </span>

                        <ArrowRight
                            size={16}
                            className="transition-transform group-hover:translate-x-1"
                        />
                    </button>
                </div>
            </div>
        </article>
    );
}
