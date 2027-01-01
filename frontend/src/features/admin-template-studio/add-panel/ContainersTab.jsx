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

export default function ContainersTab({
    query = "",
    sidebarTheme = "light",
    disabledInsert = false,
    onInsert,
}) {
    const isDark = sidebarTheme === "dark";
    const q = query.trim().toLowerCase();
    const filtered = STUDIO_CONTAINERS.filter(
        (c) =>
            !q ||
            c.label.toLowerCase().includes(q) ||
            c.description.toLowerCase().includes(q)
    );

    if (filtered.length === 0) {
        return (
            <p
                className={`py-6 text-center text-xs ${
                    isDark ? "text-neutral-500" : "text-gray-400"
                }`}
            >
                No containers match &ldquo;{query}&rdquo;.
            </p>
        );
    }

    return (
        <div className="grid grid-cols-1 gap-1.5">
            {filtered.map((item) => {
                const Icon = ICONS[item.iconName] || Square;
                return (
                    <button
                        key={item.id}
                        type="button"
                        disabled={disabledInsert}
                        draggable={!disabledInsert}
                        onDragStart={(e) =>
                            !disabledInsert &&
                            startStudioDrag(e, { category: "containers", itemId: item.id })
                        }
                        onClick={() => !disabledInsert && onInsert?.("containers", item.id)}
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
                            <p className="text-xs font-semibold">{item.label}</p>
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
    );
}
