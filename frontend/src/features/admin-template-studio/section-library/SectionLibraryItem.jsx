// src/features/admin-template-studio/section-library/SectionLibraryItem.jsx

import { useState } from "react";
import { Layers, Plus, Trash2, Files, Pencil, Check, X } from "lucide-react";

export default function SectionLibraryItem({
    entry,
    sidebarTheme = "light",
    onInsert,
    onRename,
    onDuplicate,
    onDelete,
}) {
    const [editing, setEditing] = useState(false);
    const [nameDraft, setNameDraft] = useState(entry.name || "");
    const isDark = sidebarTheme === "dark";

    const commitRename = (e) => {
        e.preventDefault();
        if (nameDraft.trim()) {
            onRename?.(entry.id, nameDraft.trim());
        }
        setEditing(false);
    };

    return (
        <div
            className={`group rounded-lg border p-2 transition ${
                isDark
                    ? "border-neutral-800 bg-neutral-900 text-neutral-100 hover:border-[#EA580C]"
                    : "border-gray-200 bg-white hover:border-orange-300 hover:bg-orange-50/30"
            }`}
        >
            {editing ? (
                <form onSubmit={commitRename} className="flex items-center gap-1">
                    <input
                        type="text"
                        autoFocus
                        value={nameDraft}
                        onChange={(e) => setNameDraft(e.target.value)}
                        className={`min-w-0 flex-1 rounded border px-2 py-1 text-xs outline-none ${
                            isDark
                                ? "border-neutral-700 bg-neutral-950 text-white"
                                : "border-gray-200 bg-white text-gray-900"
                        }`}
                    />
                    <button
                        type="submit"
                        className="rounded bg-[#EA580C] p-1 text-white hover:bg-orange-700"
                    >
                        <Check size={12} />
                    </button>
                    <button
                        type="button"
                        onClick={() => setEditing(false)}
                        className="rounded p-1 text-gray-400 hover:bg-gray-100"
                    >
                        <X size={12} />
                    </button>
                </form>
            ) : (
                <div className="flex items-start justify-between gap-2">
                    <button
                        type="button"
                        onClick={() => onInsert?.(entry)}
                        className="flex min-w-0 flex-1 items-start gap-2 text-left"
                    >
                        <div
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${
                                isDark
                                    ? "bg-neutral-800 text-neutral-300 group-hover:bg-[#EA580C]/20 group-hover:text-[#EA580C]"
                                    : "bg-gray-100 text-gray-600 group-hover:bg-orange-100 group-hover:text-[#EA580C]"
                            }`}
                        >
                            <Layers size={14} />
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold">{entry.name}</p>
                            <p
                                className={`truncate text-[10px] ${
                                    isDark ? "text-neutral-400" : "text-gray-400"
                                }`}
                            >
                                {entry.category} · {entry.sectionType} ({entry.elementCount || 1}{" "}
                                items)
                            </p>
                        </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-0.5">
                        <button
                            type="button"
                            title="Insert with fresh IDs"
                            onClick={() => onInsert?.(entry)}
                            className="rounded p-1 text-[#EA580C] hover:bg-orange-500/15"
                        >
                            <Plus size={12} />
                        </button>
                        <button
                            type="button"
                            title="Duplicate saved item"
                            onClick={() => onDuplicate?.(entry.id)}
                            className="rounded p-1 text-gray-400 hover:bg-gray-500/15 hover:text-current"
                        >
                            <Files size={11} />
                        </button>
                        <button
                            type="button"
                            title="Rename"
                            onClick={() => {
                                setNameDraft(entry.name || "");
                                setEditing(true);
                            }}
                            className="rounded p-1 text-gray-400 hover:bg-gray-500/15 hover:text-current"
                        >
                            <Pencil size={11} />
                        </button>
                        <button
                            type="button"
                            title="Delete from library"
                            onClick={() => onDelete?.(entry.id)}
                            className="rounded p-1 text-gray-400 hover:bg-red-500/15 hover:text-red-500"
                        >
                            <Trash2 size={11} />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
