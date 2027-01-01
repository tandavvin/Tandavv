// src/features/admin-template-studio/add-panel/AddPanel.jsx

import { useState } from "react";
import { Search } from "lucide-react";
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
    onChangeTab,
    onInsert,
}) {
    const [query, setQuery] = useState("");

    return (
        <div className="animate-fadeIn flex h-full min-h-0 flex-col">
            <div className="space-y-3 p-4 pb-3">
                {/* Three Add tabs: Elements, Containers, Sections */}
                <div className="grid grid-cols-3 gap-1 rounded-xl border border-gray-200 bg-gray-50 p-1">
                    {TABS.map((tab) => {
                        const active = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => onChangeTab?.(tab.id)}
                                className={`cursor-pointer rounded-lg py-1.5 text-xs font-semibold transition ${
                                    active
                                        ? "bg-white text-orange-600 shadow-xs"
                                        : "text-gray-500 hover:text-gray-900"
                                }`}
                            >
                                {tab.label}
                            </button>
                        );
                    })}
                </div>

                <div className="relative">
                    <Search
                        size={13}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={`Search ${activeTab}...`}
                        className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2 pl-8 pr-3 text-xs outline-none transition focus:border-orange-500 focus:bg-white"
                    />
                </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 [scrollbar-width:thin] [scrollbar-color:#d1d5db_transparent]">
                {activeTab === "elements" && (
                    <ElementsTab query={query} onInsert={onInsert} />
                )}
                {activeTab === "containers" && (
                    <ContainersTab query={query} onInsert={onInsert} />
                )}
                {activeTab === "sections" && (
                    <SectionsTab query={query} onInsert={onInsert} />
                )}
            </div>
        </div>
    );
}
