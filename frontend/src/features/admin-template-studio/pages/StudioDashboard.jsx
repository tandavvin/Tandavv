// src/features/admin-template-studio/pages/StudioDashboard.jsx

import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    AlertCircle,
    Archive,
    ArchiveRestore,
    ArrowRight,
    Copy,
    Edit3,
    LayoutTemplate,
    Loader2,
    PanelsTopLeft,
    Plus,
    Search,
} from "lucide-react";
import {
    archiveStudioTemplate,
    duplicateStudioTemplate,
    listStudioTemplates,
    restoreArchivedStudioTemplate,
    updateStudioTemplateMetadata,
} from "../services/studioService";
import {
    buildPortalUrl,
    getHostType,
    getStudioRoute,
} from "../../../utils/portalHost";

const STATUS_TABS = [
    { id: "all", label: "All" },
    { id: "published", label: "Published" },
    { id: "draft", label: "Draft" },
    { id: "unpublished", label: "Unpublished" },
    { id: "archived", label: "Archived" },
];

const STATUS_PILL = {
    published: "bg-emerald-600 text-white",
    unpublished: "bg-slate-600 text-white",
    archived: "bg-red-700 text-white",
    draft: "bg-amber-600 text-white",
};

export default function StudioDashboard() {
    const navigate = useNavigate();
    const isStudioPortal = getHostType() === "studio";
    const [templates, setTemplates] = useState([]);
    const [categories, setCategories] = useState([]);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [categoryFilter, setCategoryFilter] = useState("all");
    const [sortOrder, setSortOrder] = useState("updated_desc");
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState("");
    const [error, setError] = useState("");
    const [reloadTick, setReloadTick] = useState(0);

    const refresh = useCallback(() => setReloadTick((n) => n + 1), []);

    useEffect(() => {
        let cancelled = false;
        const timer = setTimeout(async () => {
            try {
                const res = await listStudioTemplates({
                    search,
                    status: statusFilter,
                    category: categoryFilter,
                    sort: sortOrder,
                    limit: 50,
                });
                if (!cancelled) {
                    setTemplates(Array.isArray(res?.data) ? res.data : []);
                    if (Array.isArray(res?.categories)) {
                        setCategories(res.categories);
                    }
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
        }, 160);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [search, statusFilter, categoryFilter, sortOrder, reloadTick]);

    const handleDuplicate = async (tpl) => {
        try {
            setBusyId(tpl._id);
            const dup = await duplicateStudioTemplate(tpl._id, {
                name: `${tpl.name} Copy`,
            });
            refresh();
            if (dup?._id) {
                navigate(getStudioRoute(`/${dup._id}`));
            }
        } catch (err) {
            setError(err.message || "Failed to duplicate template.");
        } finally {
            setBusyId("");
        }
    };

    const handleRename = async (tpl) => {
        const nextName = window.prompt("Rename template:", tpl.name);
        if (!nextName || !nextName.trim() || nextName.trim() === tpl.name) return;
        try {
            setBusyId(tpl._id);
            await updateStudioTemplateMetadata(tpl._id, { name: nextName.trim() });
            refresh();
        } catch (err) {
            setError(err.message || "Failed to rename template.");
        } finally {
            setBusyId("");
        }
    };

    const handleArchiveToggle = async (tpl) => {
        const isArchived = tpl.status === "archived" || tpl.isActive === false;
        try {
            setBusyId(tpl._id);
            if (isArchived) {
                await restoreArchivedStudioTemplate(tpl._id);
            } else {
                await archiveStudioTemplate(tpl._id);
            }
            refresh();
        } catch (err) {
            setError(err.message || "Failed to update archive status.");
        } finally {
            setBusyId("");
        }
    };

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
                        Manage multi-page templates, inspect versions & audit logs, duplicate safely, and publish immutable releases.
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

            {/* Filters, Search & Sort */}
            <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-1.5">
                    {STATUS_TABS.map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setStatusFilter(tab.id)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                statusFilter === tab.id
                                    ? "bg-[#EA580C] text-white"
                                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <div className="relative min-w-[200px] flex-1">
                        <Search
                            size={15}
                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search templates..."
                            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-[#EA580C]"
                        />
                    </div>

                    <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-[#EA580C]"
                    >
                        <option value="all">All Categories</option>
                        {categories.map((c) => (
                            <option key={c} value={c}>
                                {c}
                            </option>
                        ))}
                    </select>

                    <select
                        value={sortOrder}
                        onChange={(e) => setSortOrder(e.target.value)}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-[#EA580C]"
                    >
                        <option value="updated_desc">Recently Updated</option>
                        <option value="newest">Newest Created</option>
                        <option value="oldest">Oldest First</option>
                        <option value="name_asc">Name (A-Z)</option>
                    </select>
                </div>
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
                        No templates match your filters
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Create a new template or clear status/category filters to view all templates.
                    </p>
                </div>
            ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {templates.map((tpl) => {
                        const statusKey =
                            tpl.status ||
                            (tpl.isActive === false
                                ? "archived"
                                : tpl.isPublished
                                  ? "published"
                                  : "draft");
                        const isArchived = statusKey === "archived";

                        return (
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
                                        className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ${
                                            STATUS_PILL[statusKey] || STATUS_PILL.draft
                                        }`}
                                    >
                                        {statusKey}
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

                                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                                        <span>
                                            {tpl.publishedRevision
                                                ? `Pub Rev #${tpl.publishedRevision}`
                                                : `Draft Rev #${tpl.draftRevision || 1}`}
                                        </span>
                                        <span>
                                            {tpl.updatedAt
                                                ? new Date(tpl.updatedAt).toLocaleDateString()
                                                : ""}
                                        </span>
                                    </div>

                                    <div className="mt-3 flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => navigate(getStudioRoute(`/${tpl._id}`))}
                                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2 text-xs font-bold text-white transition hover:bg-[#EA580C]"
                                        >
                                            Open Studio
                                            <ArrowRight size={13} />
                                        </button>
                                        <button
                                            type="button"
                                            disabled={busyId === tpl._id}
                                            onClick={() => handleDuplicate(tpl)}
                                            title="Duplicate template"
                                            className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                                        >
                                            <Copy size={14} />
                                        </button>
                                        <button
                                            type="button"
                                            disabled={busyId === tpl._id}
                                            onClick={() => handleRename(tpl)}
                                            title="Rename template"
                                            className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                                        >
                                            <Edit3 size={14} />
                                        </button>
                                        <button
                                            type="button"
                                            disabled={busyId === tpl._id}
                                            onClick={() => handleArchiveToggle(tpl)}
                                            title={isArchived ? "Restore from archive" : "Archive template"}
                                            className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                                        >
                                            {isArchived ? <ArchiveRestore size={14} /> : <Archive size={14} />}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
