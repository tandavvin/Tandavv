// src/features/admin-template-studio/add-panel/SectionsTab.jsx

import {
    PanelsTopLeft,
    PanelTop,
    ShoppingBag,
    Sparkles,
    MessageSquareQuote,
    CircleHelp,
    BadgeIndianRupee,
    Megaphone,
    Mail,
    PanelBottom,
    Plus,
} from "lucide-react";
import { STUDIO_SECTIONS } from "../registry/sectionRegistry";
import { startStudioDrag } from "../canvas/DragDropManager";

const ICONS = {
    PanelsTopLeft,
    PanelTop,
    ShoppingBag,
    Sparkles,
    MessageSquareQuote,
    CircleHelp,
    BadgeIndianRupee,
    Megaphone,
    Mail,
    PanelBottom,
};

export default function SectionsTab({ query = "", onInsert }) {
    const q = query.trim().toLowerCase();
    const filtered = STUDIO_SECTIONS.filter(
        (s) =>
            !q ||
            s.label.toLowerCase().includes(q) ||
            s.description.toLowerCase().includes(q) ||
            s.category.toLowerCase().includes(q)
    );

    if (filtered.length === 0) {
        return (
            <p className="py-6 text-center text-xs text-slate-400">
                No sections match &ldquo;{query}&rdquo;.
            </p>
        );
    }

    return (
        <div className="grid grid-cols-1 gap-2">
            {filtered.map((item) => {
                const Icon = ICONS[item.iconName] || PanelsTopLeft;
                return (
                    <button
                        key={item.id}
                        type="button"
                        draggable
                        onDragStart={(e) =>
                            startStudioDrag(e, { category: "sections", itemId: item.id })
                        }
                        onClick={() => onInsert?.("sections", item.id)}
                        className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2.5 text-left transition hover:border-[#EA580C] hover:bg-orange-50/40"
                    >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 group-hover:bg-orange-100 group-hover:text-[#EA580C]">
                            <Icon size={16} />
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                                <p className="text-xs font-semibold text-slate-900">
                                    {item.label}
                                </p>
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold text-slate-500">
                                    {item.category}
                                </span>
                            </div>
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
