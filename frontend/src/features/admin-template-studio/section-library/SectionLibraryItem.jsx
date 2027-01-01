// src/features/admin-template-studio/section-library/SectionLibraryItem.jsx

import { Layers, Plus, Trash2 } from "lucide-react";

export default function SectionLibraryItem({ entry, onInsert, onDelete }) {
    return (
        <div className="group flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-white p-2.5 transition hover:border-orange-200 hover:bg-orange-50/30">
            <button
                type="button"
                onClick={() => onInsert?.(entry)}
                className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
            >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 group-hover:bg-orange-100 group-hover:text-[#EA580C]">
                    <Layers size={14} />
                </div>
                <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-slate-800">
                        {entry.name}
                    </p>
                    <p className="truncate text-[10px] text-slate-400">
                        {entry.category} · {entry.sectionType} ({entry.elementCount || 1} items)
                    </p>
                </div>
            </button>

            <div className="flex items-center gap-1">
                <button
                    type="button"
                    title="Insert into active page"
                    onClick={() => onInsert?.(entry)}
                    className="rounded-lg bg-orange-50 p-1.5 text-[#EA580C] hover:bg-[#EA580C] hover:text-white"
                >
                    <Plus size={12} />
                </button>
                <button
                    type="button"
                    title="Delete from library"
                    onClick={() => onDelete?.(entry.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500"
                >
                    <Trash2 size={12} />
                </button>
            </div>
        </div>
    );
}
