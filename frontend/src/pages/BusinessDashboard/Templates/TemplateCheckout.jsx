// src/pages/BusinessDashboard/Templates/TemplateCheckout.jsx

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
    ArrowLeft,
    ArrowRight,
    Check,
    CheckCircle2,
    AlertCircle,
    CreditCard,
    Loader2,
    RefreshCw,
    Store,
    Sparkles,
    XCircle,
} from "lucide-react";

import PurchaseSummary from "../../../components/BusinessDashboard/Templates/PurchaseSummary";
import { apiFetch, getStoredUser } from "../../../utils/api";
import {
    activateFreeTemplate,
    fetchTemplateDetails,
    fetchUserPurchases,
    formatPaiseToINR,
    initiateTemplateCheckout,
    loadRazorpayScript,
    verifyTemplatePurchase,
} from "../../../utils/templateApi";

export default function TemplateCheckout() {
    const { templateId } = useParams();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const user = getStoredUser();

    const requestedStoreId = searchParams.get("storeId") || "";
    const isUpgradeMode = searchParams.get("mode") === "upgrade" || Boolean(requestedStoreId);

    const [template, setTemplate] = useState(null);
    const [plans, setPlans] = useState([]);
    const [existingStores, setExistingStores] = useState([]);
    const [hasUsedFreeTemplate, setHasUsedFreeTemplate] = useState(false);

    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [reloadKey, setReloadKey] = useState(0);

    // Selection state
    const [selectedPlanId, setSelectedPlanId] = useState("starter");
    const [billingCycle, setBillingCycle] = useState("monthly");
    const [storeMode, setStoreMode] = useState(isUpgradeMode ? "existing" : "new");
    const [selectedStoreId, setSelectedStoreId] = useState(requestedStoreId);
    const [preserveStoreConfig, setPreserveStoreConfig] = useState(isUpgradeMode);
    const [storeName, setStoreName] = useState("");

    // Checkout & payment state machine
    const [status, setStatus] = useState("idle");
    const [statusError, setStatusError] = useState("");
    const [serverPricing, setServerPricing] = useState(null);
    const [pendingVerification, setPendingVerification] = useState(null);
    const [activationResult, setActivationResult] = useState(null);

    const submittingRef = useRef(false);

    useEffect(() => {
        const controller = new AbortController();

        Promise.all([
            fetchTemplateDetails(templateId, { signal: controller.signal }),
            apiFetch("/config/all", { signal: controller.signal }).catch(() => ({
                data: [],
            })),
            fetchUserPurchases({ status: "completed", limit: 50, signal: controller.signal }).catch(() => ({
                data: [],
            })),
        ])
            .then(([tplRes, storesRes, purchasesRes]) => {
                const loadedTemplate = tplRes?.data?.template || null;
                const loadedPlans = Array.isArray(tplRes?.data?.plans)
                    ? tplRes.data.plans
                    : [];
                const storeList = Array.isArray(storesRes?.data)
                    ? storesRes.data.filter((s) => s.status !== "suspended")
                    : [];
                const purchaseList = Array.isArray(purchasesRes?.data)
                    ? purchasesRes.data
                    : [];
                const usedFree =
                    Boolean(purchasesRes?.freeTemplateUsed) ||
                    purchaseList.some((p) => Number(p.totalAmount || 0) === 0);

                setLoadError("");
                setTemplate(loadedTemplate);
                setPlans(loadedPlans);
                setExistingStores(storeList);
                setHasUsedFreeTemplate(usedFree);

                const isTplFree =
                    Boolean(loadedTemplate?.isFree) ||
                    Number(loadedTemplate?.price || 0) === 0;
                const starterPlan = loadedPlans.find((p) => p.id === "starter");
                const isStarterFreeBlocked =
                    isTplFree &&
                    starterPlan?.maxFreeTemplates !== null &&
                    starterPlan?.maxFreeTemplates !== undefined &&
                    (starterPlan.maxFreeTemplates === 0 || usedFree);
                const isStarterPaidBlocked =
                    !isTplFree && starterPlan?.allowPaidTemplates === false;

                const matchedStore = requestedStoreId
                    ? storeList.find((s) => String(s._id) === String(requestedStoreId)) || null
                    : null;

                if (matchedStore) {
                    setStoreMode("existing");
                    setSelectedStoreId(matchedStore._id);
                    setPreserveStoreConfig(true);

                    const currentPlan = String(matchedStore.plan || "starter").toLowerCase();
                    const nextUpgradePlan =
                        currentPlan === "starter"
                            ? loadedPlans.find((p) => p.id === "business_growth")?.id ||
                              loadedPlans.find((p) => p.id === "pro")?.id
                            : currentPlan === "pro"
                            ? loadedPlans.find((p) => p.id === "business_growth")?.id
                            : null;
                    if (nextUpgradePlan) {
                        setSelectedPlanId(nextUpgradePlan);
                    }
                } else {
                    if (isStarterFreeBlocked || isStarterPaidBlocked) {
                        const fallbackPlan =
                            loadedPlans.find((p) => p.id !== "starter") || loadedPlans[0];
                        if (fallbackPlan?.id) {
                            setSelectedPlanId((prev) =>
                                prev === "starter" ? fallbackPlan.id : prev
                            );
                        }
                    }
                    if (storeList.length > 0) {
                        setSelectedStoreId(storeList[0]._id);
                    }
                }
                if (loadedTemplate?.name) {
                    setStoreName((prev) => prev || loadedTemplate.name);
                }
            })
            .catch((err) => {
                if (err.name === "AbortError") return;
                console.error("Failed to load checkout data:", err);
                setTemplate(null);
                setLoadError(err.message || "Unable to load checkout details.");
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            });

        return () => controller.abort();
    }, [templateId, reloadKey, requestedStoreId]);

    const handleRetryLoad = useCallback(() => {
        setLoading(true);
        setLoadError("");
        setReloadKey((k) => k + 1);
    }, []);

    const selectedPlan = useMemo(() => {
        return (
            plans.find((p) => p.id === selectedPlanId) ||
            plans[0] || {
                id: "starter",
                name: "Starter",
                monthlyPricePaise: 0,
                yearlyPricePaise: 0,
            }
        );
    }, [plans, selectedPlanId]);

    const catalogTemplateAmountPaise =
        template?.isFree || Number(template?.price || 0) === 0
            ? 0
            : Number(template?.price || 0);

    const catalogPlanAmountPaise =
        billingCycle === "yearly"
            ? Number(selectedPlan?.yearlyPricePaise || 0)
            : Number(selectedPlan?.monthlyPricePaise || 0);

    const effectiveUpgradeOnly =
        storeMode === "existing" && preserveStoreConfig;

    const templateAmountPaise =
        serverPricing?.templateAmountPaise ??
        (effectiveUpgradeOnly ? 0 : catalogTemplateAmountPaise);
    const planAmountPaise =
        serverPricing?.planAmountPaise ?? catalogPlanAmountPaise;
    const subtotalPaise =
        serverPricing?.subtotalPaise ?? templateAmountPaise + planAmountPaise;
    const gstRatePercent = Number(
        serverPricing?.gstRatePercent ?? selectedPlan?.gstRatePercent ?? 0
    );
    const gstMode =
        serverPricing?.gstMode ||
        (selectedPlan?.gstMode === "exclusive" ? "exclusive" : "inclusive");

    const computedGstAmountPaise =
        subtotalPaise > 0 && gstRatePercent > 0
            ? gstMode === "exclusive"
                ? Math.round((subtotalPaise * gstRatePercent) / 100)
                : subtotalPaise - Math.round(subtotalPaise / (1 + gstRatePercent / 100))
            : 0;

    const gstAmountPaise =
        serverPricing?.gstAmountPaise ?? computedGstAmountPaise;
    const totalAmountPaise =
        serverPricing?.totalAmountPaise ??
        (gstMode === "exclusive"
            ? subtotalPaise + gstAmountPaise
            : subtotalPaise);

    const targetStoreObj =
        storeMode === "existing"
            ? existingStores.find((s) => s._id === selectedStoreId) || null
            : null;

    const targetStoreLabel =
        storeMode === "existing" && targetStoreObj
            ? effectiveUpgradeOnly
                ? `Upgrade plan only (keep store design): ${targetStoreObj.storeName}`
                : `Replace design on existing store: ${targetStoreObj.storeName}`
            : `Create new store: ${storeName.trim() || template?.name || "New Store"}`;

    const resetTransientCheckoutState = () => {
        setServerPricing(null);
        setStatusError("");
        if (status !== "completed") {
            setStatus("idle");
        }
    };

    const handlePlanSelect = (planId) => {
        if (submittingRef.current) return;
        setSelectedPlanId(planId);
        resetTransientCheckoutState();
    };

    const handleCycleChange = (cycle) => {
        if (submittingRef.current) return;
        setBillingCycle(cycle);
        resetTransientCheckoutState();
    };

    const verifyAndCompletePayment = async (rzpResponse) => {
        setPendingVerification(rzpResponse);
        setStatus("verifying");
        setStatusError("");

        try {
            const verifyRes = await verifyTemplatePurchase({
                razorpay_order_id: rzpResponse.razorpay_order_id,
                razorpay_payment_id: rzpResponse.razorpay_payment_id,
                razorpay_signature: rzpResponse.razorpay_signature,
            });

            setPendingVerification(null);
            const verifiedData = verifyRes?.data || null;
            setActivationResult(verifiedData);
            setStatus("completed");

            if (verifiedData?.purchase?._id) {
                navigate(`/dashboard/purchases/success/${verifiedData.purchase._id}`, {
                    replace: true,
                });
            }
        } catch (err) {
            console.error("Payment verification error:", err);
            setStatus("verification_failed");
            setStatusError(
                err.message ||
                    "Your payment was submitted, but server verification failed. Please retry verification."
            );
        } finally {
            submittingRef.current = false;
        }
    };

    const handleRetryVerification = async () => {
        if (!pendingVerification || submittingRef.current) return;
        submittingRef.current = true;
        await verifyAndCompletePayment(pendingVerification);
    };

    const handleCheckout = async () => {
        if (!template || submittingRef.current) return;

        if (hasUsedFreeTemplate && totalAmountPaise === 0) {
            setStatus("failed");
            setStatusError(
                "You have already used your 1 free template on the Starter plan. Choose Pro Storefront or Business Growth to continue."
            );
            return;
        }

        if (storeMode === "existing" && !selectedStoreId) {
            setStatus("failed");
            setStatusError("Please choose an existing store to update.");
            return;
        }

        submittingRef.current = true;
        setStatus("creating_order");
        setStatusError("");

        const requestPayload = {
            templateId: template.slug || template._id,
            plan: selectedPlan.id,
            billingCycle,
            ...(storeMode === "existing" && selectedStoreId
                ? {
                      storeId: selectedStoreId,
                      upgradeOnly: preserveStoreConfig,
                      replaceConfig: !preserveStoreConfig,
                  }
                : { storeName: storeName.trim() || template.name }),
        };

        try {
            const checkoutRes = await initiateTemplateCheckout(requestPayload);
            const orderData = checkoutRes?.data;

            if (orderData?.pricing) {
                setServerPricing(orderData.pricing);
            }

            if (!orderData?.requiresPayment) {
                const freeRes = await activateFreeTemplate(requestPayload);
                const freeData = freeRes?.data || null;
                setActivationResult(freeData);
                setStatus("completed");
                submittingRef.current = false;

                if (freeData?.purchase?._id) {
                    navigate(`/dashboard/purchases/success/${freeData.purchase._id}`, {
                        replace: true,
                    });
                }
                return;
            }

            const razorpayKeyId =
                orderData.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID;

            if (!razorpayKeyId || !orderData.orderId) {
                throw new Error(
                    "Razorpay checkout is not configured on the server."
                );
            }

            const sdkLoaded = await loadRazorpayScript();
            if (!sdkLoaded || typeof window.Razorpay !== "function") {
                throw new Error(
                    "Could not load Razorpay Checkout. Please check your connection and try again."
                );
            }

            setStatus("awaiting_payment");

            const rzp = new window.Razorpay({
                key: razorpayKeyId,
                amount: orderData.amount,
                currency: orderData.currency || "INR",
                name: "TANDAVV",
                description: `${template.name} · ${selectedPlan.name} (${billingCycle})`,
                order_id: orderData.orderId,
                prefill: {
                    name: user?.name || "",
                    email: user?.email || "",
                },
                theme: {
                    color: "#FF7200",
                },
                handler: async (rzpResponse) => {
                    await verifyAndCompletePayment(rzpResponse);
                },
                modal: {
                    ondismiss: () => {
                        submittingRef.current = false;
                        setStatus((prev) =>
                            prev === "awaiting_payment" ? "cancelled" : prev
                        );
                    },
                },
            });

            rzp.on("payment.failed", (failure) => {
                submittingRef.current = false;
                setStatus("failed");
                setStatusError(
                    failure?.error?.description ||
                        "Payment failed in Razorpay. No charge was captured."
                );
            });

            rzp.open();
        } catch (err) {
            console.error("Checkout initiation error:", err);
            submittingRef.current = false;
            setStatus("failed");
            setStatusError(err.message || "Unable to complete checkout.");
        }
    };

    const isBusy =
        status === "creating_order" ||
        status === "awaiting_payment" ||
        status === "verifying";

    if (loading) {
        return (
            <div className="space-y-6">
                <div className="h-5 w-48 animate-pulse rounded bg-gray-200" />
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                    <div className="space-y-4 lg:col-span-7">
                        <div className="h-52 animate-pulse rounded-2xl bg-gray-200" />
                        <div className="h-56 animate-pulse rounded-2xl bg-gray-100" />
                    </div>
                    <div className="h-80 animate-pulse rounded-2xl bg-gray-200 lg:col-span-5" />
                </div>
            </div>
        );
    }

    if (loadError || !template) {
        return (
            <div className="space-y-4">
                <Link
                    to="/dashboard/templates"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-[#FF7200]"
                >
                    <ArrowLeft size={16} />
                    Back to Marketplace
                </Link>

                <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
                    <div className="flex items-start gap-3">
                        <AlertCircle className="mt-0.5 shrink-0 text-red-600" size={20} />
                        <div>
                            <h1 className="text-base font-bold text-red-900">
                                Unable to open checkout
                            </h1>
                            <p className="mt-1 text-sm text-red-700">
                                {loadError || "Template not found."}
                            </p>
                            <button
                                type="button"
                                onClick={handleRetryLoad}
                                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
                            >
                                <RefreshCw size={14} />
                                Try again
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Completed inline state (until Step 5 PurchaseSuccess route is connected)
    if (status === "completed" && activationResult?.store) {
        const activatedStore = activationResult.store;
        const activatedPayment = activationResult.payment;
        const activatedSub = activationResult.subscription;

        return (
            <div className="mx-auto max-w-2xl space-y-6 rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm sm:p-8">
                <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
                        <CheckCircle2 size={26} />
                    </div>
                    <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                            Store Activated
                        </p>
                        <h1 className="text-2xl font-bold text-gray-900">
                            {template.name} is ready!
                        </h1>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-3 rounded-xl border border-gray-100 bg-gray-50 p-4 text-sm sm:grid-cols-2">
                    <div>
                        <p className="text-xs text-gray-500">Store Name</p>
                        <p className="font-semibold text-gray-900">
                            {activatedStore.storeName}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-gray-500">Active Plan</p>
                        <p className="font-semibold capitalize text-gray-900">
                            {(activatedSub?.plan || activatedStore.plan || "starter").replace(
                                "_",
                                " "
                            )}
                        </p>
                    </div>
                    {activatedPayment?.orderId && (
                        <div>
                            <p className="text-xs text-gray-500">Razorpay Order ID</p>
                            <p className="font-mono text-xs font-semibold text-gray-800">
                                {activatedPayment.orderId}
                            </p>
                        </div>
                    )}
                    {activatedPayment?.gatewayPaymentId && (
                        <div>
                            <p className="text-xs text-gray-500">Payment ID</p>
                            <p className="font-mono text-xs font-semibold text-gray-800">
                                {activatedPayment.gatewayPaymentId}
                            </p>
                        </div>
                    )}
                </div>

                <div className="flex flex-wrap gap-3">
                    <button
                        type="button"
                        onClick={() => navigate(`/editor/${activatedStore._id}`)}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#FF7200] px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-600"
                    >
                        Open in Template Editor
                        <ArrowRight size={16} />
                    </button>

                    <Link
                        to="/dashboard/templates"
                        className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                    >
                        Back to Marketplace
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Breadcrumb */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Link
                    to={`/dashboard/templates/${template.slug || templateId}`}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 transition hover:text-[#FF7200]"
                >
                    <ArrowLeft size={16} />
                    Back to Template Details
                </Link>

                <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-[#FF7200]">
                    <Sparkles size={13} />
                    Template Checkout
                </span>
            </div>

            <div>
                <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                    Complete your template setup
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                    Choose your store plan and destination to activate{" "}
                    <strong className="text-gray-800">{template.name}</strong>.
                </p>
            </div>

            {/* Status Alerts */}
            {status === "cancelled" && (
                <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                    <XCircle size={18} className="mt-0.5 shrink-0 text-amber-600" />
                    <div>
                        <p className="font-bold">Payment cancelled</p>
                        <p className="mt-0.5 text-xs text-amber-800">
                            You closed the Razorpay checkout window before completing payment. No store was created or modified.
                        </p>
                    </div>
                </div>
            )}

            {(status === "failed" || status === "verification_failed") && statusError && (
                <div className="flex flex-col justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900 sm:flex-row sm:items-center">
                    <div className="flex items-start gap-3">
                        <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-600" />
                        <div>
                            <p className="font-bold">
                                {status === "verification_failed"
                                    ? "Verification pending"
                                    : "Checkout failed"}
                            </p>
                            <p className="mt-0.5 text-xs text-red-700">{statusError}</p>
                        </div>
                    </div>

                    {status === "verification_failed" && pendingVerification && (
                        <button
                            type="button"
                            onClick={handleRetryVerification}
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
                        >
                            <RefreshCw size={13} />
                            Retry Verification
                        </button>
                    )}
                </div>
            )}

            {/* Main 2-Column Checkout Grid */}
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                {/* Left Column: Plan & Store Configuration */}
                <div className="space-y-6 lg:col-span-7">
                    {/* Billing Cycle + Plan Selector */}
                    <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="text-lg font-bold text-gray-900">
                                    1. Select Subscription Plan
                                </h2>
                                <p className="text-xs text-gray-500">
                                    Your template license works with any store plan.
                                </p>
                            </div>

                            {/* Monthly / Yearly Toggle */}
                            <div className="inline-flex rounded-xl border border-gray-200 bg-gray-50 p-1">
                                {["monthly", "yearly"].map((cycle) => (
                                    <button
                                        key={cycle}
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => handleCycleChange(cycle)}
                                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                                            billingCycle === cycle
                                                ? "bg-white text-[#FF7200] shadow-sm"
                                                : "text-gray-600 hover:text-gray-900"
                                        }`}
                                    >
                                        {cycle}
                                        {cycle === "yearly" && (
                                            <span className="ml-1 text-[10px] text-emerald-600">
                                                Save 20%
                                            </span>
                                        )}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="mt-4 space-y-3">
                            {plans.map((plan) => {
                                const active = selectedPlan.id === plan.id;
                                const pricePaise =
                                    billingCycle === "yearly"
                                        ? plan.yearlyPricePaise
                                        : plan.monthlyPricePaise;
                                const priceText = formatPaiseToINR(pricePaise, {
                                    isFree: pricePaise === 0,
                                });
                                const isStarterFreeBlocked =
                                    plan.id === "starter" &&
                                    catalogTemplateAmountPaise === 0 &&
                                    plan.maxFreeTemplates !== null &&
                                    plan.maxFreeTemplates !== undefined &&
                                    (plan.maxFreeTemplates === 0 || hasUsedFreeTemplate);
                                const isPaidTplBlocked =
                                    !effectiveUpgradeOnly &&
                                    catalogTemplateAmountPaise > 0 &&
                                    plan.allowPaidTemplates === false;
                                const isPlanDisabled =
                                    isStarterFreeBlocked || isPaidTplBlocked;

                                return (
                                    <button
                                        key={plan.id}
                                        type="button"
                                        disabled={isBusy || isPlanDisabled}
                                        onClick={() => handlePlanSelect(plan.id)}
                                        className={`flex w-full items-start justify-between gap-4 rounded-xl border p-4 text-left transition ${
                                            isPlanDisabled
                                                ? "cursor-not-allowed border-gray-200 bg-gray-100/70 opacity-60"
                                                : active
                                                    ? "border-[#FF7200] bg-orange-50/50 ring-1 ring-[#FF7200]"
                                                    : "border-gray-200 bg-white hover:border-orange-200"
                                        }`}
                                    >
                                        <div className="space-y-1.5">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="text-sm font-bold text-gray-900">
                                                    {plan.name}
                                                </span>
                                                {plan.id === "pro" && (
                                                    <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-[#FF7200]">
                                                        POPULAR
                                                    </span>
                                                )}
                                                {isStarterFreeBlocked && (
                                                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                                        Free Template Limit Reached
                                                    </span>
                                                )}
                                                {isPaidTplBlocked && (
                                                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                                        Paid Templates Not Included
                                                    </span>
                                                )}
                                            </div>
                                            {isStarterFreeBlocked && (
                                                <p className="text-xs text-amber-700">
                                                    Free template allowance on {plan.name} is used. Select another plan to continue.
                                                </p>
                                            )}
                                            {isPaidTplBlocked && (
                                                <p className="text-xs text-amber-700">
                                                    Choose a plan with Paid Template License enabled for this template.
                                                </p>
                                            )}
                                            <div className="flex flex-wrap gap-x-3 gap-y-1">
                                                {(plan.features || []).slice(0, 3).map((feat) => (
                                                    <span
                                                        key={feat}
                                                        className="inline-flex items-center gap-1 text-xs text-gray-600"
                                                    >
                                                        <Check
                                                            size={12}
                                                            className="text-emerald-600"
                                                        />
                                                        {feat}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="shrink-0 text-right">
                                            <p className="text-base font-bold text-gray-900">
                                                {priceText}
                                            </p>
                                            <p className="text-[11px] text-gray-500">
                                                {(() => {
                                                    const durationDays =
                                                        billingCycle === "yearly"
                                                            ? plan.yearlyDurationDays
                                                            : plan.monthlyDurationDays;
                                                    if (pricePaise === 0) {
                                                        return durationDays !== undefined &&
                                                            durationDays !== null &&
                                                            Number(durationDays) > 0
                                                            ? `${Number(durationDays)} days`
                                                            : "Forever";
                                                    }
                                                    const cycleText =
                                                        billingCycle === "yearly"
                                                            ? "/ year"
                                                            : "/ month";
                                                    if (
                                                        durationDays === undefined ||
                                                        durationDays === null
                                                    ) {
                                                        return cycleText;
                                                    }
                                                    return Number(durationDays) <= 0
                                                        ? `${cycleText} • Lifetime`
                                                        : `${cycleText} • ${Number(durationDays)} days`;
                                                })()}
                                            </p>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </section>

                    {/* Store Destination */}
                    <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
                        <div className="flex items-center gap-2">
                            <Store size={18} className="text-[#FF7200]" />
                            <h2 className="text-lg font-bold text-gray-900">
                                2. Store Destination
                            </h2>
                        </div>

                        {existingStores.length > 0 && (
                            <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-gray-200 bg-gray-50 p-1">
                                <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => {
                                        setStoreMode("new");
                                        resetTransientCheckoutState();
                                    }}
                                    className={`rounded-lg py-2 text-xs font-semibold transition ${
                                        storeMode === "new"
                                            ? "bg-white text-gray-900 shadow-sm"
                                            : "text-gray-600"
                                    }`}
                                >
                                    Create New Store
                                </button>
                                <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => {
                                        setStoreMode("existing");
                                        const st = existingStores.find((s) => s._id === selectedStoreId);
                                        if (st && st.templateId === template?.slug) {
                                            setPreserveStoreConfig(true);
                                        }
                                        resetTransientCheckoutState();
                                    }}
                                    className={`rounded-lg py-2 text-xs font-semibold transition ${
                                        storeMode === "existing"
                                            ? "bg-white text-gray-900 shadow-sm"
                                            : "text-gray-600"
                                    }`}
                                >
                                    Existing Store / Upgrade Plan
                                </button>
                            </div>
                        )}

                        {storeMode === "new" ? (
                            <div className="mt-4">
                                <label
                                    htmlFor="checkout-store-name"
                                    className="block text-xs font-semibold text-gray-700"
                                >
                                    New Store Name
                                </label>
                                <input
                                    id="checkout-store-name"
                                    type="text"
                                    maxLength={80}
                                    disabled={isBusy}
                                    value={storeName}
                                    onChange={(e) => setStoreName(e.target.value)}
                                    placeholder={template.name}
                                    className="mt-1.5 w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#FF7200] focus:bg-white focus:outline-none"
                                />
                                <p className="mt-1.5 text-xs text-gray-500">
                                    A fresh store initialized with a copy of {template.name} will be created after activation.
                                </p>
                            </div>
                        ) : (
                            <div className="mt-4 space-y-2">
                                <label
                                    htmlFor="checkout-existing-store"
                                    className="block text-xs font-semibold text-gray-700"
                                >
                                    Select Store
                                </label>
                                <select
                                    id="checkout-existing-store"
                                    disabled={isBusy}
                                    value={selectedStoreId}
                                    onChange={(e) => {
                                        const nextId = e.target.value;
                                        setSelectedStoreId(nextId);
                                        const picked = existingStores.find((s) => s._id === nextId);
                                        if (picked?.templateId === template?.slug || isUpgradeMode) {
                                            setPreserveStoreConfig(true);
                                        }
                                        resetTransientCheckoutState();
                                    }}
                                    className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-[#FF7200] focus:outline-none"
                                >
                                    {existingStores.map((s) => (
                                        <option key={s._id} value={s._id}>
                                            {s.storeName} ({s.plan || "starter"})
                                        </option>
                                    ))}
                                </select>

                                <div className="mt-3 space-y-2 rounded-xl border border-gray-200 bg-gray-50 p-3">
                                    <label className="flex cursor-pointer items-start gap-2.5 text-xs">
                                        <input
                                            type="radio"
                                            name="existing-store-action"
                                            disabled={isBusy}
                                            checked={preserveStoreConfig}
                                            onChange={() => {
                                                setPreserveStoreConfig(true);
                                                resetTransientCheckoutState();
                                            }}
                                            className="mt-0.5 accent-[#FF7200]"
                                        />
                                        <span>
                                            <strong className="block text-gray-900">
                                                Upgrade Plan Only (Keep my existing store config)
                                            </strong>
                                            <span className="text-gray-600">
                                                Upgrades the subscription plan (e.g. Starter → Pro or Business Growth) while keeping all your existing products, pages, hero, SEO, and design intact.
                                            </span>
                                        </span>
                                    </label>

                                    <label className="flex cursor-pointer items-start gap-2.5 text-xs">
                                        <input
                                            type="radio"
                                            name="existing-store-action"
                                            disabled={isBusy}
                                            checked={!preserveStoreConfig}
                                            onChange={() => {
                                                setPreserveStoreConfig(false);
                                                resetTransientCheckoutState();
                                            }}
                                            className="mt-0.5 accent-[#FF7200]"
                                        />
                                        <span>
                                            <strong className="block text-gray-900">
                                                Replace Store Design With {template.name}
                                            </strong>
                                            <span className="text-amber-700">
                                                Overwrites this store’s sections, theme, and pages with {template.name}’s default template configuration.
                                            </span>
                                        </span>
                                    </label>
                                </div>
                            </div>
                        )}
                    </section>
                </div>

                {/* Right Column: Order Summary + CTA */}
                <div className="space-y-4 lg:col-span-5">
                    <PurchaseSummary
                        template={template}
                        selectedPlan={selectedPlan}
                        billingCycle={billingCycle}
                        templateAmountPaise={templateAmountPaise}
                        planAmountPaise={planAmountPaise}
                        gstRatePercent={gstRatePercent}
                        gstMode={gstMode}
                        gstAmountPaise={gstAmountPaise}
                        totalAmountPaise={totalAmountPaise}
                        targetStoreLabel={targetStoreLabel}
                        serverVerified={Boolean(serverPricing)}
                    />

                    <button
                        type="button"
                        disabled={isBusy}
                        onClick={handleCheckout}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FF7200] px-6 py-4 text-sm font-bold text-white shadow-lg shadow-orange-600/20 transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {isBusy ? (
                            <>
                                <Loader2 size={18} className="animate-spin" />
                                <span>
                                    {status === "creating_order"
                                        ? "Preparing secure checkout..."
                                        : status === "verifying"
                                        ? "Verifying payment..."
                                        : "Complete payment in Razorpay..."}
                                </span>
                            </>
                        ) : totalAmountPaise === 0 ? (
                            <>
                                <span>Activate Free Template</span>
                                <ArrowRight size={17} />
                            </>
                        ) : (
                            <>
                                <CreditCard size={17} />
                                <span>
                                    Pay {formatPaiseToINR(totalAmountPaise)} with Razorpay
                                </span>
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}
