// src/components/BusinessDashboard/Templates/TemplateCard.jsx

import { useState } from "react";
import {
    Eye,
    Info,
    ArrowRight,
    LayoutTemplate,
    Check,
    Sparkles,
} from "lucide-react";
import { formatPaiseToINR } from "../../../utils/templateApi";

export default function TemplateCard({
    template,
    onPreview,
    onDetails,
    onSelect,
}) {
    const [imgError, setImgError] = useState(false);

    const isFree =
        Boolean(template?.isFree) || Number(template?.price || 0) === 0;
    const priceLabel = formatPaiseToINR(template?.price, { isFree });
    const features = Array.isArray(template?.features)
        ? template.features.slice(0, 3)
        : [];
    const domainPreview = `${String(template?.slug || "store")
        .replace(/[^a-z0-9-]/gi, "")
        .toLowerCase()}.tandavv.in`;

    return (
        <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200/90 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-orange-300 hover:shadow-xl hover:shadow-orange-500/5">
            {/* Browser-framed Website Preview */}
            <div className="relative bg-gradient-to-b from-slate-100 to-slate-50/60 p-3 pb-0">
                <div className="overflow-hidden rounded-t-xl border border-b-0 border-gray-200/90 bg-white shadow-sm">
                    {/* Browser Chrome */}
                    <div className="flex h-7 items-center justify-between border-b border-gray-100 bg-white px-3">
                        <div className="flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-rose-400/90" />
                            <span className="h-2 w-2 rounded-full bg-amber-400/90" />
                            <span className="h-2 w-2 rounded-full bg-emerald-400/90" />
                        </div>
                        <div className="mx-3 max-w-[170px] flex-1 truncate rounded-md bg-gray-100 px-2.5 py-0.5 text-center text-[10px] font-medium text-gray-500">
                            {domainPreview}
                        </div>
                        <span className="text-[10px] font-semibold text-gray-400">
                            v{template?.version || "1.0"}
                        </span>
                    </div>

                    {/* Preview Viewport */}
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-gray-100">
                        {template?.thumbnail && !imgError ? (
                            <img
                                src={template.thumbnail}
                                alt={`${template.name} website preview`}
                                loading="lazy"
                                onError={() => setImgError(true)}
                                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                        ) : (
                            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-orange-50 via-amber-50 to-white text-orange-400">
                                <LayoutTemplate size={38} />
                                <span className="mt-2 text-xs font-semibold text-orange-700/80">
                                    {template?.category || "Website Template"}
                                </span>
                            </div>
                        )}

                        {/* Subtle bottom gradient + hover quick-preview */}
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/60 via-slate-950/10 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

                        <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 opacity-0 transition-all duration-300 group-hover:opacity-100">
                            <button
                                type="button"
                                onClick={() => onPreview?.(template)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-white/95 px-3 py-1.5 text-xs font-bold text-gray-900 shadow-lg backdrop-blur transition hover:bg-[#FF7200] hover:text-white"
                            >
                                <Eye size={13} />
                                Live Preview
                            </button>

                            <button
                                type="button"
                                onClick={() => onDetails?.(template)}
                                className="inline-flex items-center gap-1 rounded-lg bg-slate-900/85 px-2.5 py-1.5 text-xs font-semibold text-white backdrop-blur transition hover:bg-slate-900"
                            >
                                <Info size={13} />
                                Specs
                            </button>
                        </div>

                        {/* Top Floating Badges */}
                        <div className="absolute left-2.5 right-2.5 top-2.5 flex items-center justify-between gap-2">
                            <span className="rounded-full border border-white/60 bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-gray-800 shadow-sm backdrop-blur">
                                {template?.category || "General"}
                            </span>

                            <span
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold shadow-sm ${
                                    isFree
                                        ? "bg-emerald-600 text-white"
                                        : "bg-slate-900 text-white"
                                }`}
                            >
                                {!isFree && <Sparkles size={10} className="text-orange-400" />}
                                {priceLabel}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Card Content */}
            <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                    <h3 className="text-lg font-bold tracking-tight text-gray-900 transition-colors group-hover:text-[#FF7200]">
                        {template?.name}
                    </h3>
                    <span className="shrink-0 rounded-md bg-orange-50 px-2 py-0.5 text-[11px] font-semibold text-[#FF7200]">
                        {isFree ? "Free" : "Pro Design"}
                    </span>
                </div>

                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-gray-500">
                    {template?.description ||
                        "Ready-to-customize storefront template."}
                </p>

                {features.length > 0 && (
                    <ul className="mt-4 space-y-1.5 border-t border-gray-100 pt-3.5">
                        {features.map((feature) => (
                            <li
                                key={feature}
                                className="flex items-start gap-2 text-xs text-gray-600"
                            >
                                <Check
                                    size={14}
                                    className="mt-0.5 shrink-0 text-[#FF7200]"
                                />
                                <span className="line-clamp-1">{feature}</span>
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
                        className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF7200] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-orange-200 transition hover:bg-orange-600"
                    >
                        <span>
                            {isFree
                                ? "Use Free Template"
                                : `Use Template (${priceLabel})`}
                        </span>
                        <ArrowRight size={15} />
                    </button>
                </div>
            </div>
        </article>
    );
}
