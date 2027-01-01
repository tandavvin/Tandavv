// src/features/admin-template-studio/page-manager/PageSettings.jsx

import { useState } from "react";
import { ArrowLeft, Home, Eye, EyeOff } from "lucide-react";

export default function PageSettings({
    page,
    onBack,
    onRename,
    onUpdateSlug,
    onSetHomepage,
    onToggleNav,
    onUpdateSeo,
}) {
    const [slugDraft, setSlugDraft] = useState(page?.slug || "");
    if (!page) return null;

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                <button
                    type="button"
                    onClick={onBack}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                    <ArrowLeft size={13} />
                    All Pages
                </button>
                <span className="text-[11px] font-bold text-[#EA580C]">Page Settings</span>
            </div>

            <div className="space-y-3">
                <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Page Name
                    </label>
                    <input
                        type="text"
                        value={page.name || ""}
                        onChange={(e) => onRename?.(page.id, e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-[#EA580C]"
                    />
                </div>

                <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Page URL Slug
                    </label>
                    <div className="flex gap-1.5">
                        <input
                            type="text"
                            disabled={page.isHomePage}
                            value={page.isHomePage ? "/" : slugDraft}
                            onChange={(e) => setSlugDraft(e.target.value)}
                            className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-[#EA580C] disabled:bg-slate-100 disabled:text-slate-400"
                        />
                        {!page.isHomePage && (
                            <button
                                type="button"
                                onClick={() => onUpdateSlug?.(page.id, slugDraft)}
                                className="rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#EA580C]"
                            >
                                Apply
                            </button>
                        )}
                    </div>
                </div>

                <div className="flex flex-col gap-2 pt-1">
                    <button
                        type="button"
                        onClick={() => onToggleNav?.(page.id)}
                        className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                        <span>Show in Navbar</span>
                        {page.showInNav === false ? (
                            <span className="inline-flex items-center gap-1 text-slate-400">
                                <EyeOff size={13} /> Hidden
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1 text-emerald-600">
                                <Eye size={13} /> Visible
                            </span>
                        )}
                    </button>

                    {!page.isHomePage && (
                        <button
                            type="button"
                            onClick={() => onSetHomepage?.(page.id)}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-semibold text-[#EA580C] hover:bg-orange-100"
                        >
                            <Home size={13} />
                            Set as Homepage
                        </button>
                    )}
                </div>
            </div>

            <div className="space-y-2.5 border-t border-slate-200 pt-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Page SEO
                </p>
                <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        SEO Meta Title
                    </label>
                    <input
                        type="text"
                        value={page.seo?.title || ""}
                        onChange={(e) => onUpdateSeo?.(page.id, { title: e.target.value })}
                        placeholder={`${page.name} | Store`}
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-[#EA580C]"
                    />
                </div>
                <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        SEO Description
                    </label>
                    <textarea
                        rows={3}
                        value={page.seo?.description || ""}
                        onChange={(e) => onUpdateSeo?.(page.id, { description: e.target.value })}
                        placeholder="Describe this page for search engines..."
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-[#EA580C]"
                    />
                </div>
                <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Social Share Image URL
                    </label>
                    <input
                        type="text"
                        value={page.seo?.ogImage || ""}
                        onChange={(e) => onUpdateSeo?.(page.id, { ogImage: e.target.value })}
                        placeholder="https://..."
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-[#EA580C]"
                    />
                </div>
            </div>
        </div>
    );
}
