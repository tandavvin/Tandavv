// src/pages/BusinessDashboard/Templates/TemplateMarketplace.jsx

import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    LayoutTemplate,
    AlertCircle,
    RefreshCw,
    ChevronLeft,
    ChevronRight,
    Sparkles,
    X,
} from "lucide-react";

import TemplateCard from "../../../components/BusinessDashboard/Templates/TemplateCard";
import TemplateFilters from "../../../components/BusinessDashboard/Templates/TemplateFilters";
import { fetchMarketplaceTemplates, formatPaiseToINR } from "../../../utils/templateApi";

const PAGE_LIMIT = 9;

export default function TemplateMarketplace() {
    const navigate = useNavigate();

    const [templates, setTemplates] = useState([]);
    const [categories, setCategories] = useState([]);
    const [pagination, setPagination] = useState({
        total: 0,
        page: 1,
        limit: PAGE_LIMIT,
        totalPages: 1,
    });

    const [searchInput, setSearchInput] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [category, setCategory] = useState("all");
    const [pricing, setPricing] = useState("all");
    const [sort, setSort] = useState("newest");
    const [page, setPage] = useState(1);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [reloadKey, setReloadKey] = useState(0);
    const [actionNotice, setActionNotice] = useState(null);

    // Debounce search input to avoid excessive API requests while typing
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchInput);
            setPage(1);
            setLoading(true);
        }, 250);

        return () => clearTimeout(timer);
    }, [searchInput]);

    useEffect(() => {
        const controller = new AbortController();

        fetchMarketplaceTemplates({
            category,
            search: debouncedSearch,
            pricing,
            sort,
            page,
            limit: PAGE_LIMIT,
            signal: controller.signal,
        })
            .then((response) => {
                setError("");
                setTemplates(Array.isArray(response?.data) ? response.data : []);
                setCategories(
                    Array.isArray(response?.categories) ? response.categories : []
                );
                if (response?.pagination) {
                    setPagination(response.pagination);
                }
            })
            .catch((err) => {
                if (err.name === "AbortError") return;
                console.error("Failed to load marketplace templates:", err);
                setError(err.message || "Unable to load templates right now.");
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            });

        return () => controller.abort();
    }, [category, debouncedSearch, pricing, sort, page, reloadKey]);

    const handleRetry = useCallback(() => {
        setLoading(true);
        setError("");
        setReloadKey((k) => k + 1);
    }, []);

    const hasActiveFilters =
        Boolean(searchInput.trim()) ||
        category !== "all" ||
        pricing !== "all" ||
        sort !== "newest";

    const resetFilters = () => {
        setLoading(true);
        setSearchInput("");
        setDebouncedSearch("");
        setCategory("all");
        setPricing("all");
        setSort("newest");
        setPage(1);
    };

    const handleCategoryChange = (nextCategory) => {
        setLoading(true);
        setCategory(nextCategory);
        setPage(1);
    };

    const handlePricingChange = (nextPricing) => {
        setLoading(true);
        setPricing(nextPricing);
        setPage(1);
    };

    const handleSortChange = (nextSort) => {
        setLoading(true);
        setSort(nextSort);
        setPage(1);
    };

    const handlePageChange = (nextPage) => {
        setLoading(true);
        setPage(nextPage);
    };

    const handlePreview = (template) => {
        const target = template.previewUrl || `/templates/${template.slug}/preview`;
        navigate(target);
    };

    const handleDetails = (template) => {
        setActionNotice({
            title: `${template.name} (${formatPaiseToINR(template.price, { isFree: template.isFree })})`,
            message:
                "Template Details & Checkout pages are next in Phase 2. You can preview this template live right now.",
            template,
        });
    };

    const handleSelect = (template) => {
        setActionNotice({
            title: `Selected ${template.name}`,
            message:
                "Plan selection & Razorpay checkout will be connected in the next Phase 2 step.",
            template,
        });
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#FF7200]">
                        <Sparkles size={13} />
                        Template Marketplace
                    </div>
                    <h1 className="mt-2 text-2xl font-bold text-gray-900 sm:text-3xl">
                        Choose a template for your store
                    </h1>
                    <p className="mt-1 text-sm text-gray-500">
                        Browse free and premium storefront designs. Preview any template live before selecting a plan.
                    </p>
                </div>

                <div className="text-sm font-medium text-gray-500">
                    {loading
                        ? "Loading catalog..."
                        : `${pagination.total} template${pagination.total === 1 ? "" : "s"} available`}
                </div>
            </div>

            {/* Filters */}
            <TemplateFilters
                search={searchInput}
                onSearchChange={setSearchInput}
                category={category}
                onCategoryChange={handleCategoryChange}
                categories={categories}
                pricing={pricing}
                onPricingChange={handlePricingChange}
                sort={sort}
                onSortChange={handleSortChange}
                onReset={resetFilters}
                hasActiveFilters={hasActiveFilters}
            />

            {/* Contextual Notice for Details / Select before Steps 2 & 4 */}
            {actionNotice && (
                <div className="flex flex-col justify-between gap-3 rounded-2xl border border-orange-200 bg-orange-50 p-4 sm:flex-row sm:items-center">
                    <div>
                        <p className="text-sm font-bold text-gray-900">
                            {actionNotice.title}
                        </p>
                        <p className="mt-0.5 text-xs text-gray-600">
                            {actionNotice.message}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => handlePreview(actionNotice.template)}
                            className="rounded-xl bg-[#FF7200] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-orange-600"
                        >
                            Open Live Preview
                        </button>
                        <button
                            type="button"
                            aria-label="Dismiss notice"
                            onClick={() => setActionNotice(null)}
                            className="rounded-lg p-1.5 text-gray-500 hover:bg-orange-100 hover:text-gray-800"
                        >
                            <X size={16} />
                        </button>
                    </div>
                </div>
            )}

            {/* Error State */}
            {error && !loading && (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
                    <div className="flex items-start gap-3">
                        <AlertCircle className="mt-0.5 shrink-0 text-red-600" size={20} />
                        <div>
                            <h2 className="text-sm font-bold text-red-900">
                                Could not load templates
                            </h2>
                            <p className="mt-1 text-sm text-red-700">{error}</p>
                            <button
                                type="button"
                                onClick={handleRetry}
                                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-red-700"
                            >
                                <RefreshCw size={14} />
                                Try again
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Loading Skeletons */}
            {loading && (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, index) => (
                        <div
                            key={index}
                            className="animate-pulse overflow-hidden rounded-2xl border border-gray-200 bg-white"
                        >
                            <div className="aspect-[16/10] w-full bg-gray-200" />
                            <div className="space-y-3 p-5">
                                <div className="h-5 w-1/2 rounded bg-gray-200" />
                                <div className="h-4 w-full rounded bg-gray-100" />
                                <div className="h-4 w-3/4 rounded bg-gray-100" />
                                <div className="pt-4">
                                    <div className="h-10 w-full rounded-xl bg-gray-200" />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Empty State */}
            {!loading && !error && templates.length === 0 && (
                <div className="rounded-2xl border border-gray-200 bg-white px-6 py-14 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#FF7200]">
                        <LayoutTemplate size={24} />
                    </div>
                    <h2 className="mt-4 text-lg font-bold text-gray-900">
                        No templates match your filters
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                        Try clearing your search query or switching to a different category.
                    </p>
                    {hasActiveFilters && (
                        <button
                            type="button"
                            onClick={resetFilters}
                            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#FF7200] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
                        >
                            Reset Filters
                        </button>
                    )}
                </div>
            )}

            {/* Template Grid */}
            {!loading && !error && templates.length > 0 && (
                <>
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                        {templates.map((template) => (
                            <TemplateCard
                                key={template._id || template.slug}
                                template={template}
                                onPreview={handlePreview}
                                onDetails={handleDetails}
                                onSelect={handleSelect}
                            />
                        ))}
                    </div>

                    {/* Pagination */}
                    {pagination.totalPages > 1 && (
                        <div className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white px-4 py-3">
                            <p className="text-xs font-medium text-gray-500">
                                Page {pagination.page} of {pagination.totalPages}
                            </p>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    disabled={pagination.page <= 1}
                                    onClick={() => handlePageChange(Math.max(1, page - 1))}
                                    className="inline-flex items-center gap-1 rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <ChevronLeft size={14} />
                                    Previous
                                </button>
                                <button
                                    type="button"
                                    disabled={pagination.page >= pagination.totalPages}
                                    onClick={() =>
                                        handlePageChange(
                                            Math.min(pagination.totalPages, page + 1)
                                        )
                                    }
                                    className="inline-flex items-center gap-1 rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    Next
                                    <ChevronRight size={14} />
                                </button>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
