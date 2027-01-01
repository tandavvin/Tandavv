// src/features/admin-template-studio/navigator/NavigatorSearch.jsx

import { Search, X } from "lucide-react";

export function HighlightMatchText({ text = "", query = "" }) {
    const str = String(text || "");
    const q = String(query || "").trim();
    if (!q) return str;

    const idx = str.toLowerCase().indexOf(q.toLowerCase());
    if (idx < 0) return str;

    return (
        <>
            {str.slice(0, idx)}
            <mark className="rounded bg-[#ECB150]/40 px-0.5 text-inherit">
                {str.slice(idx, idx + q.length)}
            </mark>
            {str.slice(idx + q.length)}
        </>
    );
}

export default function NavigatorSearch({
    value = "",
    onChange,
    sidebarTheme = "light",
    placeholder = "Filter pages, sections, elements...",
}) {
    const isDark = sidebarTheme === "dark";

    return (
        <div
            className={`border-b px-2.5 py-2 ${
                isDark ? "border-neutral-800 bg-[#171717]" : "border-gray-100 bg-white"
            }`}
        >
            <div className="relative">
                <Search
                    size={12}
                    className={`pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 ${
                        isDark ? "text-neutral-500" : "text-gray-400"
                    }`}
                />
                <input
                    type="text"
                    value={value}
                    onChange={(e) => onChange?.(e.target.value)}
                    placeholder={placeholder}
                    className={`w-full rounded-md border py-1.5 pl-7 pr-7 text-xs outline-none transition ${
                        isDark
                            ? "border-neutral-700 bg-neutral-900 text-neutral-100 placeholder:text-neutral-500 focus:border-[#EA580C]"
                            : "border-gray-200 bg-gray-50 text-gray-900 placeholder:text-gray-400 focus:border-[#EA580C] focus:bg-white"
                    }`}
                />
                {value && (
                    <button
                        type="button"
                        aria-label="Clear search"
                        onClick={() => onChange?.("")}
                        className={`absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 ${
                            isDark
                                ? "text-neutral-400 hover:bg-neutral-800 hover:text-white"
                                : "text-gray-400 hover:bg-gray-200 hover:text-gray-800"
                        }`}
                    >
                        <X size={11} />
                    </button>
                )}
            </div>
        </div>
    );
}
