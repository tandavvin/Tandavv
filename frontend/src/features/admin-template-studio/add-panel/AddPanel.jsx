// src/features/admin-template-studio/add-panel/AddPanel.jsx

import { useState } from "react";
import { Search, Lock } from "lucide-react";
import ElementsTab from "./ElementsTab";
import ContainersTab from "./ContainersTab";
import SectionsTab from "./SectionsTab";

const TABS = [
    { id: "elements", label: "Elements" },
    { id: "containers", label: "Containers" },
    { id: "sections", label: "Sections" },
];

export default function AddPanel({
    activeTab = "elements",
    targetLabel = "",
    targetLocked = false,
    sidebarTheme = "light",
    onChangeTab,
    onInsert,
}) {
    const [query, setQuery] = useState("");
    const isDark = sidebarTheme === "dark";

    return (
        <div className="animate-fadeIn flex h-full min-h-0 flex-col">
            <div className="space-y-2.5 p-3 pb-2.5">
                {targetLocked ? (
                    <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-500">
                        <Lock size={12} className="shrink-0" />
                        Selected parent is locked. Unlock it to insert.
                    </div>
                ) : (
                    targetLabel && (
                        <div
                            className={`flex items-center justify-between rounded-md px-2.5 py-1 text-[10px] ${
                                isDark
                                    ? "bg-neutral-800/80 text-neutral-300"
                                    : "bg-gray-100 text-gray-600"
                            }`}
                        >
                            <span>Target:</span>
                            <span className="truncate font-semibold text-[#EA580C]">
                                {targetLabel}
                            </span>
                        </div>
                    )
                )}

                {/* Three Add tabs: Elements, Containers, Sections */}
                <div
                    className={`grid grid-cols-3 gap-1 rounded-lg border p-1 ${
                        isDark
                            ? "border-neutral-800 bg-neutral-900"
                            : "border-gray-200 bg-gray-50"
                    }`}
                >
                    {TABS.map((tab) => {
                        const active = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => onChangeTab?.(tab.id)}
                                className={`cursor-pointer rounded-md py-1 text-[11px] font-semibold transition ${
                                    active
                                        ? "bg-[#EA580C] text-white shadow-xs"
                                        : isDark
                                        ? "text-neutral-400 hover:text-white"
                                        : "text-gray-600 hover:text-gray-900"
                                }`}
                            >
                                {tab.label}
                            </button>
                        );
                    })}
                </div>

                <div className="relative">
                    <Search
                        size={12}
                        className={`pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 ${
                            isDark ? "text-neutral-500" : "text-gray-400"
                        }`}
                    />
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={`Search ${activeTab}...`}
                        className={`w-full rounded-lg border py-1.5 pl-7 pr-2.5 text-xs outline-none transition ${
                            isDark
                                ? "border-neutral-700 bg-neutral-900 text-neutral-100 placeholder:text-neutral-500 focus:border-[#EA580C]"
                                : "border-gray-200 bg-gray-50 text-gray-900 placeholder:text-gray-400 focus:border-[#EA580C] focus:bg-white"
                        }`}
                    />
                </div>
            </div>

            <div
                className={`min-h-0 flex-1 overflow-y-auto px-3 pb-4 [scrollbar-width:thin] ${
                    isDark
                        ? "[scrollbar-color:#404040_transparent]"
                        : "[scrollbar-color:#d1d5db_transparent]"
                }`}
            >
                {activeTab === "elements" && (
                    <ElementsTab
                        query={query}
                        sidebarTheme={sidebarTheme}
                        disabledInsert={targetLocked}
                        onInsert={onInsert}
                    />
                )}
                {activeTab === "containers" && (
                    <ContainersTab
                        query={query}
                        sidebarTheme={sidebarTheme}
                        disabledInsert={targetLocked}
                        onInsert={onInsert}
                    />
                )}
                {activeTab === "sections" && (
                    <SectionsTab
                        query={query}
                        sidebarTheme={sidebarTheme}
                        disabledInsert={targetLocked}
                        onInsert={onInsert}
                    />
                )}
            </div>
        </div>
    );
}
