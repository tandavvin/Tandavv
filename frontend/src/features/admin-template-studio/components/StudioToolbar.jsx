// src/features/admin-template-studio/components/StudioToolbar.jsx

import { Monitor, Tablet, Smartphone, Undo2, Redo2 } from "lucide-react";

const VIEWPORTS = [
    { id: "desktop", label: "Desktop", icon: Monitor },
    { id: "tablet", label: "Tablet", icon: Tablet },
    { id: "mobile", label: "Mobile", icon: Smartphone },
];

export default function StudioToolbar({
    pages = [],
    selectedPageId,
    onSelectPage,
    viewport,
    onChangeViewport,
    canUndo,
    canRedo,
    onUndo,
    onRedo,
}) {
    return (
        <div className="flex flex-wrap items-center gap-2">
            {/* Page Switcher */}
            {pages.length > 0 && (
                <select
                    aria-label="Select page"
                    value={selectedPageId}
                    onChange={(e) => onSelectPage?.(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-[#EA580C]"
                >
                    {pages.map((p) => (
                        <option key={p.id} value={p.id}>
                            {p.name} ({p.slug})
                        </option>
                    ))}
                </select>
            )}

            {/* Undo / Redo */}
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                <button
                    type="button"
                    disabled={!canUndo}
                    onClick={onUndo}
                    title="Undo"
                    className="rounded-md p-1.5 text-slate-600 transition hover:bg-white disabled:opacity-35"
                >
                    <Undo2 size={14} />
                </button>
                <button
                    type="button"
                    disabled={!canRedo}
                    onClick={onRedo}
                    title="Redo"
                    className="rounded-md p-1.5 text-slate-600 transition hover:bg-white disabled:opacity-35"
                >
                    <Redo2 size={14} />
                </button>
            </div>

            {/* Viewport Switcher */}
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                {VIEWPORTS.map((vp) => {
                    const Icon = vp.icon;
                    const active = viewport === vp.id;
                    return (
                        <button
                            key={vp.id}
                            type="button"
                            title={vp.label}
                            onClick={() => onChangeViewport?.(vp.id)}
                            className={`rounded-md p-1.5 transition ${
                                active
                                    ? "bg-white text-[#EA580C] shadow-xs"
                                    : "text-slate-500 hover:text-slate-900"
                            }`}
                        >
                            <Icon size={14} />
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
