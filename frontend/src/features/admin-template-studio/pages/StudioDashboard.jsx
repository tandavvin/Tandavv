// src/features/admin-template-studio/pages/StudioDashboard.jsx

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    PanelsTopLeft,
    Plus,
    Search,
    LayoutTemplate,
    ArrowRight,
    Loader2,
    AlertCircle,
} from "lucide-react";
import { listStudioTemplates } from "../services/studioService";
import {
    buildPortalUrl,
    getHostType,
    getStudioRoute,
} from "../../../utils/portalHost";

export default function StudioDashboard() {
    const navigate = useNavigate();
    const isStudioPortal = getHostType() === "studio";
    const [templates, setTemplates] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;
        const timer = setTimeout(async () => {
            try {
                const res = await listStudioTemplates({ search, limit: 30 });
                if (!cancelled) {
                    setTemplates(Array.isArray(res?.data) ? res.data : []);
                    setError("");
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err.message || "Failed to load templates.");
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }, 180);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [search]);

    return (
        <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#EA580C]">
                        <LayoutTemplate size={12} />
                        Admin Template Studio
                    </div>
                    <h1 className="mt-2 text-2xl font-bold text-slate-900">
                        Design & Publish Storefront Templates
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Build reusable multi-page templates, inspect element hierarchies, bind API feeds, and publish to the marketplace.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {isStudioPortal && (
                        <a
                            href={buildPortalUrl("admin", "/admin/templates")}
                            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                            Admin Dashboard
                        </a>
                    )}
                    <button
                        type="button"
                        onClick={() => navigate(getStudioRoute("/create"))}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700"
                    >
                        <Plus size={16} />
                        Create Template
                    </button>
                </div>
            </div>

            <div className="relative max-w-md">
                <Search
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search templates by name or slug..."
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#EA580C]"
                />
            </div>

            {error && (
                <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    <AlertCircle size={16} />
                    {error}
                </div>
            )}

            {loading ? (
                <div className="flex items-center justify-center py-16 text-sm text-slate-500">
                    <Loader2 size={18} className="mr-2 animate-spin text-[#EA580C]" />
                    Loading templates...
                </div>
            ) : templates.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                    <PanelsTopLeft size={32} className="mx-auto text-slate-300" />
                    <h2 className="mt-3 text-base font-bold text-slate-900">
                        No templates found
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Create your first template in the Admin Studio to get started.
                    </p>
                </div>
            ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {templates.map((tpl) => (
                        <div
                            key={tpl._id}
                            className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:border-orange-200 hover:shadow-md"
                        >
                            <div className="relative aspect-[16/10] bg-slate-100">
                                {tpl.thumbnail ? (
                                    <img
                                        src={tpl.thumbnail}
                                        alt={tpl.name}
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <div className="flex h-full items-center justify-center text-slate-300">
                                        <PanelsTopLeft size={32} />
                                    </div>
                                )}
                                <span
                                    className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                                        tpl.isPublished
                                            ? "bg-emerald-600 text-white"
                                            : "bg-slate-800 text-white"
                                    }`}
                                >
                                    {tpl.isPublished ? "Published" : "Draft"}
                                </span>
                            </div>

                            <div className="flex flex-1 flex-col p-4">
                                <div className="flex items-center justify-between gap-2">
                                    <h3 className="truncate text-base font-bold text-slate-900">
                                        {tpl.name}
                                    </h3>
                                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                        v{tpl.version || "1.0.0"}
                                    </span>
                                </div>
                                <p className="mt-1 text-xs font-medium text-slate-500">
                                    {tpl.category} · /{tpl.slug}
                                </p>
                                <p className="mt-2 line-clamp-2 flex-1 text-xs text-slate-600">
                                    {tpl.description || "No description provided."}
                                </p>

                                <button
                                    type="button"
                                    onClick={() =>
                                        navigate(getStudioRoute(`/${tpl._id}`))
                                    }
                                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white transition hover:bg-[#EA580C]"
                                >
                                    Open in Studio
                                    <ArrowRight size={14} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
