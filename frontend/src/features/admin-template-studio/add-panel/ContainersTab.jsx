// src/features/admin-template-studio/add-panel/ContainersTab.jsx

import {
    Square,
    Rows2,
    Columns3,
    LayoutGrid,
    Component,
    Plus,
} from "lucide-react";
import { STUDIO_CONTAINERS } from "../registry/containerRegistry";
import { startStudioDrag } from "../canvas/DragDropManager";

const ICONS = {
    Square,
    Rows2,
    Columns3,
    LayoutGrid,
    Component,
};

export default function ContainersTab({ query = "", onInsert }) {
    const q = query.trim().toLowerCase();
    const filtered = STUDIO_CONTAINERS.filter(
        (c) =>
            !q ||
            c.label.toLowerCase().includes(q) ||
            c.description.toLowerCase().includes(q)
    );

    if (filtered.length === 0) {
        return (
            <p className="py-6 text-center text-xs text-slate-400">
                No containers match &ldquo;{query}&rdquo;.
            </p>
        );
    }

    return (
        <div className="grid grid-cols-1 gap-2">
            {filtered.map((item) => {
                const Icon = ICONS[item.iconName] || Square;
                return (
                    <button
                        key={item.id}
                        type="button"
                        draggable
                        onDragStart={(e) =>
                            startStudioDrag(e, { category: "containers", itemId: item.id })
                        }
                        onClick={() => onInsert?.("containers", item.id)}
                        className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2.5 text-left transition hover:border-[#EA580C] hover:bg-orange-50/40"
                    >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 group-hover:bg-orange-100 group-hover:text-[#EA580C]">
                            <Icon size={16} />
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-slate-900">
                                {item.label}
                            </p>
                            <p className="truncate text-[11px] text-slate-500">
                                {item.description}
                            </p>
                        </div>
                        <Plus
                            size={14}
                            className="shrink-0 text-slate-300 group-hover:text-[#EA580C]"
                        />
                    </button>
                );
            })}
        </div>
    );
}
