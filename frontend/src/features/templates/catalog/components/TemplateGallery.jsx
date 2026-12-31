// src/components/BusinessDashboard/Templates/TemplateGallery.jsx

import { useState } from "react";
import {
    LayoutTemplate,
    Monitor,
    Tablet,
    Smartphone,
    Eye,
} from "lucide-react";

export default function TemplateGallery({ template, onPreview }) {
    const galleryImages = [
        template?.thumbnail,
        ...(Array.isArray(template?.screenshots) ? template.screenshots : []),
    ].filter(Boolean);

    const uniqueImages = [...new Set(galleryImages)];
    const [activeIndex, setActiveIndex] = useState(0);
    const [failedUrls, setFailedUrls] = useState({});
    const [frameMode, setFrameMode] = useState("desktop");

    const activeSrc = uniqueImages[activeIndex] || "";
    const showImage = Boolean(activeSrc) && !failedUrls[activeSrc];
    const domainPreview = `${String(template?.slug || "store")
        .replace(/[^a-z0-9-]/gi, "")
        .toLowerCase()}.tandavv.in`;

    return (
        <div className="space-y-4">
            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-gradient-to-b from-slate-100 to-slate-50/70 shadow-sm">
                {/* Browser Frame Header */}
                <div className="flex items-center justify-between gap-3 border-b border-gray-200 bg-white px-4 py-2.5">
                    <div className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                        <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    </div>

                    <div className="max-w-xs flex-1 truncate rounded-lg bg-gray-100 px-3 py-1 text-center text-xs font-medium text-gray-500">
                        {domainPreview}
                    </div>

                    {onPreview && (
                        <button
                            type="button"
                            onClick={() => onPreview(template)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-orange-50 px-2.5 py-1 text-xs font-semibold text-[#FF7200] transition hover:bg-[#FF7200] hover:text-white"
                        >
                            <Eye size={13} />
                            Live Preview
                        </button>
                    )}
                </div>

                {/* Preview Viewport Container */}
                <div className="flex justify-center p-3 sm:p-4">
                    <div
                        className={`relative overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-all duration-300 ${
                            frameMode === "mobile"
                                ? "w-[260px]"
                                : frameMode === "tablet"
                                ? "w-[460px] max-w-full"
                                : "w-full"
                        }`}
                    >
                        <div
                            className={`w-full ${
                                frameMode === "mobile"
                                    ? "aspect-[9/14]"
                                    : "aspect-[16/10]"
                            }`}
                        >
                            {showImage ? (
                                <img
                                    src={activeSrc}
                                    alt={`${template?.name || "Template"} preview`}
                                    onError={() =>
                                        setFailedUrls((prev) => ({
                                            ...prev,
                                            [activeSrc]: true,
                                        }))
                                    }
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-orange-50 to-amber-50 text-orange-400">
                                    <LayoutTemplate size={48} />
                                    <p className="mt-3 text-sm font-semibold text-orange-700">
                                        {template?.name || "Template Preview"}
                                    </p>
                                    <p className="mt-1 text-xs text-orange-600/80">
                                        {template?.category || "Storefront"}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Responsive Device Switcher Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 bg-white px-4 py-3">
                    <span className="text-xs font-semibold text-gray-600">
                        Preview frame ({frameMode})
                    </span>

                    <div className="flex items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 p-1 text-xs font-medium">
                        {[
                            { id: "desktop", label: "Desktop", Icon: Monitor },
                            { id: "tablet", label: "Tablet", Icon: Tablet },
                            { id: "mobile", label: "Mobile", Icon: Smartphone },
                        ].map(({ id, label, Icon }) => {
                            const active = frameMode === id;
                            return (
                                <button
                                    key={id}
                                    type="button"
                                    onClick={() => setFrameMode(id)}
                                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                                        active
                                            ? "bg-white text-[#FF7200] shadow-sm"
                                            : "text-gray-600 hover:text-gray-900"
                                    }`}
                                >
                                    <Icon size={13} />
                                    <span>{label}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            {uniqueImages.length > 1 && (
                <div className="grid grid-cols-4 gap-3">
                    {uniqueImages.map((imgUrl, idx) => {
                        const isActive = idx === activeIndex;
                        return (
                            <button
                                key={imgUrl}
                                type="button"
                                onClick={() => setActiveIndex(idx)}
                                className={`overflow-hidden rounded-xl border-2 transition ${
                                    isActive
                                        ? "border-[#FF7200] ring-2 ring-orange-200"
                                        : "border-gray-200 opacity-80 hover:opacity-100"
                                }`}
                            >
                                <img
                                    src={imgUrl}
                                    alt={`${template?.name || "Template"} screenshot ${
                                        idx + 1
                                    }`}
                                    className="aspect-[16/10] w-full object-cover"
                                />
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
