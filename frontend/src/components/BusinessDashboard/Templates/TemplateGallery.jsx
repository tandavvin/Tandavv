// src/components/BusinessDashboard/Templates/TemplateGallery.jsx

import { useState } from "react";
import { LayoutTemplate, Monitor, Tablet, Smartphone } from "lucide-react";

export default function TemplateGallery({ template }) {
    const galleryImages = [
        template?.thumbnail,
        ...(Array.isArray(template?.screenshots) ? template.screenshots : []),
    ].filter(Boolean);

    const uniqueImages = [...new Set(galleryImages)];
    const [activeIndex, setActiveIndex] = useState(0);
    const [failedUrls, setFailedUrls] = useState({});

    const activeSrc = uniqueImages[activeIndex] || "";
    const showImage = Boolean(activeSrc) && !failedUrls[activeSrc];

    return (
        <div className="space-y-4">
            <div className="relative overflow-hidden rounded-2xl border border-gray-200 bg-gray-100 shadow-sm">
                <div className="aspect-[16/10] w-full">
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

                {/* Responsive device pills */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 bg-white px-4 py-3">
                    <span className="text-xs font-semibold text-gray-600">
                        Responsive across all viewports
                    </span>

                    <div className="flex items-center gap-2 text-xs font-medium text-gray-600">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-2.5 py-1">
                            <Monitor size={13} className="text-[#FF7200]" />
                            Desktop
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-2.5 py-1">
                            <Tablet size={13} className="text-[#FF7200]" />
                            Tablet
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-2.5 py-1">
                            <Smartphone size={13} className="text-[#FF7200]" />
                            Mobile
                        </span>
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
                                    alt={`${template?.name || "Template"} screenshot ${idx + 1}`}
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
