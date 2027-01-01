// src/features/admin-template-studio/add-panel/ElementsTab.jsx

import {
    Heading1,
    AlignLeft,
    MousePointer2,
    Image,
    Sparkles,
    Video,
    Tag,
    ListChecks,
    Minus,
    MoveVertical,
    Mail,
    Plus,
    Store,
    ShoppingCart,
    Lock,
} from "lucide-react";
import { STUDIO_ELEMENTS } from "../registry/elementRegistry";
import { startStudioDrag } from "../canvas/DragDropManager";

const ICONS = {
    Heading1,
    AlignLeft,
    MousePointer2,
    Image,
    Sparkles,
    Video,
    Tag,
    ListChecks,
    Minus,
    MoveVertical,
    Mail,
    Store,
    ShoppingCart,
    Lock,
};

export default function ElementsTab({ query = "", onInsert }) {
    const q = query.trim().toLowerCase();
    const filtered = STUDIO_ELEMENTS.filter(
        (el) =>
            !q ||
            el.label.toLowerCase().includes(q) ||
            el.description.toLowerCase().includes(q) ||
            el.category.toLowerCase().includes(q)
    );

    if (filtered.length === 0) {
        return (
            <p className="py-6 text-center text-xs text-slate-400">
                No elements match &ldquo;{query}&rdquo;.
            </p>
        );
    }

    return (
        <div className="grid grid-cols-1 gap-2">
            {filtered.map((item) => {
                const Icon = ICONS[item.iconName] || Sparkles;
                return (
                    <button
                        key={item.id}
                        type="button"
                        draggable
                        onDragStart={(e) =>
                            startStudioDrag(e, { category: "elements", itemId: item.id })
                        }
                        onClick={() => onInsert?.("elements", item.id)}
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
