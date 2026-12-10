// src/admin/pages/Templates.jsx

import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import {
    PanelsTopLeft,
    CheckCircle2,
    Sparkles,
    Tag,
    Search,
    RefreshCw,
    Plus,
    Pencil,
    Trash2,
    Eye,
    Power,
    X,
    Loader2,
    AlertCircle,
    ChevronLeft,
    ChevronRight,
    Clock,
    CreditCard,
} from "lucide-react";

import { apiFetch, getStoredUser } from "../../utils/api";
import { formatPaiseToINR } from "../../utils/templateApi";

const TEMPLATES_PER_PAGE = 8;

const formatPlanExpiryLabel = (days) => {
    const parsed = Number(days ?? 0);
    if (!Number.isFinite(parsed) || parsed <= 0) {
        return "Lifetime (No Expiry)";
    }
    return `${parsed} day${parsed === 1 ? "" : "s"}`;
};

const EMPTY_FORM = {
    name: "",
    slug: "",
    category: "",
    description: "",
    thumbnail: "",
    priceRupees: "0",
    isFree: true,
    isPublished: true,
    version: "1.0.0",
    featuresText: "",
};

function SummaryCard({ title, value, icon: Icon, description }) {
    return (
        <div className="rounded-xl border border-gray-200 bg-white p-5">
            <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">{title}</p>
                <div className="rounded-lg bg-orange-50 p-2 text-orange-600">
                    <Icon size={19} />
                </div>
            </div>
            <h3 className="mt-3 text-2xl font-semibold text-gray-900">
                {value ?? 0}
            </h3>
            <p className="mt-1 text-xs text-gray-400">{description}</p>
        </div>
    );
}

export default function AdminTemplates() {
    const outletContext = useOutletContext() || {};
    const currentUser = outletContext.currentUser || getStoredUser();

    const isSuperAdmin = currentUser?.role === "superadmin";
    const permissions = Array.isArray(currentUser?.permissions)
        ? currentUser.permissions
        : [];

    const canCreateTemplates =
        isSuperAdmin || permissions.includes("Create Templates");
    const canEditTemplates =
        isSuperAdmin || permissions.includes("Edit Templates");
    const canDeleteTemplates =
        isSuperAdmin || permissions.includes("Delete Templates");

    const [templates, setTemplates] = useState([]);
    const [categories, setCategories] = useState([]);
    const [statistics, setStatistics] = useState({
        total: 0,
        published: 0,
        free: 0,
        paid: 0,
    });
    const [pagination, setPagination] = useState({
        total: 0,
        page: 1,
        limit: TEMPLATES_PER_PAGE,
        totalPages: 1,
    });

    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("all");
    const [pricingFilter, setPricingFilter] = useState("all");
    const [statusFilter, setStatusFilter] = useState("all");
    const [refreshKey, setRefreshKey] = useState(0);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [processingId, setProcessingId] = useState(null);
    const [error, setError] = useState("");
    const [actionMessage, setActionMessage] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [editingTemplate, setEditingTemplate] = useState(null);
    const [formData, setFormData] = useState(EMPTY_FORM);
    const [selectedTemplate, setSelectedTemplate] = useState(null);
    const [deletingTemplate, setDeletingTemplate] = useState(null);

    const [plans, setPlans] = useState([]);
    const [plansLoading, setPlansLoading] = useState(true);
    const [editingPlan, setEditingPlan] = useState(null);
    const [planForm, setPlanForm] = useState({
        name: "",
        monthlyPriceRupees: "0",
        yearlyPriceRupees: "0",
        monthlyDurationDays: "0",
        yearlyDurationDays: "0",
    });
    const [savingPlan, setSavingPlan] = useState(false);

    const triggerReload = () => {
        setLoading(true);
        setPlansLoading(true);
        setError("");
        setRefreshKey((k) => k + 1);
    };

    useEffect(() => {
        const controller = new AbortController();
        const params = new URLSearchParams({
            page: String(page),
            limit: String(TEMPLATES_PER_PAGE),
            search,
            category: categoryFilter,
            pricing: pricingFilter,
            status: statusFilter,
        });

        apiFetch(`/admin/templates?${params.toString()}`, {
            signal: controller.signal,
        })
            .then((res) => {
                setError("");
                setTemplates(Array.isArray(res?.data) ? res.data : []);
                setCategories(Array.isArray(res?.categories) ? res.categories : []);
                if (res?.statistics) setStatistics(res.statistics);
                if (res?.pagination) setPagination(res.pagination);
            })
            .catch((err) => {
                if (err.name === "AbortError") return;
                console.error("Failed to fetch admin templates:", err);
                setError(err.message || "Failed to load templates.");
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            });

        return () => controller.abort();
    }, [page, search, categoryFilter, pricingFilter, statusFilter, refreshKey]);

    useEffect(() => {
        const controller = new AbortController();

        apiFetch("/admin/templates/plans", {
            signal: controller.signal,
        })
            .then((res) => {
                setPlans(Array.isArray(res?.data) ? res.data : []);
            })
            .catch((err) => {
                if (err.name === "AbortError") return;
                console.error("Failed to fetch admin plan settings:", err);
                setError((prev) => prev || err.message || "Failed to load subscription plans.");
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setPlansLoading(false);
                }
            });

        return () => controller.abort();
    }, [refreshKey]);

    const openCreateModal = () => {
        if (!canCreateTemplates) return;
        setEditingTemplate(null);
        setFormData(EMPTY_FORM);
        setShowForm(true);
    };

    const openEditModal = (tpl) => {
        if (!canEditTemplates) return;
        setEditingTemplate(tpl);
        setFormData({
            name: tpl.name || "",
            slug: tpl.slug || "",
            category: tpl.category || "",
            description: tpl.description || "",
            thumbnail: tpl.thumbnail || "",
            priceRupees: String(Math.round(Number(tpl.price || 0) / 100)),
            isFree: Boolean(tpl.isFree) || Number(tpl.price || 0) === 0,
            isPublished: Boolean(tpl.isPublished && tpl.isActive),
            version: tpl.version || "1.0.0",
            featuresText: Array.isArray(tpl.features)
                ? tpl.features.join(", ")
                : "",
        });
        setShowForm(true);
    };

    const handleSaveTemplate = async (e) => {
        e.preventDefault();
        if (saving) return;

        setSaving(true);
        setError("");
        setActionMessage("");

        const rupees = Math.max(0, Number(formData.priceRupees || 0));
        const pricePaise = formData.isFree ? 0 : Math.round(rupees * 100);
        const features = formData.featuresText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);

        const payload = {
            name: formData.name.trim(),
            ...(editingTemplate ? {} : { slug: formData.slug.trim() || undefined }),
            category: formData.category.trim(),
            description: formData.description.trim(),
            thumbnail: formData.thumbnail.trim(),
            price: pricePaise,
            isFree: pricePaise === 0,
            isPublished: Boolean(formData.isPublished),
            isActive: Boolean(formData.isPublished),
            version: formData.version.trim() || "1.0.0",
            features,
        };

        try {
            if (editingTemplate) {
                await apiFetch(`/admin/templates/${editingTemplate._id}`, {
                    method: "PUT",
                    body: payload,
                });
                setActionMessage("Template updated successfully.");
            } else {
                await apiFetch("/admin/templates", {
                    method: "POST",
                    body: payload,
                });
                setActionMessage("Template created successfully.");
            }
            setShowForm(false);
            triggerReload();
        } catch (err) {
            setError(err.message || "Failed to save template.");
        } finally {
            setSaving(false);
        }
    };

    const handleTogglePublish = async (tpl) => {
        if (!canEditTemplates || processingId) return;
        const currentlyPublished = Boolean(tpl.isPublished && tpl.isActive);
        try {
            setProcessingId(tpl._id);
            setError("");
            setActionMessage("");
            await apiFetch(`/admin/templates/${tpl._id}/status`, {
                method: "PATCH",
                body: {
                    isPublished: !currentlyPublished,
                    isActive: !currentlyPublished,
                },
            });
            setActionMessage(
                `Template ${!currentlyPublished ? "published" : "unpublished"}.`
            );
            triggerReload();
        } catch (err) {
            setError(err.message || "Failed to update template status.");
        } finally {
            setProcessingId(null);
        }
    };

    const handleDeleteTemplate = async () => {
        if (!canDeleteTemplates || !deletingTemplate || processingId) return;
        try {
            setProcessingId(deletingTemplate._id);
            setError("");
            setActionMessage("");
            await apiFetch(`/admin/templates/${deletingTemplate._id}`, {
                method: "DELETE",
            });
            setDeletingTemplate(null);
            setActionMessage("Template deleted successfully.");
            triggerReload();
        } catch (err) {
            setError(err.message || "Failed to delete template.");
            setDeletingTemplate(null);
        } finally {
            setProcessingId(null);
        }
    };

    const handleInspectDetails = async (tpl) => {
        try {
            const res = await apiFetch(`/admin/templates/${tpl._id}`);
            setSelectedTemplate(res?.data || tpl);
        } catch {
            setSelectedTemplate(tpl);
        }
    };

    const openEditPlanModal = (plan) => {
        if (!isSuperAdmin || !plan) return;
        setError("");
        setActionMessage("");
        setEditingPlan(plan);
        setPlanForm({
            name: plan.name || "",
            monthlyPriceRupees: String(
                Math.round(Number(plan.monthlyPricePaise || 0) / 100)
            ),
            yearlyPriceRupees: String(
                Math.round(Number(plan.yearlyPricePaise || 0) / 100)
            ),
            monthlyDurationDays: String(Number(plan.monthlyDurationDays ?? 0)),
            yearlyDurationDays: String(Number(plan.yearlyDurationDays ?? 0)),
        });
    };

    const handleSavePlan = async (e) => {
        e.preventDefault();
        if (!isSuperAdmin || !editingPlan || savingPlan) return;

        const monthlyPriceRupees = Number(planForm.monthlyPriceRupees);
        const yearlyPriceRupees = Number(planForm.yearlyPriceRupees);
        const monthlyDurationDays = Number.parseInt(planForm.monthlyDurationDays, 10);
        const yearlyDurationDays = Number.parseInt(planForm.yearlyDurationDays, 10);

        if (
            !Number.isFinite(monthlyPriceRupees) ||
            monthlyPriceRupees < 0 ||
            !Number.isFinite(yearlyPriceRupees) ||
            yearlyPriceRupees < 0
        ) {
            setError("Plan prices must be zero or positive INR amounts.");
            return;
        }

        if (
            !Number.isInteger(monthlyDurationDays) ||
            monthlyDurationDays < 0 ||
            monthlyDurationDays > 3650 ||
            !Number.isInteger(yearlyDurationDays) ||
            yearlyDurationDays < 0 ||
            yearlyDurationDays > 3650
        ) {
            setError("Expiry durations must be whole days between 0 (Lifetime) and 3650.");
            return;
        }

        try {
            setSavingPlan(true);
            setError("");
            setActionMessage("");

            const res = await apiFetch(`/admin/templates/plans/${editingPlan.id}`, {
                method: "PUT",
                body: {
                    name: planForm.name.trim() || editingPlan.name,
                    monthlyPricePaise: Math.round(monthlyPriceRupees * 100),
                    yearlyPricePaise: Math.round(yearlyPriceRupees * 100),
                    monthlyDurationDays,
                    yearlyDurationDays,
                },
            });

            if (res?.data) {
                setPlans((prev) =>
                    prev.map((item) =>
                        item.id === editingPlan.id ? res.data : item
                    )
                );
            }

            setActionMessage(
                `Updated ${planForm.name.trim() || editingPlan.name} plan pricing and expiry.`
            );
            setEditingPlan(null);
            triggerReload();
        } catch (err) {
            setError(err.message || "Failed to update subscription plan.");
        } finally {
            setSavingPlan(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">
                        Template Management
                    </h1>
                    <p className="mt-1 text-sm text-gray-500">
                        Manage marketplace templates, pricing, and publication status.
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={triggerReload}
                        className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                        <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
                        Refresh
                    </button>

                    {canCreateTemplates && (
                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700"
                        >
                            <Plus size={16} />
                            Add Template
                        </button>
                    )}
                </div>
            </div>

            {actionMessage && (
                <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                    {actionMessage}
                </div>
            )}

            {error && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    <div className="flex items-center gap-2">
                        <AlertCircle size={17} />
                        <span>{error}</span>
                    </div>
                    <button
                        type="button"
                        onClick={triggerReload}
                        className="font-semibold hover:underline"
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* Summary */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <SummaryCard
                    title="Total Templates"
                    value={statistics.total}
                    icon={PanelsTopLeft}
                    description="All templates in catalog"
                />
                <SummaryCard
                    title="Published"
                    value={statistics.published}
                    icon={CheckCircle2}
                    description="Visible in marketplace"
                />
                <SummaryCard
                    title="Free Templates"
                    value={statistics.free}
                    icon={Sparkles}
                    description="Eligible for Starter free allowance"
                />
                <SummaryCard
                    title="Paid Templates"
                    value={statistics.paid}
                    icon={Tag}
                    description="Premium licensed templates"
                />
            </div>

            {/* Subscription Plans Pricing & Expiry */}
            <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                        <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
                            <CreditCard size={18} className="text-orange-600" />
                            Template Plans, Pricing &amp; Expiry
                        </h2>
                        <p className="mt-1 text-xs text-gray-500">
                            Configure monthly/yearly INR pricing and plan validity days across all plans (0 days = Lifetime / No Expiry).
                        </p>
                    </div>
                    {!isSuperAdmin && (
                        <span className="inline-flex items-center rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-medium text-gray-600">
                            Super Admin only for plan edits
                        </span>
                    )}
                </div>

                {plansLoading && plans.length === 0 ? (
                    <div className="mt-4 flex items-center gap-2 text-sm text-gray-500">
                        <Loader2 size={16} className="animate-spin text-orange-600" />
                        Loading subscription plans...
                    </div>
                ) : (
                    <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
                        {plans.map((plan) => (
                            <div
                                key={plan.id}
                                className="flex flex-col justify-between rounded-xl border border-gray-200 bg-gray-50/60 p-4"
                            >
                                <div>
                                    <div className="flex items-center justify-between gap-2">
                                        <h3 className="text-base font-bold text-gray-900">
                                            {plan.name}
                                        </h3>
                                        <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-gray-500 ring-1 ring-gray-200">
                                            {plan.id}
                                        </span>
                                    </div>

                                    <div className="mt-3 grid grid-cols-2 gap-2.5">
                                        <div className="rounded-lg border border-gray-200 bg-white p-2.5">
                                            <p className="text-[11px] font-medium text-gray-500">
                                                Monthly Plan
                                            </p>
                                            <p className="mt-0.5 text-sm font-bold text-gray-900">
                                                {formatPaiseToINR(plan.monthlyPricePaise, {
                                                    isFree: Number(plan.monthlyPricePaise || 0) === 0,
                                                })}
                                            </p>
                                            <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-gray-600">
                                                <Clock size={11} className="text-orange-600" />
                                                {formatPlanExpiryLabel(plan.monthlyDurationDays)}
                                            </p>
                                        </div>

                                        <div className="rounded-lg border border-gray-200 bg-white p-2.5">
                                            <p className="text-[11px] font-medium text-gray-500">
                                                Yearly Plan
                                            </p>
                                            <p className="mt-0.5 text-sm font-bold text-gray-900">
                                                {formatPaiseToINR(plan.yearlyPricePaise, {
                                                    isFree: Number(plan.yearlyPricePaise || 0) === 0,
                                                })}
                                            </p>
                                            <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-gray-600">
                                                <Clock size={11} className="text-orange-600" />
                                                {formatPlanExpiryLabel(plan.yearlyDurationDays)}
                                            </p>
                                        </div>
                                    </div>

                                    {Array.isArray(plan.features) && plan.features.length > 0 && (
                                        <ul className="mt-3 space-y-1 text-xs text-gray-600">
                                            {plan.features.slice(0, 3).map((feat) => (
                                                <li key={feat} className="truncate">
                                                    • {feat}
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>

                                {isSuperAdmin && (
                                    <button
                                        type="button"
                                        onClick={() => openEditPlanModal(plan)}
                                        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-orange-200 bg-white px-3 py-2 text-xs font-semibold text-orange-700 transition hover:bg-orange-50"
                                    >
                                        <Pencil size={13} />
                                        Edit Price &amp; Expiry
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Filters & Table */}
            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
                <div className="flex flex-col justify-between gap-3 border-b border-gray-100 p-5 lg:flex-row lg:items-center">
                    <div className="relative flex-1 lg:max-w-sm">
                        <Search
                            size={17}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />
                        <input
                            type="text"
                            placeholder="Search templates..."
                            value={search}
                            onChange={(e) => {
                                setLoading(true);
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            className="w-full rounded-xl border border-gray-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-orange-500"
                        />
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <select
                            value={categoryFilter}
                            onChange={(e) => {
                                setLoading(true);
                                setCategoryFilter(e.target.value);
                                setPage(1);
                            }}
                            className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-orange-500"
                        >
                            <option value="all">All Categories</option>
                            {categories.map((cat) => (
                                <option key={cat} value={cat}>
                                    {cat}
                                </option>
                            ))}
                        </select>

                        <select
                            value={pricingFilter}
                            onChange={(e) => {
                                setLoading(true);
                                setPricingFilter(e.target.value);
                                setPage(1);
                            }}
                            className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-orange-500"
                        >
                            <option value="all">All Pricing</option>
                            <option value="free">Free</option>
                            <option value="paid">Paid</option>
                        </select>

                        <select
                            value={statusFilter}
                            onChange={(e) => {
                                setLoading(true);
                                setStatusFilter(e.target.value);
                                setPage(1);
                            }}
                            className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-orange-500"
                        >
                            <option value="all">All Status</option>
                            <option value="published">Published</option>
                            <option value="unpublished">Unpublished</option>
                        </select>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[880px] text-left">
                        <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                            <tr>
                                <th className="px-5 py-3.5 font-medium">Template</th>
                                <th className="px-5 py-3.5 font-medium">Category</th>
                                <th className="px-5 py-3.5 font-medium">Price</th>
                                <th className="px-5 py-3.5 font-medium">Version</th>
                                <th className="px-5 py-3.5 font-medium">Status</th>
                                <th className="px-5 py-3.5 text-right font-medium">Actions</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-gray-100 text-sm">
                            {loading ? (
                                <tr>
                                    <td colSpan="6" className="py-12 text-center text-gray-500">
                                        Loading templates...
                                    </td>
                                </tr>
                            ) : templates.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="py-12 text-center text-gray-500">
                                        No templates found.
                                    </td>
                                </tr>
                            ) : (
                                templates.map((tpl) => {
                                    const isPub = Boolean(tpl.isPublished && tpl.isActive);
                                    const isFree =
                                        Boolean(tpl.isFree) || Number(tpl.price || 0) === 0;
                                    return (
                                        <tr key={tpl._id} className="hover:bg-gray-50">
                                            <td className="px-5 py-4">
                                                <p className="font-semibold text-gray-900">
                                                    {tpl.name}
                                                </p>
                                                <p className="text-xs text-gray-400">
                                                    {tpl.slug}
                                                </p>
                                            </td>
                                            <td className="px-5 py-4 text-gray-600">
                                                {tpl.category}
                                            </td>
                                            <td className="px-5 py-4 font-semibold text-gray-900">
                                                {formatPaiseToINR(tpl.price, { isFree })}
                                            </td>
                                            <td className="px-5 py-4 text-gray-500">
                                                v{tpl.version || "1.0.0"}
                                            </td>
                                            <td className="px-5 py-4">
                                                <span
                                                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                                        isPub
                                                            ? "bg-green-50 text-green-700"
                                                            : "bg-gray-100 text-gray-600"
                                                    }`}
                                                >
                                                    {isPub ? "Published" : "Unpublished"}
                                                </span>
                                            </td>
                                            <td className="px-5 py-4 text-right">
                                                <div className="inline-flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleInspectDetails(tpl)}
                                                        title="View details"
                                                        className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                                                    >
                                                        <Eye size={16} />
                                                    </button>

                                                    {canEditTemplates && (
                                                        <>
                                                            <button
                                                                type="button"
                                                                onClick={() => openEditModal(tpl)}
                                                                title="Edit template"
                                                                className="rounded-lg p-2 text-gray-500 hover:bg-orange-50 hover:text-orange-600"
                                                            >
                                                                <Pencil size={16} />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                disabled={processingId === tpl._id}
                                                                onClick={() => handleTogglePublish(tpl)}
                                                                title={
                                                                    isPub ? "Unpublish" : "Publish"
                                                                }
                                                                className="rounded-lg p-2 text-gray-500 hover:bg-blue-50 hover:text-blue-600 disabled:opacity-50"
                                                            >
                                                                <Power size={16} />
                                                            </button>
                                                        </>
                                                    )}

                                                    {canDeleteTemplates && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setDeletingTemplate(tpl)}
                                                            title="Delete template"
                                                            className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {pagination.totalPages > 1 && (
                    <div className="flex items-center justify-between border-t border-gray-100 px-5 py-3 text-xs text-gray-500">
                        <span>
                            Page {pagination.page} of {pagination.totalPages} ({pagination.total} templates)
                        </span>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                disabled={page <= 1}
                                onClick={() => {
                                    setLoading(true);
                                    setPage((p) => Math.max(1, p - 1));
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                            >
                                <ChevronLeft size={14} /> Prev
                            </button>
                            <button
                                type="button"
                                disabled={page >= pagination.totalPages}
                                onClick={() => {
                                    setLoading(true);
                                    setPage((p) => Math.min(pagination.totalPages, p + 1));
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                            >
                                Next <ChevronRight size={14} />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Create / Edit Modal */}
            {showForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
                        <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                            <h2 className="text-lg font-bold text-gray-900">
                                {editingTemplate ? "Edit Template" : "Create Template"}
                            </h2>
                            <button
                                type="button"
                                onClick={() => setShowForm(false)}
                                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleSaveTemplate} className="mt-4 space-y-4">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-gray-700">
                                        Template Name *
                                    </label>
                                    <input
                                        required
                                        value={formData.name}
                                        onChange={(e) =>
                                            setFormData((p) => ({ ...p, name: e.target.value }))
                                        }
                                        className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-500"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-gray-700">
                                        Category *
                                    </label>
                                    <input
                                        required
                                        value={formData.category}
                                        onChange={(e) =>
                                            setFormData((p) => ({
                                                ...p,
                                                category: e.target.value,
                                            }))
                                        }
                                        placeholder="e.g. E-commerce"
                                        className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-500"
                                    />
                                </div>
                            </div>

                            {!editingTemplate && (
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-gray-700">
                                        Slug (optional)
                                    </label>
                                    <input
                                        value={formData.slug}
                                        onChange={(e) =>
                                            setFormData((p) => ({ ...p, slug: e.target.value }))
                                        }
                                        placeholder="auto-generated from name"
                                        className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-500"
                                    />
                                </div>
                            )}

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-gray-700">
                                    Description
                                </label>
                                <textarea
                                    rows={2}
                                    value={formData.description}
                                    onChange={(e) =>
                                        setFormData((p) => ({
                                            ...p,
                                            description: e.target.value,
                                        }))
                                    }
                                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-500"
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-gray-700">
                                        Price (INR ₹)
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        disabled={formData.isFree}
                                        value={formData.isFree ? "0" : formData.priceRupees}
                                        onChange={(e) =>
                                            setFormData((p) => ({
                                                ...p,
                                                priceRupees: e.target.value,
                                            }))
                                        }
                                        className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-500 disabled:bg-gray-100"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-gray-700">
                                        Version
                                    </label>
                                    <input
                                        value={formData.version}
                                        onChange={(e) =>
                                            setFormData((p) => ({
                                                ...p,
                                                version: e.target.value,
                                            }))
                                        }
                                        className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-500"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-gray-700">
                                    Features (comma-separated)
                                </label>
                                <input
                                    value={formData.featuresText}
                                    onChange={(e) =>
                                        setFormData((p) => ({
                                            ...p,
                                            featuresText: e.target.value,
                                        }))
                                    }
                                    placeholder="Responsive layout, Product grid, Custom SEO"
                                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-500"
                                />
                            </div>

                            <div className="flex flex-wrap gap-5 pt-1 text-sm">
                                <label className="flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        checked={formData.isFree}
                                        onChange={(e) =>
                                            setFormData((p) => ({
                                                ...p,
                                                isFree: e.target.checked,
                                                priceRupees: e.target.checked ? "0" : p.priceRupees,
                                            }))
                                        }
                                        className="accent-orange-600"
                                    />
                                    Free Template
                                </label>

                                <label className="flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        checked={formData.isPublished}
                                        onChange={(e) =>
                                            setFormData((p) => ({
                                                ...p,
                                                isPublished: e.target.checked,
                                            }))
                                        }
                                        className="accent-orange-600"
                                    />
                                    Published in Marketplace
                                </label>
                            </div>

                            <div className="flex justify-end gap-2 pt-3">
                                <button
                                    type="button"
                                    onClick={() => setShowForm(false)}
                                    className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
                                >
                                    {saving && <Loader2 size={15} className="animate-spin" />}
                                    {editingTemplate ? "Save Changes" : "Create Template"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Details Modal */}
            {selectedTemplate && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                            <h2 className="text-lg font-bold text-gray-900">
                                {selectedTemplate.name}
                            </h2>
                            <button
                                type="button"
                                onClick={() => setSelectedTemplate(null)}
                                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <dl className="mt-4 space-y-2.5 text-sm">
                            <div className="flex justify-between">
                                <dt className="text-gray-500">Slug</dt>
                                <dd className="font-medium text-gray-900">{selectedTemplate.slug}</dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-gray-500">Category</dt>
                                <dd className="font-medium text-gray-900">{selectedTemplate.category}</dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-gray-500">Price</dt>
                                <dd className="font-semibold text-gray-900">
                                    {formatPaiseToINR(selectedTemplate.price, {
                                        isFree: selectedTemplate.isFree,
                                    })}
                                </dd>
                            </div>
                            {selectedTemplate.purchaseCount !== undefined && (
                                <div className="flex justify-between">
                                    <dt className="text-gray-500">Completed Purchases</dt>
                                    <dd className="font-semibold text-gray-900">
                                        {selectedTemplate.purchaseCount}
                                    </dd>
                                </div>
                            )}
                            {selectedTemplate.storeCount !== undefined && (
                                <div className="flex justify-between">
                                    <dt className="text-gray-500">Active Stores Using</dt>
                                    <dd className="font-semibold text-gray-900">
                                        {selectedTemplate.storeCount}
                                    </dd>
                                </div>
                            )}
                        </dl>

                        {selectedTemplate.description && (
                            <p className="mt-4 rounded-xl bg-gray-50 p-3 text-xs leading-relaxed text-gray-600">
                                {selectedTemplate.description}
                            </p>
                        )}
                    </div>
                </div>
            )}

            {/* Delete Confirm Modal */}
            {deletingTemplate && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
                        <h3 className="text-lg font-bold text-gray-900">
                            Delete Template?
                        </h3>
                        <p className="mt-2 text-sm text-gray-500">
                            Are you sure you want to delete <strong>{deletingTemplate.name}</strong>? Templates with existing purchases cannot be deleted.
                        </p>
                        <div className="mt-5 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setDeletingTemplate(null)}
                                className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleDeleteTemplate}
                                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Edit Plan Price & Expiry Modal (Super Admin Only) */}
            {editingPlan && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <h3 className="text-lg font-bold text-gray-900">
                                    Edit {editingPlan.name} Plan
                                </h3>
                                <p className="mt-0.5 text-xs text-gray-500">
                                    Changes apply immediately to template pricing cards, checkout, and new subscriptions.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setEditingPlan(null)}
                                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleSavePlan} className="mt-5 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-gray-700">
                                    Plan Display Name
                                </label>
                                <input
                                    type="text"
                                    value={planForm.name}
                                    onChange={(e) =>
                                        setPlanForm((prev) => ({
                                            ...prev,
                                            name: e.target.value,
                                        }))
                                    }
                                    required
                                    className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-500"
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="block text-xs font-semibold text-gray-700">
                                        Monthly Price (INR ₹)
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="1"
                                        value={planForm.monthlyPriceRupees}
                                        onChange={(e) =>
                                            setPlanForm((prev) => ({
                                                ...prev,
                                                monthlyPriceRupees: e.target.value,
                                            }))
                                        }
                                        required
                                        className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-500"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-gray-700">
                                        Yearly Price (INR ₹)
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="1"
                                        value={planForm.yearlyPriceRupees}
                                        onChange={(e) =>
                                            setPlanForm((prev) => ({
                                                ...prev,
                                                yearlyPriceRupees: e.target.value,
                                            }))
                                        }
                                        required
                                        className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-500"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="block text-xs font-semibold text-gray-700">
                                        Monthly Expiry (Days)
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        max="3650"
                                        step="1"
                                        value={planForm.monthlyDurationDays}
                                        onChange={(e) =>
                                            setPlanForm((prev) => ({
                                                ...prev,
                                                monthlyDurationDays: e.target.value,
                                            }))
                                        }
                                        required
                                        className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-500"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-gray-700">
                                        Yearly Expiry (Days)
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        max="3650"
                                        step="1"
                                        value={planForm.yearlyDurationDays}
                                        onChange={(e) =>
                                            setPlanForm((prev) => ({
                                                ...prev,
                                                yearlyDurationDays: e.target.value,
                                            }))
                                        }
                                        required
                                        className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-orange-500"
                                    />
                                </div>
                            </div>

                            <p className="rounded-xl bg-orange-50 px-3 py-2 text-xs text-orange-800">
                                Enter <strong>0</strong> for Lifetime / No Expiry, or enter a positive number of days (for example <strong>30</strong> for monthly or <strong>365</strong> for yearly).
                            </p>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setEditingPlan(null)}
                                    className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={savingPlan}
                                    className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
                                >
                                    {savingPlan && <Loader2 size={15} className="animate-spin" />}
                                    Save Plan
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
