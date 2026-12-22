// Editor/Sidebar/AddComponentTab.jsx

import { useEffect, useMemo, useRef, useState } from "react";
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
    Navigation,
    PanelsTopLeft,
    Palette,
    ShoppingBag,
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
    PanelBottom,
    Search,
    X,
    Blocks,
    Link2,
    ShoppingCart,
    PanelRight,
    Heart,
    SlidersHorizontal,
    Star,
    BadgeCheck,
    GitCompareArrows,
    Filter,
    Sliders,
    FolderKanban,
    CalendarCheck,
    TrendingUp,
    Code2,
    Lock,
    Clock,
} from "lucide-react";
import {
    ELEMENTS_CATALOG,
    ELEMENT_GROUP_TABS,
    ELEMENT_FUNCTION_FILTERS,
    canUseElement,
    getElementAccessSummary,
} from "../Registry/componentRegistry";
import {
    PREBUILT_SECTIONS_CATALOG,
    SECTION_LIBRARY_CATEGORIES,
    canUseSection,
} from "../Registry/sectionRegistry";
import ElementCard from "./ElementCard";

const RECENT_STORAGE_KEY = "tandav_recent_elements_v1";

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
    Navigation,
    PanelsTopLeft,
    Palette,
    ShoppingBag,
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
    PanelBottom,
    Search,
    Blocks,
    Link2,
    ShoppingCart,
    PanelRight,
    Heart,
    SlidersHorizontal,
    Star,
    BadgeCheck,
    GitCompareArrows,
    Filter,
    Sliders,
    FolderKanban,
    CalendarCheck,
    TrendingUp,
    Code2,
};

function readRecentIds() {
    try {
        const raw = JSON.parse(localStorage.getItem(RECENT_STORAGE_KEY) || "[]");
        return Array.isArray(raw) ? raw.slice(0, 6) : [];
    } catch {
        return [];
    }
}

export default function AddComponentTab({
    onSelectComponent,
    onRequestUpgrade,
    selectedSectionType,
    plan = "starter",
    storeMeta = null,
}) {
    const [libraryTab, setLibraryTab] = useState("elements"); // "elements" | "sections"
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedGroup, setSelectedGroup] = useState("all");
    const [selectedFuncFilter, setSelectedFuncFilter] = useState("All");
    const [selectedSectionCategory, setSelectedSectionCategory] = useState("All");
    const [recentIds, setRecentIds] = useState(() => readRecentIds());
    const searchInputRef = useRef(null);

    const effectivePlan = String(
        storeMeta?.entitlements?.effectivePlan || plan || "starter"
    ).toLowerCase();

    const accessSummary = useMemo(
        () => getElementAccessSummary(effectivePlan),
        [effectivePlan]
    );

    // Ctrl+K / Cmd+K focus shortcut for element search
    useEffect(() => {
        const onKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                searchInputRef.current?.focus();
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, []);

    const recordRecent = (itemId) => {
        if (!itemId) return;
        setRecentIds((prev) => {
            const next = [itemId, ...prev.filter((id) => id !== itemId)].slice(0, 6);
            try {
                localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
            } catch {
                // ignore storage quota
            }
            return next;
        });
    };

    const clearRecent = () => {
        setRecentIds([]);
        try {
            localStorage.removeItem(RECENT_STORAGE_KEY);
        } catch {
            // ignore
        }
    };

    const recentElements = useMemo(
        () =>
            recentIds
                .map((id) => ELEMENTS_CATALOG.find((e) => e.id === id))
                .filter(Boolean),
        [recentIds]
    );

    const filteredElements = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return ELEMENTS_CATALOG.filter((item) => {
            const matchGroup = selectedGroup === "all" || item.group === selectedGroup;
            const matchFunc =
                selectedFuncFilter === "All" || item.uiCategory === selectedFuncFilter;
            const matchSearch =
                !q ||
                item.name.toLowerCase().includes(q) ||
                item.desc.toLowerCase().includes(q) ||
                item.uiCategory.toLowerCase().includes(q) ||
                item.group.toLowerCase().includes(q);
            return matchGroup && matchFunc && matchSearch;
        });
    }, [searchQuery, selectedGroup, selectedFuncFilter]);

    const filteredSections = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return PREBUILT_SECTIONS_CATALOG.filter((sec) => {
            const matchCat =
                selectedSectionCategory === "All" ||
                sec.category === selectedSectionCategory;
            const matchSearch =
                !q ||
                sec.name.toLowerCase().includes(q) ||
                sec.desc.toLowerCase().includes(q) ||
                sec.category.toLowerCase().includes(q);
            return matchCat && matchSearch;
        });
    }, [searchQuery, selectedSectionCategory]);

    const handleCardClick = (item, locked) => {
        if (locked) {
            onRequestUpgrade?.(item);
            return;
        }
        recordRecent(item.id);
        onSelectComponent?.({
            ...item,
            libraryElementId: item.libraryElementId || item.id,
        });
    };

    const handleDragStart = (event, item) => {
        const payload = JSON.stringify({
            ...item,
            libraryElementId: item.libraryElementId || item.id,
        });
        event.dataTransfer.setData("application/tandav-component", payload);
        event.dataTransfer.setData("text/plain", item.name);
        event.dataTransfer.effectAllowed = "copy";
    };

    const activeList = libraryTab === "elements" ? filteredElements : filteredSections;

    return (
        <div className="space-y-3.5 animate-fadeIn">
            {/* Header & Plan Access Pill */}
            <div className="flex items-start justify-between gap-2">
                <div>
                    <h3 className="text-sm font-bold text-gray-900">Add Elements</h3>
                    <p className="mt-0.5 text-[11px] text-gray-400">
                        Build your website with ready-to-use elements
                    </p>
                </div>

                <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                        accessSummary.planId === "business_growth"
                            ? "bg-purple-50 text-purple-700 border border-purple-200"
                            : accessSummary.planId === "pro"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-orange-50 text-orange-700 border border-orange-200"
                    }`}
                >
                    {accessSummary.planLabel} · {accessSummary.maxElements}/{accessSummary.totalElements}
                </span>
            </div>

            {/* Elements vs Pre-built Sections Toggle */}
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1">
                <button
                    type="button"
                    onClick={() => setLibraryTab("elements")}
                    className={`rounded-lg py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                        libraryTab === "elements"
                            ? "bg-white text-gray-900 shadow-xs"
                            : "text-gray-500 hover:text-gray-800"
                    }`}
                >
                    Elements (50)
                </button>
                <button
                    type="button"
                    onClick={() => setLibraryTab("sections")}
                    className={`rounded-lg py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                        libraryTab === "sections"
                            ? "bg-white text-gray-900 shadow-xs"
                            : "text-gray-500 hover:text-gray-800"
                    }`}
                >
                    Sections Library
                </button>
            </div>

            {selectedSectionType === "container" && (
                <div className="rounded-xl border border-orange-200 bg-orange-50/70 px-3 py-2 text-[10px] text-orange-800">
                    <span className="font-bold">Container active:</span> clicking or dropping unlocked elements inserts them directly inside this container.
                </div>
            )}

            {/* Search with Ctrl+K */}
            <div className="relative">
                <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                    ref={searchInputRef}
                    type="text"
                    placeholder={
                        libraryTab === "elements"
                            ? "Search 50 elements..."
                            : "Search pre-built sections..."
                    }
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="h-9 w-full rounded-xl border border-gray-200 bg-gray-50 pl-8 pr-14 text-xs text-gray-800 placeholder:text-gray-400 outline-none transition focus:border-orange-500 focus:bg-white focus:ring-2 focus:ring-orange-100"
                />

                {searchQuery ? (
                    <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                        aria-label="Clear search"
                    >
                        <X size={14} />
                    </button>
                ) : (
                    <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-gray-200 bg-white px-1.5 py-0.5 font-mono text-[9px] text-gray-400">
                        Ctrl K
                    </kbd>
                )}
            </div>

            {/* Category Filters */}
            {libraryTab === "elements" ? (
                <div className="space-y-2">
                    <div className="flex flex-wrap gap-1">
                        {ELEMENT_GROUP_TABS.map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setSelectedGroup(tab.id)}
                                className={`rounded-lg px-2 py-1 text-[10px] font-semibold transition cursor-pointer ${
                                    selectedGroup === tab.id
                                        ? "bg-orange-600 text-white shadow-xs"
                                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    <div className="flex flex-wrap gap-1">
                        {ELEMENT_FUNCTION_FILTERS.map((cat) => (
                            <button
                                key={cat}
                                type="button"
                                onClick={() => setSelectedFuncFilter(cat)}
                                className={`rounded-md px-2 py-0.5 text-[9.5px] font-medium transition cursor-pointer ${
                                    selectedFuncFilter === cat
                                        ? "border border-orange-300 bg-orange-50 text-orange-700"
                                        : "text-gray-500 hover:bg-gray-100"
                                }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                </div>
            ) : (
                <div className="flex flex-wrap gap-1">
                    {SECTION_LIBRARY_CATEGORIES.map((cat) => (
                        <button
                            key={cat}
                            type="button"
                            onClick={() => setSelectedSectionCategory(cat)}
                            className={`rounded-lg px-2 py-1 text-[10px] font-semibold transition cursor-pointer ${
                                selectedSectionCategory === cat
                                    ? "bg-orange-600 text-white shadow-xs"
                                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                            }`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>
            )}

            {/* Recently Used */}
            {libraryTab === "elements" && recentElements.length > 0 && !searchQuery && (
                <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-2.5">
                    <div className="mb-1.5 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-gray-500">
                            <Clock size={10} />
                            Recently used
                        </span>
                        <button
                            type="button"
                            onClick={clearRecent}
                            className="text-[10px] font-semibold text-gray-400 hover:text-gray-700 cursor-pointer"
                        >
                            Clear
                        </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        {recentElements.map((el) => {
                            const unlocked = canUseElement(effectivePlan, el.requiredPlan);
                            return (
                                <button
                                    key={el.id}
                                    type="button"
                                    onClick={() => handleCardClick(el, !unlocked)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2 py-1 text-[10px] font-semibold text-gray-700 hover:border-orange-300 hover:text-orange-600 cursor-pointer"
                                >
                                    {!unlocked && <Lock size={9} className="text-amber-600" />}
                                    {el.name}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Results Counter */}
            <div className="flex items-center justify-between border-b border-gray-100 pb-1.5">
                <h4 className="text-[11px] font-bold text-gray-700">
                    {libraryTab === "elements"
                        ? `${accessSummary.percentAccess}% Plan Access (${accessSummary.maxElements} unlocked)`
                        : "Pre-Built Multi-Element Sections"}
                </h4>

                <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-500">
                    {activeList.length} shown
                </span>
            </div>

            {/* Grid */}
            {activeList.length > 0 ? (
                <div className="grid grid-cols-2 gap-2">
                    {activeList.map((item) => {
                        const locked =
                            libraryTab === "elements"
                                ? !canUseElement(effectivePlan, item.requiredPlan)
                                : !canUseSection(effectivePlan, item);
                        const Icon = ICON_MAP[item.iconName] || Blocks;

                        return (
                            <ElementCard
                                key={item.id}
                                item={item}
                                Icon={Icon}
                                locked={locked}
                                onClick={handleCardClick}
                                onDragStart={handleDragStart}
                            />
                        );
                    })}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 px-4 py-10 text-center">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                        <Search size={18} />
                    </div>
                    <h4 className="mt-3 text-xs font-semibold text-gray-700">
                        No matching {libraryTab === "elements" ? "elements" : "sections"}
                    </h4>
                    <p className="mt-1 text-[10px] text-gray-400">
                        Try another keyword or reset filters.
                    </p>
                    <button
                        type="button"
                        onClick={() => {
                            setSearchQuery("");
                            setSelectedGroup("all");
                            setSelectedFuncFilter("All");
                            setSelectedSectionCategory("All");
                        }}
                        className="mt-3 text-[10px] font-semibold text-orange-600 hover:text-orange-700 cursor-pointer"
                    >
                        Clear filters
                    </button>
                </div>
            )}

            {/* Plan Upgrade Banner when elements are locked */}
            {accessSummary.lockedCount > 0 && (
                <div className="rounded-xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 p-3.5">
                    <div className="flex items-start gap-2">
                        <Sparkles size={15} className="mt-0.5 shrink-0 text-orange-600" />
                        <div>
                            <p className="text-[11px] font-bold text-gray-900">
                                Unlock {accessSummary.lockedCount} more elements
                            </p>
                            <p className="mt-0.5 text-[10px] leading-relaxed text-gray-600">
                                Upgrade your plan to access storefront commerce, marketing sections, and premium conversion widgets.
                            </p>
                            <button
                                type="button"
                                onClick={() =>
                                    onRequestUpgrade?.({
                                        name: "Premium Element Library",
                                        desc: `Unlock up to ${accessSummary.totalElements} elements including commerce and business growth widgets.`,
                                        requiredPlan:
                                            accessSummary.planId === "starter"
                                                ? "pro"
                                                : "business_growth",
                                    })
                                }
                                className="mt-2 inline-flex items-center gap-1 rounded-lg bg-[#EA580C] px-3 py-1.5 text-[10px] font-bold text-white hover:bg-orange-700 cursor-pointer"
                            >
                                Explore Upgrade Plans
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
