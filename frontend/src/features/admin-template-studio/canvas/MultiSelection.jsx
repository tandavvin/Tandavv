// src/features/admin-template-studio/canvas/MultiSelection.jsx

import { Copy, Files, Trash2, X } from "lucide-react";

export default function MultiSelection({
    count = 0,
    onCopy,
    onDuplicate,
    onDelete,
    onClear,
}) {
    if (count <= 1) return null;

    return (
        <div className="sticky top-2 z-40 mx-auto mb-3 flex w-fit shrink-0 items-center gap-2 rounded-full border border-orange-300 bg-slate-900 px-3.5 py-1.5 text-xs text-white shadow-xl">
            <span className="font-bold text-orange-400">
                {count} Sections Selected
            </span>

            <div className="flex items-center gap-1 border-l border-slate-700 pl-2">
                <button
                    type="button"
                    title="Copy selected (Ctrl+C)"
                    onClick={onCopy}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold hover:bg-slate-800"
                >
                    <Copy size={12} />
                    Copy
                </button>
                <button
                    type="button"
                    title="Duplicate selected (Ctrl+D)"
                    onClick={onDuplicate}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold hover:bg-slate-800"
                >
                    <Files size={12} />
                    Duplicate
                </button>
                <button
                    type="button"
                    title="Delete selected (Delete)"
                    onClick={onDelete}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-red-400 hover:bg-slate-800"
                >
                    <Trash2 size={12} />
                    Delete
                </button>
                <button
                    type="button"
                    title="Clear multi-selection"
                    onClick={onClear}
                    className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                    <X size={12} />
                </button>
            </div>
        </div>
    );
}
