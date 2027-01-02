// src/features/templates/shared/sections/Custom/DynamicWidgets.jsx
//
// Interactive, API-bound storefront widgets shared across Admin Template Studio
// and published storefront runtimes. Uses verified Tandavv endpoints and
// tenant-isolated cart state without any external/unsafe code execution.

import { useEffect, useMemo, useState } from "react";
import { HiMinus, HiPlus, HiShoppingBag, HiStar, HiTrash } from "react-icons/hi";
import SmartLink from "../../components/SmartLink";
import { apiFetch } from "../../../../../utils/api";
import { getApiSourceById } from "../../../../admin-template-studio/api-library/apiRegistryService";
import {
    mapResponseToBindings,
    resolveCollectionFromResponse,
} from "../../../../admin-template-studio/api-library/responseMapper";
import {
    executeApiSource,
    executeStudioAction,
    useStorefrontCart,
} from "../../../runtime/services/storefrontRuntimeService";

export function DynamicStateView({
    status = "empty",
    states = {},
    title = "",
    cardCls = "border-gray-200 bg-white",
    textHeading = "text-gray-900",
    textBody = "text-gray-600",
    onRetry = null,
    onLogin = null,
}) {
    if (status === "loading") {
        return (
            <div data-studio-state="loading" className={`rounded-2xl border p-6 ${cardCls}`}>
                <div className="space-y-3 animate-pulse">
                    <div className="h-5 w-40 rounded bg-gray-200/80" />
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="h-28 rounded-xl bg-gray-200/70" />
                        <div className="h-28 rounded-xl bg-gray-200/70" />
                        <div className="h-28 rounded-xl bg-gray-200/70" />
                    </div>
                    <p className={`text-xs font-medium ${textBody}`}>
                        {states.loadingText || "Loading content..."}
                    </p>
                </div>
            </div>
        );
    }

    if (status === "error") {
        return (
            <div data-studio-state="error" className="rounded-2xl border border-red-200 bg-red-50/70 p-6 text-center">
                <p className="text-sm font-bold text-red-800">{title || "Unable to load content"}</p>
                <p className="mt-1 text-xs text-red-700">
                    {states.errorText || "Something went wrong while fetching data."}
                </p>
                {onRetry && (
                    <button
                        type="button"
                        onClick={onRetry}
                        className="mt-3 rounded-lg bg-red-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
                    >
                        Retry
                    </button>
                )}
            </div>
        );
    }

    if (status === "unauthorized") {
        return (
            <div data-studio-state="unauthorized" className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 text-center">
                <p className="text-sm font-bold text-amber-900">Sign in required</p>
                <p className="mt-1 text-xs text-amber-800">
                    {states.unauthorizedText || "Please sign in with your customer account to view this content."}
                </p>
                {onLogin && (
                    <button
                        type="button"
                        onClick={onLogin}
                        className="mt-3 rounded-lg bg-amber-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
                    >
                        Sign In
                    </button>
                )}
            </div>
        );
    }

    if (status === "disabled") {
        return (
            <div data-studio-state="disabled" className={`rounded-2xl border border-dashed p-6 text-center opacity-60 ${cardCls}`}>
                <p className={`text-sm font-semibold ${textHeading}`}>{title || "Component Disabled"}</p>
                <p className={`mt-1 text-xs ${textBody}`}>This module is currently unavailable.</p>
            </div>
        );
    }

    return (
        <div data-studio-state="empty" className={`rounded-2xl border border-dashed p-6 text-center ${cardCls}`}>
            <p className={`text-sm font-semibold ${textHeading}`}>{title || "Nothing to show yet"}</p>
            <p className={`mt-1 text-xs ${textBody}`}>
                {states.emptyText || "No matching records found."}
            </p>
        </div>
    );
}

function getInitialCatalogItems(dataSource, storeConfig) {
    const liveItems = Array.isArray(storeConfig?.products?.items)
        ? storeConfig.products.items
        : null;
    if (liveItems && liveItems.length > 0) return liveItems;

    const spec = dataSource?.sourceId
        ? getApiSourceById(dataSource.sourceId)
        : getApiSourceById("store-products");
    const sample = spec?.samplePayload || {};
    const path = dataSource?.dataPath || spec?.defaultDataPath || "items";
    return resolveCollectionFromResponse(sample, { dataPath: path }).items;
}

function ProductGridWidget({
    data,
    dataSource,
    action,
    inlineStyle,
    textHeading,
    textBody,
    textMuted,
    cardCls,
    editor,
    storeConfig,
    storeSlug,
    storeId,
    onOpenAuth,
    onLogout,
    onNavigate,
}) {
    const [remoteItems, setRemoteItems] = useState(null);
    const [loading, setLoading] = useState(false);
    const [fetchError, setFetchError] = useState("");
    const [activeCategory, setActiveCategory] = useState(
        dataSource?.params?.category || "All"
    );
    const [searchText, setSearchText] = useState(dataSource?.params?.search || "");
    const [sortOrder, setSortOrder] = useState(
        dataSource?.params?.sort || data?.sorting?.defaultSort || "newest"
    );
    const [page, setPage] = useState(1);
    const [addedId, setAddedId] = useState("");

    const storeKey = storeSlug || storeId || "preview";
    const cart = useStorefrontCart(storeKey);

    useEffect(() => {
        if (editor || !dataSource?.sourceId) return undefined;
        let cancelled = false;
        Promise.resolve().then(() => {
            if (cancelled) return;
            setLoading(true);
            setFetchError("");
        });
        executeApiSource(dataSource.sourceId, {
            slug: storeSlug,
            storeId,
            params: dataSource.params || {},
            mode: storeSlug ? "live" : "mock",
            fallbackStore: storeConfig,
        })
            .then((payload) => {
                if (cancelled) return;
                const path =
                    dataSource.dataPath ||
                    getApiSourceById(dataSource.sourceId)?.defaultDataPath ||
                    "items";
                const col = resolveCollectionFromResponse(payload, { dataPath: path });
                setRemoteItems(col.items);
            })
            .catch((err) => {
                if (!cancelled) setFetchError(err?.message || "Failed to fetch products");
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [editor, dataSource?.sourceId, dataSource?.dataPath, dataSource?.params, storeSlug, storeId, storeConfig]);

    const rawItems = useMemo(
        () => (remoteItems !== null ? remoteItems : getInitialCatalogItems(dataSource, storeConfig)),
        [remoteItems, dataSource, storeConfig]
    );

    const categories = useMemo(() => {
        const set = new Set();
        for (const item of rawItems) {
            if (item?.category) set.add(item.category);
        }
        return ["All", ...Array.from(set)];
    }, [rawItems]);

    const cols = Number(data?.columns) || 3;
    const gridCls =
        cols === 4
            ? "grid-cols-1 @md:grid-cols-2 @2xl:grid-cols-4"
            : cols === 2
              ? "grid-cols-1 @md:grid-cols-2"
              : "grid-cols-1 @md:grid-cols-3";
    const limit = data?.pagination?.enabled
        ? Math.max(1, Number(data?.pagination?.pageSize) || 3)
        : Number(dataSource?.params?.limit) || 12;

    const filtered = useMemo(
        () =>
            resolveCollectionFromResponse(
                { items: rawItems },
                {
                    dataPath: "items",
                    category: activeCategory === "All" ? "" : activeCategory,
                    search: searchText,
                    sort: sortOrder === "newest" ? "default" : sortOrder,
                    page,
                    limit,
                }
            ),
        [rawItems, activeCategory, searchText, sortOrder, page, limit]
    );

    if (editor && dataSource?.previewState && dataSource.previewState !== "auto") {
        return (
            <DynamicStateView
                status={dataSource.previewState}
                states={dataSource.states}
                title={data?.title}
                cardCls={cardCls}
                textHeading={textHeading}
                textBody={textBody}
            />
        );
    }
    if (loading && rawItems.length === 0) {
        return <DynamicStateView status="loading" states={dataSource?.states} cardCls={cardCls} textBody={textBody} />;
    }
    if (fetchError && rawItems.length === 0) {
        return <DynamicStateView status="error" states={{ errorText: fetchError, ...(dataSource?.states || {}) }} cardCls={cardCls} />;
    }

    const showCategory = data?.cardMapping?.showCategory !== false;
    const showPrice = data?.cardMapping?.showPrice !== false;
    const showBadge = data?.cardMapping?.showBadge !== false;
    const cardCtaText = data?.cardMapping?.ctaText || "Add to Cart";
    const bindings = dataSource?.bindings || {};

    const handleCardCta = async (e, item) => {
        if (editor) return;
        e.preventDefault();
        e.stopPropagation();
        if (action && action.type && action.type !== "none") {
            const res = await executeStudioAction(action, {
                item,
                storeSlug,
                onNavigate,
                onOpenAuth,
                onLogout,
            });
            if (res.ok) {
                setAddedId(String(item._id || item.id));
                setTimeout(() => setAddedId(""), 1400);
            }
            return;
        }
        cart.addItem(item, 1);
        setAddedId(String(item._id || item.id));
        setTimeout(() => setAddedId(""), 1400);
    };

    const handleCardOpen = (item) => {
        if (editor) return;
        const pid = item?._id || item?.id;
        if (!pid) return;
        executeStudioAction(
            { type: "navigate_product", target: String(pid) },
            { item, storeSlug, onNavigate }
        );
    };

    return (
        <div style={inlineStyle} className={`rounded-2xl border p-6 ${cardCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h3 data-el="heading" className={`text-lg font-bold ${textHeading}`}>
                        {data?.title || "Featured Products"}
                    </h3>
                    {data?.subtitle && (
                        <p data-el="description" className={`mt-1 text-sm ${textBody}`}>
                            {data.subtitle}
                        </p>
                    )}
                </div>
                {data?.sorting?.enabled && (
                    <select
                        value={sortOrder}
                        onChange={(e) => {
                            setSortOrder(e.target.value);
                            setPage(1);
                        }}
                        className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700"
                    >
                        <option value="newest">Sort: Featured</option>
                        <option value="price_asc">Price: Low to High</option>
                        <option value="price_desc">Price: High to Low</option>
                        <option value="name_asc">Name: A to Z</option>
                    </select>
                )}
            </div>

            {data?.filtering?.enabled && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                        {categories.map((cat) => (
                            <button
                                key={cat}
                                type="button"
                                onClick={() => {
                                    setActiveCategory(cat);
                                    setPage(1);
                                }}
                                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                                    activeCategory === cat
                                        ? "bg-brand-600 text-white"
                                        : "border border-gray-200 bg-gray-50 text-gray-700 hover:border-brand-300"
                                }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                    <input
                        type="search"
                        value={searchText}
                        onChange={(e) => {
                            setSearchText(e.target.value);
                            setPage(1);
                        }}
                        placeholder="Filter items..."
                        className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs text-gray-800 outline-none focus:border-brand-500"
                    />
                </div>
            )}

            {filtered.items.length === 0 ? (
                <div className="mt-5">
                    <DynamicStateView
                        status="empty"
                        states={{ emptyText: "No products match your filter criteria.", ...(dataSource?.states || {}) }}
                        cardCls={cardCls}
                        textHeading={textHeading}
                        textBody={textBody}
                    />
                </div>
            ) : (
                <div className={`mt-5 grid gap-4 ${gridCls}`}>
                    {filtered.items.map((rawItem, idx) => {
                        const mapped = Object.keys(bindings).length
                            ? mapResponseToBindings(rawItem, bindings)
                            : {};
                        const title = mapped.title || mapped.name || rawItem.name || "Product";
                        const price = mapped.price || rawItem.price || "₹1,499";
                        const img = mapped.image || rawItem.image || rawItem.images?.[0]?.url || "";
                        const cat = mapped.category || rawItem.category || "";
                        const itemId = String(rawItem._id || rawItem.id || idx);
                        const isAdded = addedId === itemId;

                        return (
                            <div
                                key={itemId}
                                onClick={() => handleCardOpen(rawItem)}
                                className={`flex flex-col justify-between rounded-xl border border-gray-200/80 bg-white/90 p-3.5 transition ${
                                    !editor ? "cursor-pointer hover:border-brand-400 hover:shadow-md" : ""
                                }`}
                            >
                                <div>
                                    <div className="relative flex h-32 items-center justify-center overflow-hidden rounded-lg bg-gray-100 text-xs font-semibold text-gray-400">
                                        {img ? (
                                            <img
                                                src={img}
                                                alt={title}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <span>{cat || "Product"}</span>
                                        )}
                                        {showBadge && rawItem.badge && (
                                            <span className="absolute left-2 top-2 rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                                {rawItem.badge}
                                            </span>
                                        )}
                                    </div>
                                    {showCategory && cat && (
                                        <p className="mt-2.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                                            {cat}
                                        </p>
                                    )}
                                    <p className={`mt-1 text-sm font-bold ${textHeading}`}>{title}</p>
                                </div>
                                <div className="mt-3 flex items-center justify-between gap-2 border-t border-gray-100 pt-2.5">
                                    {showPrice && (
                                        <p className="text-xs font-bold text-brand-600">{price}</p>
                                    )}
                                    <button
                                        type="button"
                                        onClick={(e) => handleCardCta(e, rawItem)}
                                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                                            isAdded
                                                ? "bg-emerald-600 text-white"
                                                : "bg-gray-900 text-white hover:bg-brand-600"
                                        }`}
                                    >
                                        {isAdded ? "Added" : cardCtaText}
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {data?.pagination?.enabled && (
                <div className={`mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-xs ${textMuted}`}>
                    <span>
                        Showing {filtered.items.length} of {filtered.total} items
                    </span>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            disabled={filtered.page <= 1}
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            className="rounded border border-gray-200 px-2.5 py-1 font-semibold disabled:opacity-40"
                        >
                            Prev
                        </button>
                        <span>
                            Page {filtered.page} of {filtered.totalPages}
                        </span>
                        <button
                            type="button"
                            disabled={filtered.page >= filtered.totalPages}
                            onClick={() => setPage((p) => Math.min(filtered.totalPages, p + 1))}
                            className="rounded border border-gray-200 px-2.5 py-1 font-semibold disabled:opacity-40"
                        >
                            Next
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

function ProductDetailsWidget({
    data,
    dataSource,
    inlineStyle,
    textHeading,
    textBody,
    cardCls,
    editor,
    storeConfig,
    storeSlug,
    storeId,
    recordContext,
}) {
    const [qty, setQty] = useState(1);
    const [addedMsg, setAddedMsg] = useState("");
    const cart = useStorefrontCart(storeSlug || storeId || "preview");

    const catalog = getInitialCatalogItems(dataSource, storeConfig);
    const targetId = data?.productId || recordContext?._id || recordContext?.id;
    const matched =
        (targetId && catalog.find((p) => String(p._id || p.id) === String(targetId))) ||
        recordContext ||
        catalog[0] || {
            _id: "prod-1",
            name: data?.title || "Featured Product",
            price: data?.price || "₹1,499",
            category: data?.category || "Offering",
            description: data?.description || "",
            image: data?.image || "",
        };

    if (editor && dataSource?.previewState && dataSource.previewState !== "auto") {
        return <DynamicStateView status={dataSource.previewState} states={dataSource.states} cardCls={cardCls} />;
    }

    const img = matched.image || matched.images?.[0]?.url || data?.image || "";

    return (
        <div style={inlineStyle} className={`grid gap-6 rounded-2xl border p-6 @md:grid-cols-2 ${cardCls}`}>
            <div className="flex min-h-[240px] items-center justify-center overflow-hidden rounded-xl bg-gray-100">
                {img ? (
                    <img src={img} alt={matched.name || "Product"} className="h-full w-full object-cover" />
                ) : (
                    <span className="text-xs font-semibold text-gray-400">Product Image</span>
                )}
            </div>
            <div className="flex flex-col justify-between gap-4">
                <div>
                    {matched.category && (
                        <span className="inline-block rounded-full bg-brand-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-700">
                            {matched.category}
                        </span>
                    )}
                    <h3 data-el="heading" className={`mt-2 text-2xl font-bold ${textHeading}`}>
                        {matched.name || data?.title}
                    </h3>
                    <p className="mt-1 text-lg font-bold text-brand-600">
                        {matched.price || data?.price || "₹1,499"}
                    </p>
                    <p data-el="description" className={`mt-3 text-sm leading-relaxed ${textBody}`}>
                        {matched.description || data?.description}
                    </p>
                </div>

                <div className="space-y-3 border-t border-gray-100 pt-4">
                    <div className="flex items-center gap-3">
                        <span className={`text-xs font-semibold ${textBody}`}>Quantity</span>
                        <div className="inline-flex items-center rounded-lg border border-gray-200 bg-white">
                            <button
                                type="button"
                                onClick={() => setQty((q) => Math.max(1, q - 1))}
                                className="px-2.5 py-1.5 text-gray-700 hover:bg-gray-50"
                            >
                                <HiMinus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-[30px] text-center text-xs font-bold text-gray-900">
                                {qty}
                            </span>
                            <button
                                type="button"
                                onClick={() => setQty((q) => Math.min(99, q + 1))}
                                className="px-2.5 py-1.5 text-gray-700 hover:bg-gray-50"
                            >
                                <HiPlus className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            if (editor) return;
                            cart.addItem(matched, qty);
                            setAddedMsg(`Added ${qty} to bag!`);
                            setTimeout(() => setAddedMsg(""), 1800);
                        }}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-xs font-bold text-white transition hover:bg-brand-700"
                    >
                        <HiShoppingBag className="h-4 w-4" />
                        {addedMsg || data?.buttonText || "Add to Bag"}
                    </button>
                </div>
            </div>
        </div>
    );
}

function ShoppingCartWidget({
    data,
    dataSource,
    inlineStyle,
    textHeading,
    textBody,
    cardCls,
    editor,
    storeSlug,
    storeId,
    isLoggedIn,
    onOpenAuth,
}) {
    const storeKey = storeSlug || storeId || "preview";
    const cart = useStorefrontCart(storeKey);
    const [promoCode, setPromoCode] = useState("");
    const [promoApplied, setPromoApplied] = useState(false);
    const [checkoutNotice, setCheckoutNotice] = useState("");

    if (editor && dataSource?.previewState && dataSource.previewState !== "auto") {
        return <DynamicStateView status={dataSource.previewState} states={dataSource.states} cardCls={cardCls} />;
    }

    const displayItems =
        cart.items.length > 0
            ? cart.items
            : editor
              ? [
                    { _id: "demo-1", name: "Sample Catalog Item", price: "₹1,499", quantity: 1 },
                ]
              : [];

    const subtotalValue = displayItems.reduce((sum, it) => {
        const unit = Number(String(it.price || "0").replace(/[^0-9.]/g, "")) || 0;
        return sum + unit * Number(it.quantity || 1);
    }, 0);
    const discount = promoApplied ? Math.round(subtotalValue * 0.1) : 0;

    return (
        <div style={inlineStyle} className={`rounded-2xl border p-6 ${cardCls}`}>
            <div className="flex items-center justify-between gap-2">
                <div>
                    <h3 data-el="heading" className={`text-lg font-bold ${textHeading}`}>
                        {data?.title || "Your Shopping Bag"}
                    </h3>
                    {data?.subtitle && (
                        <p data-el="description" className={`mt-0.5 text-xs ${textBody}`}>
                            {data.subtitle}
                        </p>
                    )}
                </div>
                <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700">
                    {displayItems.reduce((acc, i) => acc + Number(i.quantity || 1), 0)} items
                </span>
            </div>

            {displayItems.length === 0 ? (
                <div className="mt-4">
                    <DynamicStateView
                        status="empty"
                        title="Your bag is empty"
                        states={{ emptyText: dataSource?.states?.emptyText || "Add products from the catalog to get started." }}
                        cardCls={cardCls}
                        textHeading={textHeading}
                        textBody={textBody}
                    />
                </div>
            ) : (
                <>
                    <div className="mt-4 divide-y divide-gray-100 rounded-xl border border-gray-100 bg-gray-50/60 px-3">
                        {displayItems.map((it) => (
                            <div key={it._id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                                <div className="min-w-0 flex-1">
                                    <p className={`truncate font-semibold ${textHeading}`}>{it.name}</p>
                                    <p className="text-[11px] font-semibold text-brand-600">{it.price}</p>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => !editor && cart.updateQty(it._id, -1, false)}
                                        className="rounded border border-gray-200 bg-white p-1 hover:bg-gray-100"
                                    >
                                        <HiMinus className="h-3 w-3" />
                                    </button>
                                    <span className="w-5 text-center font-bold">{it.quantity}</span>
                                    <button
                                        type="button"
                                        onClick={() => !editor && cart.updateQty(it._id, 1, false)}
                                        className="rounded border border-gray-200 bg-white p-1 hover:bg-gray-100"
                                    >
                                        <HiPlus className="h-3 w-3" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => !editor && cart.removeItem(it._id)}
                                        className="ml-1 rounded p-1 text-red-500 hover:bg-red-50"
                                    >
                                        <HiTrash className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>

                    {data?.showCoupon !== false && (
                        <div className="mt-3 flex gap-2">
                            <input
                                type="text"
                                value={promoCode}
                                onChange={(e) => setPromoCode(e.target.value)}
                                placeholder="Promo code (e.g. SAVE10)"
                                className="flex-1 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs text-gray-800 outline-none"
                            />
                            <button
                                type="button"
                                onClick={() => setPromoApplied(promoCode.trim().toUpperCase() === "SAVE10")}
                                className="rounded-xl border border-gray-200 bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-200"
                            >
                                Apply
                            </button>
                        </div>
                    )}

                    {data?.showSubtotal !== false && (
                        <div className="mt-4 space-y-1 border-t border-gray-100 pt-3 text-sm">
                            {discount > 0 && (
                                <div className="flex justify-between text-xs text-emerald-700">
                                    <span>Promo Discount (10%)</span>
                                    <span>-₹{discount.toLocaleString("en-IN")}</span>
                                </div>
                            )}
                            <div className="flex items-center justify-between font-bold">
                                <span className={textBody}>Subtotal</span>
                                <span className="text-brand-600">
                                    ₹{Math.max(0, subtotalValue - discount).toLocaleString("en-IN")}
                                </span>
                            </div>
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={() => {
                            if (editor) return;
                            if (!isLoggedIn && onOpenAuth) {
                                onOpenAuth("login");
                                return;
                            }
                            setCheckoutNotice(
                                "Cart verified! Note: Storefront checkout/order submission backend API is pending configuration."
                            );
                        }}
                        className="mt-4 block w-full rounded-xl bg-brand-600 py-2.5 text-center text-xs font-bold text-white transition hover:bg-brand-700"
                    >
                        {data?.buttonText || "Checkout Now"}
                    </button>

                    {checkoutNotice && (
                        <p className="mt-2 rounded-lg bg-amber-50 p-2 text-[11px] font-medium text-amber-800">
                            {checkoutNotice}
                        </p>
                    )}
                </>
            )}
        </div>
    );
}

export function DynamicCommerceWidget({
    data = {},
    dataSource = null,
    action = null,
    inlineStyle = {},
    textHeading,
    textBody,
    textMuted,
    cardCls,
    editor = false,
    storeConfig = null,
    storeSlug = "",
    storeId = "",
    isLoggedIn = false,
    onOpenAuth = null,
    onLogout = null,
    onNavigate = null,
    recordContext = null,
}) {
    const widgetType = data?.widgetType || "product-grid";
    const [selectedSize, setSelectedSize] = useState("M");
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("All");

    const catalogItems = useMemo(
        () => getInitialCatalogItems(dataSource, storeConfig),
        [dataSource, storeConfig]
    );

    if (widgetType === "product-grid") {
        return (
            <ProductGridWidget
                data={data}
                dataSource={dataSource}
                action={action}
                inlineStyle={inlineStyle}
                textHeading={textHeading}
                textBody={textBody}
                textMuted={textMuted}
                cardCls={cardCls}
                editor={editor}
                storeConfig={storeConfig}
                storeSlug={storeSlug}
                storeId={storeId}
                onOpenAuth={onOpenAuth}
                onLogout={onLogout}
                onNavigate={onNavigate}
            />
        );
    }

    if (widgetType === "product-details") {
        return (
            <ProductDetailsWidget
                data={data}
                dataSource={dataSource}
                inlineStyle={inlineStyle}
                textHeading={textHeading}
                textBody={textBody}
                cardCls={cardCls}
                editor={editor}
                storeConfig={storeConfig}
                storeSlug={storeSlug}
                storeId={storeId}
                recordContext={recordContext}
            />
        );
    }

    if (widgetType === "shopping-cart") {
        return (
            <ShoppingCartWidget
                data={data}
                dataSource={dataSource}
                inlineStyle={inlineStyle}
                textHeading={textHeading}
                textBody={textBody}
                cardCls={cardCls}
                editor={editor}
                storeSlug={storeSlug}
                storeId={storeId}
                isLoggedIn={isLoggedIn}
                onOpenAuth={onOpenAuth}
            />
        );
    }

    if (widgetType === "product-search" || widgetType === "advanced-search-filters") {
        const searchMatches = searchQuery.trim()
            ? resolveCollectionFromResponse(
                  { items: catalogItems },
                  { dataPath: "items", search: searchQuery, limit: 4 }
              ).items
            : [];

        return (
            <div style={inlineStyle} className={`rounded-2xl border p-6 ${cardCls}`}>
                {data.title && (
                    <h3 data-el="heading" className={`text-lg font-bold ${textHeading}`}>
                        {data.title}
                    </h3>
                )}
                {data.subtitle && (
                    <p data-el="description" className={`mt-1 text-sm ${textBody}`}>
                        {data.subtitle}
                    </p>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                    <input
                        type="text"
                        readOnly={editor}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={data.placeholder || "Search products..."}
                        className="min-w-[200px] flex-1 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 outline-none focus:border-brand-500"
                    />
                    <SmartLink
                        href={data.buttonLink || "#products"}
                        data-el="button"
                        className="rounded-xl bg-brand-600 px-5 py-2.5 text-xs font-semibold text-white"
                    >
                        {data.buttonText || "Search"}
                    </SmartLink>
                </div>
                {!editor && searchQuery.trim() && (
                    <div className="mt-3 rounded-xl border border-gray-100 bg-gray-50 p-3">
                        {searchMatches.length === 0 ? (
                            <p className="text-xs text-gray-500">
                                No catalog items matched &ldquo;{searchQuery}&rdquo;.
                            </p>
                        ) : (
                            <ul className="space-y-2">
                                {searchMatches.map((m) => (
                                    <li
                                        key={m._id || m.id}
                                        className="flex items-center justify-between text-xs"
                                    >
                                        <span className="font-semibold text-gray-800">{m.name}</span>
                                        <span className="font-bold text-brand-600">{m.price}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}
            </div>
        );
    }

    if (widgetType === "category-navigation" || widgetType === "product-filters") {
        const dynamicCats = Array.from(
            new Set(catalogItems.map((i) => i?.category).filter(Boolean))
        );
        const pills =
            widgetType === "product-filters"
                ? ["Sort: Featured", "Price: Low-High", "In Stock", "New Arrivals"]
                : dynamicCats.length > 0
                  ? ["All", ...dynamicCats]
                  : ["All Products", "Bestsellers", "New Arrivals", "Accessories"];

        return (
            <div style={inlineStyle} className={`rounded-2xl border p-6 ${cardCls}`}>
                {data.title && (
                    <h3 data-el="heading" className={`text-lg font-bold ${textHeading}`}>
                        {data.title}
                    </h3>
                )}
                {data.subtitle && (
                    <p data-el="description" className={`mt-1 text-sm ${textBody}`}>
                        {data.subtitle}
                    </p>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                    {pills.map((pill) => {
                        const active = selectedCategory === pill || (selectedCategory === "All" && pill === pills[0]);
                        return (
                            <button
                                key={pill}
                                type="button"
                                onClick={() => !editor && setSelectedCategory(pill)}
                                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                                    active
                                        ? "bg-brand-600 text-white"
                                        : "border border-gray-200 bg-gray-50 text-gray-700 hover:border-brand-400"
                                }`}
                            >
                                {pill}
                            </button>
                        );
                    })}
                </div>
            </div>
        );
    }

    if (widgetType === "product-variants-selector") {
        return (
            <div style={inlineStyle} className={`rounded-2xl border p-6 ${cardCls}`}>
                <h3 data-el="heading" className={`text-lg font-bold ${textHeading}`}>
                    {data.title || "Select Variant"}
                </h3>
                {data.subtitle && (
                    <p data-el="description" className={`mt-1 text-sm ${textBody}`}>
                        {data.subtitle}
                    </p>
                )}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                    {["S", "M", "L", "XL"].map((sz) => (
                        <button
                            key={sz}
                            type="button"
                            onClick={() => setSelectedSize(sz)}
                            className={`h-9 min-w-[42px] rounded-lg border px-3 text-xs font-bold transition ${
                                selectedSize === sz
                                    ? "border-brand-600 bg-brand-50 text-brand-700"
                                    : "border-gray-200 text-gray-700"
                            }`}
                        >
                            {sz}
                        </button>
                    ))}
                </div>
            </div>
        );
    }

    if (widgetType === "product-reviews") {
        return (
            <div style={inlineStyle} className={`rounded-2xl border p-6 ${cardCls}`}>
                <div className="flex items-center justify-between gap-2">
                    <h3 data-el="heading" className={`text-lg font-bold ${textHeading}`}>
                        {data.title || "Customer Reviews"}
                    </h3>
                    <div className="flex items-center gap-1 text-amber-500">
                        {[0, 1, 2, 3, 4].map((i) => (
                            <HiStar key={i} className="h-4 w-4" />
                        ))}
                    </div>
                </div>
                <div className="mt-4 grid gap-3 @md:grid-cols-2">
                    {[
                        { author: "Ananya R.", note: "Exceptional quality and super fast delivery!" },
                        { author: "Rohan M.", note: "Exactly as described. Will order again." },
                    ].map((rev) => (
                        <div key={rev.author} className="rounded-xl border border-gray-100 bg-gray-50/80 p-4">
                            <p className={`text-xs font-semibold ${textHeading}`}>{rev.author}</p>
                            <p className={`mt-1 text-xs ${textBody}`}>{rev.note}</p>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <ProductGridWidget
            data={data}
            dataSource={dataSource}
            action={action}
            inlineStyle={inlineStyle}
            textHeading={textHeading}
            textBody={textBody}
            textMuted={textMuted}
            cardCls={cardCls}
            editor={editor}
            storeConfig={storeConfig}
            storeSlug={storeSlug}
            storeId={storeId}
            onOpenAuth={onOpenAuth}
            onLogout={onLogout}
            onNavigate={onNavigate}
        />
    );
}

export function DynamicInteractiveWidget({
    data = {},
    dataSource = null,
    action = null,
    inlineStyle = {},
    textHeading,
    textBody,
    cardCls,
    editor = false,
    storeSlug = "",
    storeId = "",
    isLoggedIn = false,
    user = null,
    onLogout = null,
}) {
    const widgetType = data?.widgetType || "interactive-tabs";
    const [activeTab, setActiveTab] = useState(0);
    const [authMode, setAuthMode] = useState(
        widgetType === "store-signup" ? "signup" : "login"
    );
    const [nameVal, setNameVal] = useState("");
    const [emailVal, setEmailVal] = useState("");
    const [passwordVal, setPasswordVal] = useState("");
    const [messageVal, setMessageVal] = useState("");
    const [phoneVal, setPhoneVal] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [feedback, setFeedback] = useState(null);

    if (editor && dataSource?.previewState && dataSource.previewState !== "auto") {
        return <DynamicStateView status={dataSource.previewState} states={dataSource.states} cardCls={cardCls} />;
    }

    if (widgetType === "interactive-tabs") {
        const tabs = ["Overview", "Specifications", "Shipping & Returns"];
        const bodies = [
            "Built with quality materials and designed for everyday storefront performance.",
            "Dimensions, material care, and included accessories at a glance.",
            "Fast dispatch within 24 hours with 15-day hassle-free returns.",
        ];
        return (
            <div style={inlineStyle} className={`rounded-2xl border p-6 ${cardCls}`}>
                {data.title && (
                    <h3 data-el="heading" className={`mb-3 text-lg font-bold ${textHeading}`}>
                        {data.title}
                    </h3>
                )}
                <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-3">
                    {tabs.map((tab, i) => (
                        <button
                            key={tab}
                            type="button"
                            onClick={() => setActiveTab(i)}
                            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                                activeTab === i
                                    ? "bg-brand-600 text-white"
                                    : "bg-gray-100 text-gray-700"
                            }`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>
                <p className={`mt-4 text-sm leading-relaxed ${textBody}`}>{bodies[activeTab]}</p>
            </div>
        );
    }

    if (widgetType === "store-login" || widgetType === "store-signup") {
        if (!editor && isLoggedIn && user) {
            return (
                <div style={inlineStyle} className={`mx-auto max-w-md rounded-2xl border p-6 ${cardCls}`}>
                    <h3 className={`text-lg font-bold ${textHeading}`}>
                        Signed in as {user.name || user.email}
                    </h3>
                    <p className={`mt-1 text-xs ${textBody}`}>{user.email}</p>
                    {onLogout && (
                        <button
                            type="button"
                            onClick={onLogout}
                            className="mt-4 w-full rounded-xl border border-gray-200 bg-gray-100 py-2 text-xs font-bold text-gray-800 hover:bg-gray-200"
                        >
                            Sign Out
                        </button>
                    )}
                </div>
            );
        }

        const isSignup = authMode === "signup";
        const handleAuthSubmit = async (e) => {
            e.preventDefault();
            if (editor) return;
            setFeedback(null);
            if (!emailVal.trim() || !passwordVal || (isSignup && !nameVal.trim())) {
                setFeedback({ type: "error", text: "Please fill in all required fields." });
                return;
            }
            if (!storeId && !storeSlug) {
                setFeedback({ type: "success", text: `${isSignup ? "Account created" : "Signed in"} (Studio preview).` });
                return;
            }
            setSubmitting(true);
            try {
                const endpoint = isSignup ? "/store-auth/signup" : "/store-auth/login";
                await apiFetch(endpoint, {
                    method: "POST",
                    auth: false,
                    body: isSignup
                        ? { storeId, slug: storeSlug, name: nameVal.trim(), email: emailVal.trim(), password: passwordVal }
                        : { storeId, slug: storeSlug, email: emailVal.trim(), password: passwordVal },
                });
                setFeedback({
                    type: "success",
                    text: isSignup ? "Account created and signed in!" : "Welcome back! Signed in.",
                });
            } catch (err) {
                setFeedback({ type: "error", text: err?.message || "Authentication failed." });
            } finally {
                setSubmitting(false);
            }
        };

        return (
            <form
                onSubmit={handleAuthSubmit}
                style={inlineStyle}
                className={`mx-auto max-w-md rounded-2xl border p-6 ${cardCls}`}
            >
                <h3 data-el="heading" className={`text-lg font-bold ${textHeading}`}>
                    {data.title || (isSignup ? "Create Customer Account" : "Customer Sign In")}
                </h3>
                {data.subtitle && (
                    <p data-el="description" className={`mt-1 text-sm ${textBody}`}>
                        {data.subtitle}
                    </p>
                )}
                <div className="mt-4 space-y-2.5">
                    {isSignup && (
                        <input
                            type="text"
                            readOnly={editor}
                            value={nameVal}
                            onChange={(e) => setNameVal(e.target.value)}
                            placeholder="Full Name"
                            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800"
                        />
                    )}
                    <input
                        type="email"
                        readOnly={editor}
                        value={emailVal}
                        onChange={(e) => setEmailVal(e.target.value)}
                        placeholder="customer@example.com"
                        className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800"
                    />
                    <input
                        type="password"
                        readOnly={editor}
                        value={passwordVal}
                        onChange={(e) => setPasswordVal(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800"
                    />
                    {feedback && (
                        <p
                            className={`rounded-lg px-3 py-2 text-xs font-medium ${
                                feedback.type === "error"
                                    ? "bg-red-50 text-red-700"
                                    : "bg-emerald-50 text-emerald-700"
                            }`}
                        >
                            {feedback.text}
                        </p>
                    )}
                    <button
                        type="submit"
                        disabled={submitting}
                        data-el="button"
                        className="block w-full rounded-xl bg-brand-600 py-2.5 text-center text-xs font-bold text-white transition hover:bg-brand-700 disabled:opacity-60"
                    >
                        {submitting
                            ? "Please wait..."
                            : data.buttonText || (isSignup ? "Create Account" : "Sign In")}
                    </button>
                    {(data.allowSignupToggle || data.allowLoginToggle) && (
                        <button
                            type="button"
                            onClick={() => !editor && setAuthMode(isSignup ? "login" : "signup")}
                            className="w-full text-center text-[11px] font-semibold text-brand-600 hover:underline"
                        >
                            {isSignup ? "Already have an account? Sign In" : "Need an account? Create one"}
                        </button>
                    )}
                </div>
            </form>
        );
    }

    if (
        widgetType === "newsletter-form" ||
        widgetType === "booking-appointment" ||
        widgetType === "contact-form"
    ) {
        const isContact = widgetType === "contact-form";
        const handleFormSubmit = async (e) => {
            e.preventDefault();
            if (editor) return;
            setFeedback(null);
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(emailVal.trim())) {
                setFeedback({
                    type: "error",
                    text: action?.config?.errorMessage || "Please enter a valid email address.",
                });
                return;
            }
            if (isContact && (!nameVal.trim() || !messageVal.trim())) {
                setFeedback({
                    type: "error",
                    text: action?.config?.errorMessage || "Please enter your name and message.",
                });
                return;
            }
            setSubmitting(true);
            try {
                await executeApiSource(dataSource?.sourceId || "custom-webhook", {
                    slug: storeSlug,
                    body: { name: nameVal, email: emailVal, phone: phoneVal, message: messageVal },
                    mode: "live",
                });
                setFeedback({
                    type: "success",
                    text:
                        action?.config?.successMessage ||
                        data.successMessage ||
                        "Submitted successfully! Our team will be in touch.",
                });
                setNameVal("");
                setEmailVal("");
                setPhoneVal("");
                setMessageVal("");
            } catch (err) {
                setFeedback({ type: "error", text: err?.message || "Failed to submit form." });
            } finally {
                setSubmitting(false);
            }
        };

        return (
            <form onSubmit={handleFormSubmit} style={inlineStyle} className={`rounded-2xl border p-6 ${cardCls}`}>
                <h3 data-el="heading" className={`text-lg font-bold ${textHeading}`}>
                    {data.title}
                </h3>
                {data.subtitle && (
                    <p data-el="description" className={`mt-1 text-sm ${textBody}`}>
                        {data.subtitle}
                    </p>
                )}

                {isContact ? (
                    <div className="mt-4 space-y-2.5">
                        <input
                            type="text"
                            readOnly={editor}
                            value={nameVal}
                            onChange={(e) => setNameVal(e.target.value)}
                            placeholder="Your Full Name"
                            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800"
                        />
                        <input
                            type="email"
                            readOnly={editor}
                            value={emailVal}
                            onChange={(e) => setEmailVal(e.target.value)}
                            placeholder="you@company.com"
                            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800"
                        />
                        {data.requirePhone && (
                            <input
                                type="tel"
                                readOnly={editor}
                                value={phoneVal}
                                onChange={(e) => setPhoneVal(e.target.value)}
                                placeholder="Phone number"
                                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800"
                            />
                        )}
                        <textarea
                            rows={3}
                            readOnly={editor}
                            value={messageVal}
                            onChange={(e) => setMessageVal(e.target.value)}
                            placeholder="How can we help?"
                            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800"
                        />
                        <button
                            type="submit"
                            disabled={submitting}
                            data-el="button"
                            className="rounded-xl bg-brand-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                        >
                            {submitting ? "Sending..." : data.buttonText || "Send Inquiry"}
                        </button>
                    </div>
                ) : (
                    <div className="mt-4 flex flex-wrap gap-2">
                        <input
                            type={widgetType === "booking-appointment" ? "date" : "email"}
                            readOnly={editor}
                            value={emailVal}
                            onChange={(e) => setEmailVal(e.target.value)}
                            placeholder={data.placeholder || "Enter your email"}
                            className="min-w-[200px] flex-1 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800"
                        />
                        <button
                            type="submit"
                            disabled={submitting}
                            data-el="button"
                            className="rounded-xl bg-brand-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                        >
                            {submitting ? "Submitting..." : data.buttonText || "Submit"}
                        </button>
                    </div>
                )}

                {feedback && (
                    <p
                        className={`mt-3 rounded-lg px-3 py-2 text-xs font-medium ${
                            feedback.type === "error"
                                ? "bg-red-50 text-red-700"
                                : "bg-emerald-50 text-emerald-700"
                        }`}
                    >
                        {feedback.text}
                    </p>
                )}
            </form>
        );
    }

    return (
        <div style={inlineStyle} className={`rounded-2xl border p-6 ${cardCls}`}>
            <h3 data-el="heading" className={`text-lg font-bold ${textHeading}`}>
                {data.title || "Interactive Block"}
            </h3>
            {data.subtitle && (
                <p data-el="description" className={`mt-2 text-sm ${textBody}`}>
                    {data.subtitle}
                </p>
            )}
            {data.buttonText && (
                <div className="mt-4">
                    <SmartLink
                        href={data.buttonLink || "#"}
                        data-el="button"
                        className="inline-flex rounded-full bg-brand-600 px-5 py-2.5 text-xs font-semibold text-white"
                    >
                        {data.buttonText}
                    </SmartLink>
                </div>
            )}
        </div>
    );
}
