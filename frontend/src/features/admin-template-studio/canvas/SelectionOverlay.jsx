// src/features/admin-template-studio/canvas/SelectionOverlay.jsx

import {
    Layers,
    ArrowUp,
    ArrowDown,
    Trash2,
    Copy,
    Files,
    BookmarkPlus,
} from "lucide-react";

export default function SelectionOverlay({
    selectedLabel,
    canMove = false,
    canDelete = false,
    canCopy = false,
    canSaveToLibrary = false,
    onMoveUp,
    onMoveDown,
    onCopy,
    onDuplicate,
    onSaveToLibrary,
    onDelete,
}) {
    if (!selectedLabel) return null;

    return (
        <div className="pointer-events-auto sticky top-2 z-30 mx-auto mb-3 flex w-fit shrink-0 items-center gap-2 rounded-full border border-orange-200 bg-white/95 px-3 py-1.5 text-xs shadow-md backdrop-blur">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#EA580C]">
                <Layers size={12} />
                {selectedLabel}
            </span>

            {canCopy && (
                <div className="flex items-center gap-0.5 border-l border-slate-200 pl-2">
                    <button
                        type="button"
                        title="Copy (Ctrl+C)"
                        onClick={onCopy}
                        className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    >
                        <Copy size={12} />
                    </button>
                    <button
                        type="button"
                        title="Duplicate (Ctrl+D)"
                        onClick={onDuplicate}
                        className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    >
                        <Files size={12} />
                    </button>
                    {canSaveToLibrary && (
                        <button
                            type="button"
                            title="Save section to reusable library"
                            onClick={onSaveToLibrary}
                            className="rounded p-1 text-slate-500 hover:bg-orange-50 hover:text-[#EA580C]"
                        >
                            <BookmarkPlus size={12} />
                        </button>
                    )}
                </div>
            )}

            {canMove && (
                <div className="flex items-center gap-0.5 border-l border-slate-200 pl-2">
                    <button
                        type="button"
                        title="Move section up"
                        onClick={onMoveUp}
                        className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    >
                        <ArrowUp size={12} />
                    </button>
                    <button
                        type="button"
                        title="Move section down"
                        onClick={onMoveDown}
                        className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    >
                        <ArrowDown size={12} />
                    </button>
                </div>
            )}

            {canDelete && (
                <button
                    type="button"
                    title="Delete selected (Delete)"
                    onClick={onDelete}
                    className="rounded p-1 text-red-500 hover:bg-red-50"
                >
                    <Trash2 size={12} />
                </button>
            )}
        </div>
    );
}
