// src/features/admin-template-studio/components/SidebarToolbar.jsx

import {
    Plus,
    X,
    Search,
    ChevronsUpDown,
    ChevronsDownUp,
    ArrowUpDown,
} from "lucide-react";

export default function SidebarToolbar({
    modeLabel = "Project Explorer",
    isAddMode = false,
    showSearch = false,
    sortMode = "order",
    sidebarTheme = "light",
    onToggleSearch,
    onExpandAll,
    onCollapseAll,
    onToggleSortMode,
    onToggleAddMode,
}) {
    const isDark = sidebarTheme === "dark";

    const btnBase = isDark
        ? "rounded p-1 text-neutral-400 transition hover:bg-neutral-800 hover:text-white"
        : "rounded p-1 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900";

    return (
        <div
            className={`flex h-9 shrink-0 items-center justify-between border-b px-3 ${
                isDark
                    ? "border-neutral-800 bg-[#1e1e1e] text-neutral-300"
                    : "border-gray-200 bg-gray-50 text-gray-700"
            }`}
        >
            <span className="truncate text-[11px] font-bold uppercase tracking-wider">
                {modeLabel}
            </span>

            <div className="flex shrink-0 items-center gap-0.5">
                {!isAddMode && (
                    <>
                        <button
                            type="button"
                            title="Search Explorer"
                            aria-label="Search Explorer"
                            onClick={onToggleSearch}
                            className={`${btnBase} ${
                                showSearch ? "text-[#EA580C]" : ""
                            }`}
                        >
                            <Search size={13} />
                        </button>
                        <button
                            type="button"
                            title="Expand All"
                            aria-label="Expand All"
                            onClick={onExpandAll}
                            className={btnBase}
                        >
                            <ChevronsUpDown size={13} />
                        </button>
                        <button
                            type="button"
                            title="Collapse All"
                            aria-label="Collapse All"
                            onClick={onCollapseAll}
                            className={btnBase}
                        >
                            <ChevronsDownUp size={13} />
                        </button>
                        <button
                            type="button"
                            title={
                                sortMode === "alpha"
                                    ? "Sorted A-Z (click for document order)"
                                    : "Document order (click to sort A-Z)"
                            }
                            aria-label="Toggle sort order"
                            onClick={onToggleSortMode}
                            className={`${btnBase} ${
                                sortMode === "alpha" ? "text-[#ECB150]" : ""
                            }`}
                        >
                            <ArrowUpDown size={13} />
                        </button>
                    </>
                )}

                <button
                    type="button"
                    onClick={onToggleAddMode}
                    title={isAddMode ? "Close Add Panel" : "Add Element, Container, or Section"}
                    aria-label={isAddMode ? "Close Add Panel" : "Add to Website"}
                    className={`ml-1 flex h-6 w-6 items-center justify-center rounded transition ${
                        isAddMode
                            ? isDark
                                ? "bg-neutral-700 text-white hover:bg-neutral-600"
                                : "bg-gray-200 text-gray-800 hover:bg-gray-300"
                            : "bg-[#EA580C] text-white hover:bg-orange-700"
                    }`}
                >
                    {isAddMode ? <X size={13} /> : <Plus size={14} />}
                </button>
            </div>
        </div>
    );
}
