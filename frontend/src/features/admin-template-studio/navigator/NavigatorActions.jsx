// src/features/admin-template-studio/navigator/NavigatorActions.jsx

import { Trash2 } from "lucide-react";

export default function NavigatorActions({
    confirmDeleteNode,
    onCancelDelete,
    onConfirmDelete,
    sidebarTheme = "light",
}) {
    if (!confirmDeleteNode) return null;
    const isDark = sidebarTheme === "dark";

    return (
        <div className="fixed inset-0 z-[115] flex items-center justify-center bg-black/50 p-4">
            <div
                className={`w-full max-w-sm rounded-xl border p-5 shadow-2xl ${
                    isDark
                        ? "border-neutral-700 bg-[#1f1f1f] text-neutral-100"
                        : "border-gray-200 bg-white text-gray-900"
                }`}
            >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-500/15 text-red-500">
                    <Trash2 size={18} />
                </div>

                <h4 className="mt-3 text-sm font-bold">
                    Delete &ldquo;{confirmDeleteNode.label}&rdquo;?
                </h4>
                <p
                    className={`mt-1.5 text-xs leading-5 ${
                        isDark ? "text-neutral-400" : "text-gray-500"
                    }`}
                >
                    {confirmDeleteNode.nodeType === "page"
                        ? "This page and all of its nested sections and content will be removed from the template."
                        : "This node and any nested children inside it will be removed. You can undo with Ctrl+Z."}
                </p>

                <div className="mt-5 flex justify-end gap-2">
                    <button
                        type="button"
                        onClick={onCancelDelete}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                            isDark
                                ? "border-neutral-700 text-neutral-300 hover:bg-neutral-800"
                                : "border-gray-200 text-gray-600 hover:bg-gray-50"
                        }`}
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={() => onConfirmDelete?.(confirmDeleteNode.nodeId)}
                        className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                    >
                        Delete
                    </button>
                </div>
            </div>
        </div>
    );
}
