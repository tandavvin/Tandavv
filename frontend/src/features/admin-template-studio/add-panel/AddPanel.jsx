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
        <div className="flex h-full min-h-0 flex-col">
            {/* Three required Add tabs: Elements, Containers, Sections */}
            <div className="grid grid-cols-3 gap-1 border-b border-slate-200 bg-slate-50 p-2">
                {TABS.map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => onChangeTab?.(tab.id)}
                            className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                                active
                                    ? "bg-white text-[#EA580C] shadow-xs"
                                    : "text-slate-600 hover:text-slate-900"
                            }`}
                        >
                            {tab.label}
                        </button>
                    );
                })}
            </div>

            <div className="border-b border-slate-100 p-2.5">
                <div className="relative">
                    <Search
                        size={13}
                        className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={`Search ${activeTab}...`}
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-2.5 text-xs outline-none focus:border-[#EA580C] focus:bg-white"
                    />
                </div>
            </div>

            <div className="studio-canvas-scroll min-h-0 flex-1 overflow-y-auto p-2.5">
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
