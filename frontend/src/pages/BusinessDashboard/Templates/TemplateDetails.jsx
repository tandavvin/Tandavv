// src/pages/BusinessDashboard/Templates/TemplateDetails.jsx

import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft,
    ArrowRight,
    Eye,
    CheckCircle2,
    Layers,
    Smartphone,
    AlertCircle,
    RefreshCw,
    Sparkles,
    Palette,
    ShieldCheck,
} from "lucide-react";

import TemplateGallery from "../../../components/BusinessDashboard/Templates/TemplateGallery";
import TemplatePricing from "../../../components/BusinessDashboard/Templates/TemplatePricing";
import TemplateCard from "../../../components/BusinessDashboard/Templates/TemplateCard";
import TemplateLoginModal from "../../../components/BusinessDashboard/Templates/TemplateLoginModal";
import {
    fetchMarketplaceTemplates,
    fetchTemplateDetails,
    fetchUserPurchases,
    formatPaiseToINR,
} from "../../../utils/templateApi";
import { usePublicTemplateSelect } from "../../../utils/usePublicTemplateSelect";

const INCLUDED_SECTIONS = [
    "Navigation Header & Brand Logo",
    "Hero Showcase Banner & CTA",
    "Product / Service Catalog Grid",
    "About & Brand Story Block",
    "Customer Testimonials",
    "Footer & Contact Links",
];

export default function TemplateDetails({ mode = "dashboard" } = {}) {
    const isPublic = mode === "public";
    const basePath = isPublic ? "/templates" : "/dashboard/templates";
    const { templateId } = useParams();
    const navigate = useNavigate();
    const { authUser, selectTemplate, loginModalProps } =
        usePublicTemplateSelect(mode);

    const [template, setTemplate] = useState(null);
    const [plans, setPlans] = useState([]);
    const [related, setRelated] = useState([]);
    const [freeTemplateUsed, setFreeTemplateUsed] = useState(false);
    const [activatedFreeSlug, setActivatedFreeSlug] = useState(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        fetchTemplateDetails(templateId, { signal: controller.signal })
            .then((response) => {
                const loadedTemplate = response?.data?.template || null;
                const loadedPlans = Array.isArray(response?.data?.plans)
                    ? response.data.plans
                    : [];

                setError("");
                setTemplate(loadedTemplate);
                setPlans(loadedPlans);

                if (!loadedTemplate?.category) {
                    setRelated([]);
                    return null;
                }

                return fetchMarketplaceTemplates({
                    category: loadedTemplate.category,
                    limit: 4,
                    signal: controller.signal,
                })
                    .then((relRes) => {
                        const items = Array.isArray(relRes?.data)
                            ? relRes.data
                            : [];
                        const filtered = items
                            .filter(
                                (item) =>
                                    item.slug !== loadedTemplate.slug &&
                                    String(item._id) !==
                                        String(loadedTemplate._id)
                            )
                            .slice(0, 3);
                        setRelated(filtered);
                    })
                    .catch((relErr) => {
                        if (relErr.name !== "AbortError") {
                            setRelated([]);
                        }
                    });
            })
            .catch((err) => {
                if (err.name === "AbortError") return;
                console.error("Failed to fetch template details:", err);
                setTemplate(null);
                setRelated([]);
                setError(err.message || "Unable to load template details.");
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            });

        return () => controller.abort();
    }, [templateId, reloadKey]);

    useEffect(() => {
        if (isPublic && !authUser) {
            return undefined;
        }

        const controller = new AbortController();

        fetchUserPurchases({
            status: "completed",
            limit: 50,
            signal: controller.signal,
        })
            .then((res) => {
                const items = Array.isArray(res?.data) ? res.data : [];
                const freePurchase = items.find(
                    (p) => Number(p.totalAmount || 0) === 0
                );
                setFreeTemplateUsed(
                    Boolean(res?.freeTemplateUsed) || Boolean(freePurchase)
                );
                setActivatedFreeSlug(
                    res?.freeTemplateSlug || freePurchase?.templateSlug || null
                );
            })
            .catch((err) => {
                if (err.name !== "AbortError") {
                    setFreeTemplateUsed(false);
                }
            });

        return () => controller.abort();
    }, [isPublic, authUser]);

    const handleRetry = useCallback(() => {
        setLoading(true);
        setError("");
        setReloadKey((k) => k + 1);
    }, []);

    const handlePreview = (targetTemplate) => {
        const tpl = targetTemplate || template;
        if (!tpl) return;
        navigate(`${basePath}/${tpl.slug}/preview`);
    };

    const handleSelectTemplate = (targetTemplate) => {
        const tpl = targetTemplate || template;
        if (!tpl) return;
        selectTemplate(tpl);
    };

    const handleOpenDetails = (targetTemplate) => {
        if (!targetTemplate) return;
        setLoading(true);
        navigate(`${basePath}/${targetTemplate.slug}`);
    };

    if (loading) {
        return (
            <div className="space-y-6">
                <div className="h-5 w-44 animate-pulse rounded bg-gray-200" />
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                    <div className="space-y-4 lg:col-span-7">
                        <div className="aspect-[16/10] w-full animate-pulse rounded-2xl bg-gray-200" />
                        <div className="h-40 animate-pulse rounded-2xl bg-gray-100" />
                    </div>
                    <div className="space-y-4 lg:col-span-5">
                        <div className="h-64 animate-pulse rounded-2xl bg-gray-200" />
                        <div className="h-48 animate-pulse rounded-2xl bg-gray-100" />
                    </div>
                </div>
            </div>
        );
    }

    if (error || !template) {
        return (
            <div className="space-y-4">
                <Link
                    to={basePath}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-[#FF7200]"
                >
                    <ArrowLeft size={16} />
                    Back to Marketplace
                </Link>

                <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
                    <div className="flex items-start gap-3">
                        <AlertCircle
                            className="mt-0.5 shrink-0 text-red-600"
                            size={20}
                        />
                        <div>
                            <h1 className="text-base font-bold text-red-900">
                                Template not available
                            </h1>
                            <p className="mt-1 text-sm text-red-700">
                                {error ||
                                    "The requested template could not be found."}
                            </p>
                            <div className="mt-4 flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={handleRetry}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
                                >
                                    <RefreshCw size={14} />
                                    Try again
                                </button>
                                <Link
                                    to={basePath}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                                >
                                    Browse Marketplace
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    const isFree =
        Boolean(template.isFree) || Number(template.price || 0) === 0;
    const priceLabel = formatPaiseToINR(template.price, { isFree });
    const features = Array.isArray(template.features) ? template.features : [];
    const templateSections =
        Array.isArray(template.sections) && template.sections.length > 0
            ? template.sections
            : Array.isArray(template.templateConfig?.sectionsOrder) &&
              template.templateConfig.sectionsOrder.length > 0
            ? template.templateConfig.sectionsOrder.map(
                  (s) => s.label || s.id
              )
            : INCLUDED_SECTIONS;

    return (
        <div className="space-y-8">
            {/* Breadcrumb */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Link
                    to={basePath}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 transition hover:text-[#FF7200]"
                >
                    <ArrowLeft size={16} />
                    Back to Template Marketplace
                </Link>

                <div className="flex items-center gap-2 text-xs text-gray-500">
                    <span className="rounded-full border border-gray-200 bg-white px-3 py-1 font-semibold text-gray-700">
                        {template.category}
                    </span>
                    {template.version && (
                        <span className="rounded-full bg-gray-100 px-3 py-1 font-medium text-gray-600">
                            v{template.version}
                        </span>
                    )}
                </div>
            </div>

            {/* Main 2-Column Details Layout */}
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                {/* Left Column: Gallery, Features, Sections, Responsiveness */}
                <div className="space-y-6 lg:col-span-7">
                    <TemplateGallery
                        template={template}
                        onPreview={handlePreview}
                    />

                    {/* Features */}
                    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
                        <div className="flex items-center gap-2">
                            <Sparkles size={18} className="text-[#FF7200]" />
                            <h2 className="text-lg font-bold text-gray-900">
                                Key Template Features
                            </h2>
                        </div>

                        {features.length > 0 ? (
                            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                {features.map((feature) => (
                                    <div
                                        key={feature}
                                        className="flex items-start gap-2.5 rounded-xl border border-gray-100 bg-gray-50/80 p-3.5"
                                    >
                                        <CheckCircle2
                                            size={17}
                                            className="mt-0.5 shrink-0 text-emerald-600"
                                        />
                                        <span className="text-sm font-medium text-gray-700">
                                            {feature}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="mt-3 text-sm text-gray-500">
                                Fully customizable sections, typography, brand
                                colors, and multi-page support.
                            </p>
                        )}
                    </section>

                    {/* Included Sections & Responsive Support */}
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                            <div className="flex items-center gap-2">
                                <Layers size={18} className="text-[#FF7200]" />
                                <h2 className="text-base font-bold text-gray-900">
                                    Included Sections
                                </h2>
                            </div>
                            <ul className="mt-3 space-y-2">
                                {templateSections.map((sec) => (
                                    <li
                                        key={sec}
                                        className="flex items-center gap-2 text-xs font-medium text-gray-600"
                                    >
                                        <span className="h-1.5 w-1.5 rounded-full bg-[#FF7200]" />
                                        {sec}
                                    </li>
                                ))}
                            </ul>
                        </section>

                        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                            <div className="flex items-center gap-2">
                                <Smartphone
                                    size={18}
                                    className="text-[#FF7200]"
                                />
                                <h2 className="text-base font-bold text-gray-900">
                                    Responsive & Editor Ready
                                </h2>
                            </div>
                            <p className="mt-3 text-xs leading-relaxed text-gray-600">
                                Designed for mobile, tablet, and desktop
                                storefronts. After activation, an independent
                                snapshot is saved to your store so you can
                                edit sections, colors, products, and pages in
                                the TANDAVV editor.
                            </p>
                            <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-semibold text-gray-600">
                                <span className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-2.5 py-1">
                                    <Palette
                                        size={12}
                                        className="text-[#FF7200]"
                                    />
                                    Custom Theme
                                </span>
                                <span className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-2.5 py-1">
                                    <ShieldCheck
                                        size={12}
                                        className="text-emerald-600"
                                    />
                                    Safe Store Snapshot
                                </span>
                            </div>
                        </section>
                    </div>
                </div>

                {/* Right Column: Title, Actions, Pricing */}
                <div className="space-y-6 lg:col-span-5">
                    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
                        <div className="flex items-center justify-between gap-2">
                            <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#FF7200]">
                                {template.category}
                            </span>

                            <span
                                className={`rounded-full px-3 py-1 text-xs font-bold ${
                                    isFree
                                        ? "bg-emerald-600 text-white"
                                        : "bg-gray-900 text-white"
                                }`}
                            >
                                {priceLabel}
                            </span>
                        </div>

                        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">
                            {template.name}
                        </h1>

                        <p className="mt-3 text-sm leading-relaxed text-gray-600">
                            {template.description ||
                                "A professionally designed storefront template ready for customization in the TANDAVV editor."}
                        </p>

                        <div className="mt-6 space-y-3">
                            {isFree && freeTemplateUsed && (
                                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-800">
                                    You have already used your 1 free template on the Starter plan. Select <strong>Pro Storefront</strong> or <strong>Business Growth</strong> at checkout to use this template.
                                </div>
                            )}

                            <button
                                type="button"
                                onClick={() => handleSelectTemplate(template)}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF7200] px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-orange-200 transition hover:bg-orange-600"
                            >
                                <span>
                                    {isFree
                                        ? freeTemplateUsed
                                            ? "Use with Pro / Business Plan"
                                            : "Use Free Template"
                                        : `Use Template (${priceLabel})`}
                                </span>
                                <ArrowRight size={16} />
                            </button>

                            <button
                                type="button"
                                onClick={() => handlePreview(template)}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-700 transition hover:border-orange-300 hover:bg-orange-50 hover:text-[#FF7200]"
                            >
                                <Eye size={16} />
                                Open Live Interactive Preview
                            </button>
                        </div>
                    </div>

                    <TemplatePricing template={template} plans={plans} />
                </div>
            </div>

            {/* Related Templates */}
            {related.length > 0 && (
                <section className="space-y-4 border-t border-gray-200 pt-8">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-xl font-bold text-gray-900">
                                Related Templates
                            </h2>
                            <p className="text-sm text-gray-500">
                                More designs in {template.category}
                            </p>
                        </div>

                        <Link
                            to={basePath}
                            className="text-sm font-semibold text-[#FF7200] hover:underline"
                        >
                            View all
                        </Link>
                    </div>

                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                        {related.map((item) => (
                            <TemplateCard
                                key={item._id || item.slug}
                                template={item}
                                freeLimitReached={freeTemplateUsed}
                                activatedFreeSlug={activatedFreeSlug}
                                onPreview={handlePreview}
                                onDetails={handleOpenDetails}
                                onSelect={handleSelectTemplate}
                            />
                        ))}
                    </div>
                </section>
            )}

            <TemplateLoginModal {...loginModalProps} />
        </div>
    );
}
