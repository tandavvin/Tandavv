// src/components/BusinessDashboard/Templates/TemplateFilters.jsx

import { Search, X, RotateCcw } from "lucide-react";

const PRICING_OPTIONS = [
    { value: "all", label: "All" },
    { value: "free", label: "Free" },
    { value: "paid", label: "Paid" },
];

const SORT_OPTIONS = [
    { value: "newest", label: "Newest" },
    { value: "price_asc", label: "Price: Low to High" },
    { value: "price_desc", label: "Price: High to Low" },
    { value: "oldest", label: "Oldest" },
];

export default function TemplateFilters({
    search,
    onSearchChange,
    category,
    onCategoryChange,
    categories = [],
    pricing,
    onPricingChange,
    sort,
    onSortChange,
    onReset,
    hasActiveFilters,
}) {
    const categoryOptions = ["all", ...categories];

    return (
        <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
            {/* Search + Pricing + Sort Row */}
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                {/* Search input */}
                <div className="relative flex-1 lg:max-w-md">
                    <Search
                        size={17}
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder="Search templates by name, industry, or style..."
                        className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-9 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#FF7200] focus:bg-white focus:outline-none"
                    />
                    {search && (
                        <button
                            type="button"
                            aria-label="Clear search"
                            onClick={() => onSearchChange("")}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                        >
                            <X size={14} />
                        </button>
                    )}
                </div>

                {/* Pricing Toggle + Sort */}
                <div className="flex flex-wrap items-center gap-3">
                    <div className="inline-flex rounded-xl border border-gray-200 bg-gray-50 p-1">
                        {PRICING_OPTIONS.map((option) => {
                            const active = pricing === option.value;
                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => onPricingChange(option.value)}
                                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                        active
                                            ? "bg-white text-[#FF7200] shadow-sm"
                                            : "text-gray-600 hover:text-gray-900"
                                    }`}
                                >
                                    {option.label}
                                </button>
                            );
                        })}
                    </div>

                    <select
                        aria-label="Sort templates"
                        value={sort}
                        onChange={(e) => onSortChange(e.target.value)}
                        className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 focus:border-[#FF7200] focus:outline-none"
                    >
                        {SORT_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>

                    {hasActiveFilters && (
                        <button
                            type="button"
                            onClick={onReset}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 transition hover:bg-gray-50 hover:text-gray-900"
                        >
                            <RotateCcw size={13} />
                            Reset
                        </button>
                    )}
                </div>
            </div>

            {/* Category Pills */}
            <div className="flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3">
                {categoryOptions.map((cat) => {
                    const isAll = cat === "all";
                    const active = category === cat;

                    return (
                        <button
                            key={cat}
                            type="button"
                            onClick={() => onCategoryChange(cat)}
                            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                                active
                                    ? "bg-[#FF7200] text-white"
                                    : "bg-gray-100 text-gray-600 hover:bg-orange-50 hover:text-[#FF7200]"
                            }`}
                        >
                            {isAll ? "All Categories" : cat}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
