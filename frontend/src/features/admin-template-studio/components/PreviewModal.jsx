// src/features/admin-template-studio/components/PreviewModal.jsx
//
// Protected Admin-only Draft & Revision Preview Modal.
// Renders desktop, tablet, and mobile viewports across template pages and API states
// without mutating or exposing the live published template.

import { useMemo, useState } from "react";
import { Monitor, Shield, Smartphone, Tablet, X } from "lucide-react";
import WebsiteRenderer from "../../templates/runtime/WebsiteRenderer";
import { applyViewportProjection, normalizeStudioConfig } from "../utils/treeUtils";

const WIDTH_BY_DEVICE = {
    desktop: "1440px",
    tablet: "768px",
    mobile: "390px",
};

export default function PreviewModal({
    open,
    templateMeta,
    studioConfig,
    revisionOverride = null,
    onClose,
}) {
    const [device, setDevice] = useState("desktop");
    const [selectedPageIdx, setSelectedPageIdx] = useState(0);
    const [statePreview, setStatePreview] = useState("auto");

    const sourceConfig = useMemo(() => {
        if (revisionOverride?.config) {
            return normalizeStudioConfig(revisionOverride.config, templateMeta?.name);
        }
        return studioConfig;
    }, [revisionOverride, studioConfig, templateMeta?.name]);

    const pages = useMemo(
        () => (Array.isArray(sourceConfig?.pages) ? sourceConfig.pages : []),
        [sourceConfig]
    );
    const activePage = pages[selectedPageIdx] || pages[0] || null;

    const previewProjection = useMemo(() => {
        if (!sourceConfig || !activePage) return null;
        const clonedCustom = JSON.parse(JSON.stringify(activePage.custom || {}));
        if (statePreview !== "auto") {
            for (const sec of Object.values(clonedCustom)) {
                if (sec?.dataSource) sec.dataSource.previewState = statePreview;
                if (sec?.element?.dataSource) sec.element.dataSource.previewState = statePreview;
                if (Array.isArray(sec?.elements)) {
                    for (const el of sec.elements) {
                        if (el?.dataSource) el.dataSource.previewState = statePreview;
                    }
                }
            }
        }

        const nav = sourceConfig.navbar || {};
        const visiblePages = pages.filter((p) => p.showInNav !== false);
        const pageLinks = visiblePages.map((p) => ({ name: p.name || "Page", href: p.slug || "/" }));
        const base = {
            storeName: templateMeta?.name || "Draft Preview",
            templateId: templateMeta?.slug || "business-pro",
            templateVersion: templateMeta?.version || "2.0.0",
            theme: sourceConfig.theme || {},
            navbar: {
                ...nav,
                navLinks: Array.isArray(nav.navLinks) && nav.navLinks.length > 0 ? nav.navLinks : pageLinks,
            },
            footer: sourceConfig.footer || {},
            pages,
            hero: activePage.content?.hero || {},
            products: activePage.content?.products || {},
            about: activePage.content?.about || {},
            testimonials: activePage.content?.testimonials || {},
            sections: activePage.sections || [],
            custom: clonedCustom,
            seo: activePage.seo || {},
        };
        return applyViewportProjection(base, device);
    }, [activePage, device, pages, sourceConfig, statePreview, templateMeta]);

    if (!open || !previewProjection) return null;

    return (
        <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/90">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900 px-4 py-2.5 text-white">
                <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-500/20 px-2.5 py-1 text-[11px] font-bold text-orange-300">
                        <Shield size={12} />
                        {revisionOverride
                            ? `Admin Preview · Rev #${revisionOverride.revisionNumber}`
                            : `Admin Draft Preview · Rev #${templateMeta?.draftRevision || 1}`}
                    </span>
                    <select
                        value={selectedPageIdx}
                        onChange={(e) => setSelectedPageIdx(Number(e.target.value) || 0)}
                        className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-white"
                    >
                        {pages.map((p, idx) => (
                            <option key={p.id} value={idx}>
                                {p.name} ({p.slug})
                            </option>
                        ))}
                    </select>

                    <select
                        value={statePreview}
                        onChange={(e) => setStatePreview(e.target.value)}
                        title="Simulate dynamic component state"
                        className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-white"
                    >
                        <option value="auto">API State: Auto</option>
                        <option value="loading">Simulate: Loading</option>
                        <option value="empty">Simulate: Empty</option>
                        <option value="error">Simulate: Error</option>
                    </select>
                </div>

                <div className="flex items-center gap-1 rounded-xl bg-slate-800 p-1">
                    {[
                        { id: "desktop", label: "Desktop", icon: Monitor },
                        { id: "tablet", label: "Tablet", icon: Tablet },
                        { id: "mobile", label: "Mobile", icon: Smartphone },
                    ].map((opt) => {
                        const IconComp = opt.icon;
                        return (
                            <button
                                key={opt.id}
                                type="button"
                                onClick={() => setDevice(opt.id)}
                                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                                    device === opt.id
                                        ? "bg-[#EA580C] text-white"
                                        : "text-slate-300 hover:bg-slate-700"
                                }`}
                            >
                                <IconComp size={13} />
                                {opt.label}
                            </button>
                        );
                    })}
                </div>

                <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                >
                    <X size={14} />
                    Close Preview
                </button>
            </div>

            <div className="flex-1 overflow-auto p-6">
                <div
                    style={{ width: WIDTH_BY_DEVICE[device], containerType: "inline-size" }}
                    className="mx-auto min-h-full overflow-hidden rounded-xl bg-white shadow-2xl transition-all"
                >
                    <WebsiteRenderer
                        templateSlug={templateMeta?.slug || ""}
                        config={previewProjection}
                        editor={statePreview !== "auto"}
                    />
                </div>
            </div>
        </div>
    );
}
