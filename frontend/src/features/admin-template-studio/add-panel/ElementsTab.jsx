// src/features/admin-template-studio/add-panel/ElementsTab.jsx

import { useState } from "react";
import {
    Heading1,
    AlignLeft,
    MousePointer2,
    Image,
    Star,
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
    Star,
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

export default function ElementsTab({
    query = "",
    sidebarTheme = "light",
    disabledInsert = false,
    onInsert,
}) {
    const [activeCategory, setActiveCategory] = useState("All");
    const isDark = sidebarTheme === "dark";

    const categories = ["All", ...new Set(STUDIO_ELEMENTS.map((el) => el.category).filter(Boolean))];
    const q = query.trim().toLowerCase();

    const filtered = STUDIO_ELEMENTS.filter((el) => {
        if (activeCategory !== "All" && el.category !== activeCategory) return false;
        if (!q) return true;
        return (
            el.label.toLowerCase().includes(q) ||
            el.description.toLowerCase().includes(q) ||
            el.category.toLowerCase().includes(q) ||
            el.elementKind.toLowerCase().includes(q)
        );
    });

    return (
        <div className="space-y-3">
            {/* Element Category Pills */}
            <div className="flex flex-wrap gap-1">
                {categories.map((cat) => {
                    const active = activeCategory === cat;
                    return (
                        <button
                            key={cat}
                            type="button"
                            onClick={() => setActiveCategory(cat)}
                            className={`rounded-md px-2 py-1 text-[10px] font-semibold transition ${
                                active
                                    ? "bg-[#EA580C] text-white"
                                    : isDark
                                    ? "bg-neutral-800 text-neutral-400 hover:bg-neutral-700 hover:text-white"
                                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                            }`}
                        >
                            {cat}
                        </button>
                    );
                })}
            </div>

            {filtered.length === 0 ? (
                <p
                    className={`py-6 text-center text-xs ${
                        isDark ? "text-neutral-500" : "text-gray-400"
                    }`}
                >
                    No elements match &ldquo;{query}&rdquo;.
                </p>
            ) : (
                <div className="grid grid-cols-1 gap-1.5">
                    {filtered.map((item) => {
                        const Icon = ICONS[item.iconName] || Star;
                        return (
                            <button
                                key={item.id}
                                type="button"
                                disabled={disabledInsert}
                                draggable={!disabledInsert}
                                onDragStart={(e) =>
                                    !disabledInsert &&
                                    startStudioDrag(e, { category: "elements", itemId: item.id })
                                }
                                onClick={() => !disabledInsert && onInsert?.("elements", item.id)}
                                className={`group flex items-center gap-2.5 rounded-lg border p-2 text-left transition disabled:cursor-not-allowed disabled:opacity-45 ${
                                    isDark
                                        ? "border-neutral-800 bg-neutral-900 text-neutral-100 hover:border-[#EA580C] hover:bg-neutral-800"
                                        : "border-gray-200 bg-white hover:border-[#EA580C] hover:bg-orange-50/40"
                                }`}
                            >
                                <div
                                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${
                                        isDark
                                            ? "bg-neutral-800 text-neutral-300 group-hover:bg-[#EA580C]/20 group-hover:text-[#EA580C]"
                                            : "bg-gray-100 text-gray-600 group-hover:bg-orange-100 group-hover:text-[#EA580C]"
                                    }`}
                                >
                                    <Icon size={15} />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5">
                                        <p className="truncate text-xs font-semibold">
                                            {item.label}
                                        </p>
                                        <span
                                            className={`rounded px-1 py-0.5 text-[9px] font-medium ${
                                                isDark
                                                    ? "bg-neutral-800 text-neutral-400"
                                                    : "bg-gray-100 text-gray-500"
                                            }`}
                                        >
                                            {item.category}
                                        </span>
                                    </div>
                                    <p
                                        className={`truncate text-[10px] ${
                                            isDark ? "text-neutral-400" : "text-gray-500"
                                        }`}
                                    >
                                        {item.description}
                                    </p>
                                </div>
                                <Plus
                                    size={13}
                                    className="shrink-0 opacity-40 group-hover:text-[#EA580C] group-hover:opacity-100"
                                />
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
