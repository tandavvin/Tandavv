// src/pages/BusinessDashboard/Templates/TemplatePreview.jsx

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    Monitor,
    Tablet,
    Smartphone,
    ArrowLeft,
    ShoppingBag,
    Maximize2,
    Minimize2,
    RotateCcw,
    AlertCircle,
    RefreshCw,
    Sparkles,
    Check,
} from "lucide-react";

import { WebsiteTemplateRenderer } from "../../Templates/Website_Templates";
import TemplateLoginModal from "../../../components/BusinessDashboard/Templates/TemplateLoginModal";
import { configFromDoc } from "../../../Editor/storeConfig";
import { fetchTemplatePreview, formatPaiseToINR } from "../../../utils/templateApi";
import { usePublicTemplateSelect } from "../../../utils/usePublicTemplateSelect";

const VIEWPORTS = {
    desktop: {
        label: "Desktop",
        width: "100%",
        maxWidth: "1440px",
        icon: Monitor,
    },
    tablet: {
        label: "Tablet",
        width: "768px",
        maxWidth: "100%",
        icon: Tablet,
    },
    mobile: {
        label: "Mobile",
        width: "390px",
        maxWidth: "100%",
        icon: Smartphone,
    },
};

export default function TemplatePreview({ mode = "dashboard" } = {}) {
    const basePath = mode === "public" ? "/templates" : "/dashboard/templates";
    const { templateId } = useParams();
    const navigate = useNavigate();
    const previewContainerRef = useRef(null);
    const { selectTemplate, loginModalProps } = usePublicTemplateSelect(mode);

    const [template, setTemplate] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [reloadKey, setReloadKey] = useState(0);

    const [viewport, setViewport] = useState("desktop");
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [selectedPageId, setSelectedPageId] = useState("home");
    const [activeSectionId, setActiveSectionId] = useState("top");

    useEffect(() => {
        const controller = new AbortController();

        fetchTemplatePreview(templateId, { signal: controller.signal })
            .then((response) => {
                const loaded = response?.data || null;
                setError("");
                setTemplate(loaded);
                setSelectedPageId("home");
                setActiveSectionId("top");
            })
            .catch((err) => {
                if (err.name === "AbortError") return;
                console.error("Failed to fetch template preview:", err);
                setTemplate(null);
                setError(err.message || "Unable to load template preview.");
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            });

        return () => controller.abort();
    }, [templateId, reloadKey]);

    useEffect(() => {
        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                setIsFullscreen(false);
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, []);

    const baseConfig = useMemo(() => {
        if (!template) return null;

        try {
            return configFromDoc({
                storeName: template.name,
                ...(template.templateConfig || {}),
            });
        } catch (err) {
            console.error("Failed to normalize template preview config:", err);
            return null;
        }
    }, [template]);

    const pages = useMemo(
        () => (Array.isArray(baseConfig?.pages) ? baseConfig.pages : []),
        [baseConfig]
    );

    const activePage = useMemo(() => {
        if (!pages.length) return null;
        return (
            pages.find((p) => p.id === selectedPageId) ||
            pages.find((p) => p.isHomePage) ||
            pages[0]
        );
    }, [pages, selectedPageId]);

    const renderConfig = useMemo(() => {
        if (!baseConfig) return null;
        if (!activePage) return baseConfig;

        return {
            ...baseConfig,
            hero: activePage.content?.hero ?? baseConfig.hero,
            products: activePage.content?.products ?? baseConfig.products,
            about: activePage.content?.about ?? baseConfig.about,
            testimonials: activePage.content?.testimonials ?? baseConfig.testimonials,
            sections: activePage.sections || baseConfig.sections,
            custom: activePage.custom || baseConfig.custom,
            seo: activePage.seo || baseConfig.seo,
        };
    }, [baseConfig, activePage]);

    const handleRetry = useCallback(() => {
        setLoading(true);
        setError("");
        setReloadKey((k) => k + 1);
    }, []);

    const handleBackToDetails = () => {
        const slug = template?.slug || templateId;
        navigate(`${basePath}/${slug}`);
    };

    const handleSelectTemplate = () => {
        const target = template || { slug: templateId, name: templateId };
        selectTemplate(target);
    };

    const handleResetViewport = () => {
        setViewport("desktop");
        setIsFullscreen(false);
        setActiveSectionId("top");
        if (previewContainerRef.current) {
            previewContainerRef.current.scrollTo({ top: 0, behavior: "smooth" });
        }
    };

    const handleJumpToSection = (sectionId) => {
        setActiveSectionId(sectionId);
        const container = previewContainerRef.current;
        if (!container) return;

        if (sectionId === "top") {
            container.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }

        const targetEl = container.querySelector(`#${CSS.escape(sectionId)}`);
        if (targetEl) {
            targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    };

    // Intercept anchor clicks inside the read-only preview so links scroll inside the frame
    // or stay safely within the preview instead of navigating away.
    const handlePreviewClickCapture = (event) => {
        const anchor = event.target.closest?.("a[href]");
        if (!anchor) return;

        const href = anchor.getAttribute("href") || "";
        event.preventDefault();

        if (href.startsWith("#") && href.length > 1) {
            handleJumpToSection(href.slice(1));
            return;
        }

        if (href.startsWith("/")) {
            const matchedPage = pages.find((p) => p.slug === href);
            if (matchedPage) {
                setSelectedPageId(matchedPage.id);
                if (previewContainerRef.current) {
                    previewContainerRef.current.scrollTo({ top: 0, behavior: "smooth" });
                }
            }
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-950 font-sans">
                <div className="text-center">
                    <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-slate-700 border-t-orange-500" />
                    <p className="mt-5 text-sm font-semibold text-slate-300">
                        Loading template preview...
                    </p>
                </div>
            </div>
        );
    }

    if (error || !template || !renderConfig) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-950 px-5 font-sans">
                <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900 p-8 text-center shadow-2xl">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-500">
                        <AlertCircle size={30} />
                    </div>

                    <h1 className="mt-6 text-xl font-bold text-white">
                        Template Preview Unavailable
                    </h1>

                    <p className="mt-3 text-sm leading-7 text-slate-400">
                        {error || "We couldn't load this template preview right now."}
                    </p>

                    <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                        <button
                            type="button"
                            onClick={handleRetry}
                            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
                        >
                            <RefreshCw size={15} />
                            Retry
                        </button>
                        <button
                            type="button"
                            onClick={handleBackToDetails}
                            className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-orange-700"
                        >
                            <ArrowLeft size={16} />
                            Back to Details
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const currentViewport = VIEWPORTS[viewport];
    const isFree = Boolean(template.isFree) || Number(template.price || 0) === 0;
    const priceLabel = formatPaiseToINR(template.price, { isFree });

    return (
        <div className="flex h-screen w-full flex-col overflow-hidden bg-slate-950 font-sans">
            {/* Fixed Top Toolbar */}
            {!isFullscreen && (
                <header className="z-50 flex min-h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-800 bg-slate-900 px-3 sm:px-6">
                    {/* Left: Back to Details + Template Name & Category */}
                    <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                        <button
                            type="button"
                            onClick={handleBackToDetails}
                            className="flex shrink-0 items-center gap-2 rounded-xl bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 hover:text-white"
                        >
                            <ArrowLeft size={16} />
                            <span className="hidden sm:inline">Back to Details</span>
                        </button>

                        <div className="hidden h-7 w-px bg-slate-700 sm:block" />

                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <span className="truncate text-sm font-bold text-white">
                                    {template.name}
                                </span>
                                <span className="hidden rounded-full bg-slate-800 px-2.5 py-0.5 text-[10px] font-semibold text-slate-300 md:inline-block">
                                    {template.category}
                                </span>
                                <span
                                    className={`hidden rounded-full px-2 py-0.5 text-[10px] font-bold md:inline-block ${
                                        isFree
                                            ? "bg-emerald-500/15 text-emerald-400"
                                            : "bg-orange-500/15 text-orange-400"
                                    }`}
                                >
                                    {priceLabel}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Center: Viewport Switcher */}
                    <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-800/60 p-1">
                        {Object.entries(VIEWPORTS).map(([key, spec]) => {
                            const DeviceIcon = spec.icon;
                            const active = viewport === key;

                            return (
                                <button
                                    key={key}
                                    type="button"
                                    onClick={() => setViewport(key)}
                                    aria-label={`${spec.label} preview`}
                                    aria-pressed={active}
                                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
                                        active
                                            ? "bg-orange-600 text-white shadow-md shadow-orange-600/20"
                                            : "text-slate-400 hover:bg-slate-700 hover:text-white"
                                    }`}
                                >
                                    <DeviceIcon size={16} />
                                    <span className="hidden sm:inline">{spec.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Right: Reset, Fullscreen, Select Template */}
                    <div className="flex shrink-0 items-center gap-2">
                        <button
                            type="button"
                            onClick={handleResetViewport}
                            title="Reset preview"
                            aria-label="Reset preview"
                            className="hidden h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-800 hover:text-white sm:flex"
                        >
                            <RotateCcw size={16} />
                        </button>

                        <button
                            type="button"
                            onClick={() => setIsFullscreen(true)}
                            title="Full screen preview"
                            aria-label="Full screen preview"
                            className="hidden h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-800 hover:text-white md:flex"
                        >
                            <Maximize2 size={16} />
                        </button>

                        <button
                            type="button"
                            onClick={handleSelectTemplate}
                            className="flex items-center gap-2 rounded-xl bg-orange-600 px-3.5 py-2 text-xs font-bold text-white shadow-lg shadow-orange-600/20 transition hover:bg-orange-700 sm:px-4"
                        >
                            <ShoppingBag size={15} />
                            <span className="hidden sm:inline">Select Template</span>
                            <span className="sm:hidden">Select</span>
                        </button>
                    </div>
                </header>
            )}

            {/* Section & Page Navigation Strip */}
            {!isFullscreen && (
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/80 px-4 py-2 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            Sections:
                        </span>
                        <button
                            type="button"
                            onClick={() => handleJumpToSection("top")}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                                activeSectionId === "top"
                                    ? "bg-orange-600/20 text-orange-400"
                                    : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                            }`}
                        >
                            Top
                        </button>
                        {(renderConfig.sections || []).map((section) => (
                            <button
                                key={section.id}
                                type="button"
                                onClick={() => handleJumpToSection(section.id)}
                                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                                    activeSectionId === section.id
                                        ? "bg-orange-600/20 text-orange-400"
                                        : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                                }`}
                            >
                                {section.label || section.id}
                            </button>
                        ))}
                    </div>

                    {pages.length > 1 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                Pages:
                            </span>
                            {pages.map((p) => {
                                const active = (activePage?.id || "home") === p.id;
                                return (
                                    <button
                                        key={p.id}
                                        type="button"
                                        onClick={() => {
                                            setSelectedPageId(p.id);
                                            setActiveSectionId("top");
                                            if (previewContainerRef.current) {
                                                previewContainerRef.current.scrollTo({
                                                    top: 0,
                                                    behavior: "smooth",
                                                });
                                            }
                                        }}
                                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                                            active
                                                ? "bg-orange-600 text-white shadow-xs"
                                                : "bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
                                        }`}
                                    >
                                        {p.name}
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* Fullscreen Floating Controls */}
            {isFullscreen && (
                <div className="absolute right-5 top-5 z-[60] flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setIsFullscreen(false)}
                        className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/90 px-4 py-2.5 text-xs font-bold text-white shadow-xl backdrop-blur transition hover:bg-slate-800"
                    >
                        <Minimize2 size={15} />
                        Exit Full Screen
                    </button>
                    <button
                        type="button"
                        onClick={handleSelectTemplate}
                        className="flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-xs font-bold text-white shadow-xl transition hover:bg-orange-700"
                    >
                        <ShoppingBag size={15} />
                        Select Template
                    </button>
                </div>
            )}

            {/* Responsive Storefront Frame */}
            <main
                className={`flex min-h-0 flex-1 items-start justify-center overflow-auto bg-slate-950 transition-all duration-300 ${
                    isFullscreen ? "p-0" : "p-3 sm:p-6"
                }`}
            >
                <div
                    style={{
                        width: currentViewport.width,
                        maxWidth: currentViewport.maxWidth,
                        height: "100%",
                    }}
                    className={`relative shrink-0 overflow-hidden bg-white transition-all duration-300 ${
                        isFullscreen
                            ? "rounded-none"
                            : "rounded-2xl border border-slate-800 shadow-2xl"
                    }`}
                >
                    <div
                        ref={previewContainerRef}
                        onClickCapture={handlePreviewClickCapture}
                        className="h-full w-full overflow-y-auto overflow-x-hidden bg-white"
                    >
                        <WebsiteTemplateRenderer
                            templateSlug={template?.slug || templateId}
                            config={renderConfig}
                            editor={false}
                        />
                    </div>
                </div>
            </main>

            {/* Bottom Read-Only Status Bar */}
            {!isFullscreen && (
                <footer className="flex h-10 shrink-0 items-center justify-between border-t border-slate-800 bg-slate-900 px-4 sm:px-6">
                    <div className="flex items-center gap-2 text-[11px] font-medium text-slate-400">
                        <Sparkles size={13} className="text-orange-500" />
                        <span>Read-only Preview Mode</span>
                        <span className="hidden text-slate-600 sm:inline">•</span>
                        <span className="hidden sm:inline">
                            No store data is created or modified in this preview
                        </span>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-400">
                        <Check size={13} className="text-emerald-500" />
                        <span>{currentViewport.label} View</span>
                    </div>
                </footer>
            )}

            <TemplateLoginModal {...loginModalProps} />
        </div>
    );
}
