// Editor/Sidebar/AddComponentTab.jsx

import { useMemo, useState } from "react";
import {
    Heading1,
    AlignLeft,
    Tag,
    Sparkles,
    ListChecks,
    BellRing,
    Minus,
    MoveVertical,
    MousePointer2,
    RectangleHorizontal,
    Columns2,
    Megaphone,
    Share2,
    Navigation,
    PanelTop,
    Layers,
    Moon,
    Minimize2,
    PanelsTopLeft,
    AlignCenter,
    Palette,
    Clapperboard,
    ShoppingBag,
    UserCheck,
    Store,
    Images,
    CreditCard,
    LayoutGrid,
    BadgeIndianRupee,
    BarChart3,
    Users,
    Image,
    Video,
    Award,
    Layout,
    Rows3,
    Grid2X2,
    Mail,
    Send,
    CircleHelp,
    Timer,
    BookOpen,
    MessageSquareQuote,
    FileText,
    PanelBottom,
    Search,
    X,
    GripVertical,
    Plus,
    Blocks,
} from "lucide-react";
import {
    ADD_ELEMENT_CATEGORIES,
    ADD_ELEMENT_LIBRARY,
} from "../elementCatalog";

const ICON_MAP = {
    Heading1,
    AlignLeft,
    Tag,
    Sparkles,
    ListChecks,
    BellRing,
    Minus,
    MoveVertical,
    MousePointer2,
    RectangleHorizontal,
    Columns2,
    Megaphone,
    Share2,
    Navigation,
    PanelTop,
    Layers,
    Moon,
    Minimize2,
    PanelsTopLeft,
    AlignCenter,
    Palette,
    Clapperboard,
    ShoppingBag,
    UserCheck,
    Store,
    Images,
    CreditCard,
    LayoutGrid,
    BadgeIndianRupee,
    BarChart3,
    Users,
    Image,
    Video,
    Award,
    Layout,
    Rows3,
    Grid2X2,
    Mail,
    Send,
    CircleHelp,
    Timer,
    BookOpen,
    MessageSquareQuote,
    FileText,
    PanelBottom,
};

function MiniDesignBadge({ item }) {
    if (item.actionType === "navbar_preset") {
        const dark = item.presetId === "dark";
        const pill = item.presetId === "capsule" || item.presetId === "glass";
        return (
            <div
                className={`mt-2 flex h-5 w-full items-center justify-between px-2 text-[8px] font-bold ${
                    pill ? "rounded-full" : "rounded-md"
                } ${
                    dark
                        ? "bg-gray-900 text-white"
                        : item.presetId === "glass"
                            ? "border border-sky-200 bg-sky-50/70 text-gray-700"
                            : item.presetId === "minimal"
                                ? "border border-dashed border-gray-300 bg-transparent text-gray-600"
                                : "border border-gray-200 bg-gray-50 text-gray-700"
                }`}
            >
                <span>LOGO</span>
                <span className="h-1.5 w-6 rounded-full bg-orange-500/80" />
            </div>
        );
    }

    if (item.actionType === "hero_variant") {
        return (
            <span className="mt-2 inline-block rounded bg-orange-50 px-1.5 py-0.5 text-[9px] font-semibold text-orange-700">
                Hero Layout
            </span>
        );
    }

    return null;
}

export default function AddComponentTab({
    onSelectComponent,
    selectedSectionType,
}) {
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("All");

    const filteredItems = useMemo(() => {
        const cleanSearch = searchQuery.trim().toLowerCase();
        return ADD_ELEMENT_LIBRARY.filter((item) => {
            const matchesCategory =
                selectedCategory === "All" ||
                item.category === selectedCategory;

            const matchesSearch =
                !cleanSearch ||
                item.name.toLowerCase().includes(cleanSearch) ||
                item.desc.toLowerCase().includes(cleanSearch) ||
                item.category.toLowerCase().includes(cleanSearch);

            return matchesCategory && matchesSearch;
        });
    }, [searchQuery, selectedCategory]);

    const handleDragStart = (event, item) => {
        const payload = JSON.stringify({
            key: item.key,
            name: item.name,
            category: item.category,
            actionType: item.actionType,
            elementKind: item.elementKind,
            elementOverrides: item.elementOverrides,
            sectionType: item.sectionType,
            sectionLabel: item.sectionLabel,
            sectionOverrides: item.sectionOverrides,
            presetId: item.presetId,
            variantId: item.variantId,
            sectionId: item.sectionId,
        });
        event.dataTransfer.setData("application/tandav-component", payload);
        event.dataTransfer.setData("text/plain", item.name);
        event.dataTransfer.effectAllowed = "copy";
    };

    return (
        <div className="space-y-4 animate-fadeIn">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-sm font-bold text-gray-900">
                        Add Elements & Sections
                    </h3>
                    <p className="mt-1 text-[11px] text-gray-400">
                        Click or drag onto the canvas to build
                    </p>
                </div>

                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                    <Blocks size={17} />
                </div>
            </div>

            {selectedSectionType === "container" && (
                <div className="rounded-xl border border-orange-200 bg-orange-50/70 px-3 py-2 text-[10px] text-orange-800">
                    <span className="font-bold">Container active:</span> clicking basic elements, buttons, cards, or media adds them inside the selected container.
                </div>
            )}

            {/* Search */}
            <div className="relative">
                <Search
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                    type="text"
                    placeholder="Search elements, navbar, hero, cards, buttons..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="h-10 w-full rounded-xl border border-gray-200 bg-gray-50 pl-9 pr-9 text-xs text-gray-800 placeholder:text-gray-400 outline-none transition focus:border-orange-500 focus:bg-white focus:ring-2 focus:ring-orange-100"
                />

                {searchQuery && (
                    <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                        aria-label="Clear search"
                    >
                        <X size={14} />
                    </button>
                )}
            </div>

            {/* Category Filter */}
            <div>
                <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    Categories
                </p>

                <div className="flex flex-wrap gap-1.5">
                    {ADD_ELEMENT_CATEGORIES.map((category) => (
                        <button
                            key={category}
                            type="button"
                            onClick={() => setSelectedCategory(category)}
                            className={`rounded-lg px-2.5 py-1.5 text-[10px] font-semibold transition-all cursor-pointer ${
                                selectedCategory === category
                                    ? "bg-orange-600 text-white shadow-sm shadow-orange-600/20"
                                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                            }`}
                        >
                            {category}
                        </button>
                    ))}
                </div>
            </div>

            {/* Results Header */}
            <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                <h4 className="text-[11px] font-bold text-gray-700">
                    {selectedCategory === "All"
                        ? "All Website Elements"
                        : selectedCategory}
                </h4>

                <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-500">
                    {filteredItems.length} items
                </span>
            </div>

            {/* Components Grid */}
            {filteredItems.length > 0 ? (
                <div className="grid grid-cols-2 gap-2">
                    {filteredItems.map((item) => {
                        const Icon = ICON_MAP[item.iconName] || Blocks;

                        return (
                            <button
                                key={item.key}
                                type="button"
                                draggable
                                onDragStart={(event) =>
                                    handleDragStart(event, item)
                                }
                                onClick={() => onSelectComponent?.(item)}
                                title={`Add or apply ${item.name}`}
                                className="group relative flex min-h-[108px] flex-col rounded-xl border border-gray-200 bg-white p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-orange-300 hover:bg-orange-50/30 hover:shadow-md active:scale-[0.98] cursor-grab active:cursor-grabbing"
                            >
                                {/* Card Icon */}
                                <div className="flex w-full items-start justify-between">
                                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-100 text-gray-600 transition-colors group-hover:bg-orange-100 group-hover:text-orange-600">
                                        <Icon size={16} strokeWidth={1.9} />
                                    </div>

                                    <GripVertical
                                        size={14}
                                        className="text-gray-300 transition-colors group-hover:text-orange-400"
                                    />
                                </div>

                                {/* Card Details */}
                                <div className="mt-2.5 flex-1">
                                    <h5 className="text-[11px] font-bold leading-snug text-gray-800 transition-colors group-hover:text-orange-600">
                                        {item.name}
                                    </h5>

                                    <p className="mt-1 line-clamp-2 text-[9px] leading-relaxed text-gray-400">
                                        {item.desc}
                                    </p>

                                    <MiniDesignBadge item={item} />
                                </div>

                                {/* Add Indicator */}
                                <div className="absolute bottom-2.5 right-2.5 flex h-5 w-5 items-center justify-center rounded-md bg-orange-50 text-orange-500 opacity-0 transition-all group-hover:opacity-100">
                                    <Plus size={12} />
                                </div>
                            </button>
                        );
                    })}
                </div>
            ) : (
                /* Empty State */
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 px-4 py-10 text-center">
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                        <Search size={19} />
                    </div>

                    <h4 className="mt-3 text-xs font-semibold text-gray-700">
                        No elements found
                    </h4>

                    <p className="mt-1 text-[10px] text-gray-400">
                        Try another search or category.
                    </p>

                    <button
                        type="button"
                        onClick={() => {
                            setSearchQuery("");
                            setSelectedCategory("All");
                        }}
                        className="mt-3 text-[10px] font-semibold text-orange-600 hover:text-orange-700"
                    >
                        Clear filters
                    </button>
                </div>
            )}

            {/* Footer Tip */}
            <div className="rounded-xl border border-orange-100 bg-orange-50/60 p-3">
                <div className="flex items-start gap-2">
                    <MousePointer2
                        size={15}
                        className="mt-0.5 shrink-0 text-orange-600"
                    />

                    <div>
                        <p className="text-[10px] font-semibold text-orange-800">
                            Quick tip
                        </p>

                        <p className="mt-1 text-[10px] leading-relaxed text-orange-700/80">
                            Drag any element onto the canvas or click to insert it, then click it on the page to customize every property.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
