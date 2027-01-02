// src/features/templates/runtime/services/storefrontRuntimeService.js
//
// Shared runtime execution service used by both Admin Studio previews and live published
// storefronts (`PublicStore` -> `WebsiteRenderer`). Strictly reuses verified Tandavv backend
// endpoints (`apiFetch`) and tenant-isolated storefront cart sessions.

import { useSyncExternalStore } from "react";
import { apiFetch } from "../../../../utils/api";
import {
    getApiSourceById,
    validateApiBindingConfig,
} from "../../../admin-template-studio/api-library/apiRegistryService";
import {
    resolveBindingTemplate,
    resolveCollectionFromResponse,
} from "../../../admin-template-studio/api-library/responseMapper";
import {
    normalizeActionType,
    validateActionConfig,
} from "../../../admin-template-studio/registry/actionRegistry";

// Deduplicated in-flight & short-lived GET cache keyed by source + tenant + params
const responseCache = new Map();
const inflightRequests = new Map();
const CACHE_TTL_MS = 15000;

export function clearStorefrontRuntimeCache() {
    responseCache.clear();
    inflightRequests.clear();
}

function getCartStorageKey(storeKey) {
    const clean = String(storeKey || "preview")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, "_");
    return `tandav_storefront_cart_${clean || "preview"}`;
}

const memoryCartFallback = new Map();
const EMPTY_CART = [];

export function readStoreCart(storeKey) {
    const k = getCartStorageKey(storeKey);
    if (memoryCartFallback.has(k)) {
        return memoryCartFallback.get(k);
    }
    try {
        if (typeof window !== "undefined" && window.sessionStorage) {
            const raw = window.sessionStorage.getItem(k);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    memoryCartFallback.set(k, parsed);
                    return parsed;
                }
            }
        }
    } catch {
        // ignore storage restrictions
    }
    return EMPTY_CART;
}

function writeStoreCart(storeKey, items) {
    const k = getCartStorageKey(storeKey);
    const normalized = Array.isArray(items) ? items : [];
    memoryCartFallback.set(k, normalized);
    try {
        if (typeof window !== "undefined" && window.sessionStorage) {
            window.sessionStorage.setItem(k, JSON.stringify(normalized));
        }
        if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent(`tandav:cart:${k}`, { detail: normalized }));
        }
    } catch {
        // ignore
    }
    return normalized;
}

export function addItemToStoreCart(storeKey, product, quantity = 1) {
    if (!product || (!product._id && !product.id && !product.name)) return readStoreCart(storeKey);
    const id = String(product._id || product.id || product.name);
    const qty = Math.max(1, Math.round(Number(quantity) || 1));
    const current = readStoreCart(storeKey);
    const existingIdx = current.findIndex((i) => String(i._id || i.id) === id);
    const next = [...current];
    if (existingIdx >= 0) {
        next[existingIdx] = {
            ...next[existingIdx],
            quantity: Number(next[existingIdx].quantity || 1) + qty,
        };
    } else {
        next.push({
            _id: id,
            name: product.name || product.title || "Product",
            price: product.price || "₹0",
            image: product.image || "",
            category: product.category || "",
            quantity: qty,
        });
    }
    return writeStoreCart(storeKey, next);
}

export function updateStoreCartItemQuantity(storeKey, productId, deltaOrExact, exact = false) {
    const id = String(productId || "");
    const current = readStoreCart(storeKey);
    const next = current
        .map((item) => {
            if (String(item._id || item.id) !== id) return item;
            const nextQty = exact
                ? Math.round(Number(deltaOrExact) || 0)
                : Number(item.quantity || 1) + Math.round(Number(deltaOrExact) || 0);
            return { ...item, quantity: nextQty };
        })
        .filter((item) => Number(item.quantity) > 0);
    return writeStoreCart(storeKey, next);
}

export function removeStoreCartItem(storeKey, productId) {
    const id = String(productId || "");
    const current = readStoreCart(storeKey);
    return writeStoreCart(
        storeKey,
        current.filter((item) => String(item._id || item.id) !== id)
    );
}

export function computeCartSummary(items = []) {
    let subtotal = 0;
    let count = 0;
    for (const item of items) {
        const qty = Math.max(0, Number(item?.quantity || 0));
        const unit =
            typeof item?.price === "number"
                ? item.price
                : Number(String(item?.price || "0").replace(/[^0-9.]/g, "")) || 0;
        subtotal += unit * qty;
        count += qty;
    }
    return { subtotal, count };
}

export function useStorefrontCart(storeKey) {
    const items = useSyncExternalStore(
        (onStoreChange) => {
            if (typeof window === "undefined") return () => {};
            const eventName = `tandav:cart:${getCartStorageKey(storeKey)}`;
            window.addEventListener(eventName, onStoreChange);
            return () => window.removeEventListener(eventName, onStoreChange);
        },
        () => readStoreCart(storeKey),
        () => EMPTY_CART
    );

    const summary = computeCartSummary(items);
    return {
        items,
        ...summary,
        addItem: (prod, qty) => addItemToStoreCart(storeKey, prod, qty),
        updateQty: (id, delta, exact) => updateStoreCartItemQuantity(storeKey, id, delta, exact),
        removeItem: (id) => removeStoreCartItem(storeKey, id),
        clear: () => writeStoreCart(storeKey, []),
    };
}

/**
 * Execute an allowlisted API Library source in either `mock` preview or `live` mode.
 */
export async function executeApiSource(
    sourceId,
    { slug = "", storeId = "", params = {}, body = null, mode = "live", fallbackStore = null } = {}
) {
    const spec = getApiSourceById(sourceId);
    if (!spec) {
        throw new Error(`Unknown API source "${sourceId}".`);
    }

    const validation = validateApiBindingConfig({ sourceId, params });
    if (!validation.valid) {
        throw new Error(validation.errors[0] || "Invalid API binding parameters.");
    }

    if (mode === "mock") {
        const cloned = structuredClone(spec.samplePayload || {});
        if (spec.id === "store-products" || spec.id === "search.products") {
            const col = resolveCollectionFromResponse(cloned, {
                dataPath: spec.defaultDataPath,
                category: params.category,
                search: params.search,
                sort: params.sort,
                limit: params.limit,
                page: params.page,
            });
            return {
                ...cloned,
                items: col.items,
                total: col.total,
                page: col.page,
                totalPages: col.totalPages,
            };
        }
        return cloned;
    }

    // Tenant-isolated local adapters when dedicated backend endpoints don't exist
    if (spec.id === "store-cart") {
        const cartItems = readStoreCart(slug || storeId);
        const { subtotal, count } = computeCartSummary(cartItems);
        return {
            items: cartItems,
            subtotal,
            count,
            title: count > 0 ? `Your Shopping Bag (${count})` : "Your Shopping Bag",
            subtitle: count > 0 ? `${count} item(s) ready` : "Your cart is empty",
            buttonText: "Checkout Now",
        };
    }

    if (spec.id === "custom-webhook") {
        return {
            status: "received",
            message: "Inquiry captured safely for storefront preview.",
            submittedAt: new Date().toISOString(),
        };
    }

    if (spec.id === "orders.summary") {
        return structuredClone(spec.samplePayload || { orders: [] });
    }

    // Verified live Tandavv backend calls
    if (spec.endpoint === "/api/public/:slug") {
        if (!slug && fallbackStore) {
            const items = Array.isArray(fallbackStore?.products?.items) ? fallbackStore.products.items : [];
            const cats = Array.from(new Set(items.map((p) => p?.category).filter(Boolean))).map((name) => ({
                id: String(name).toLowerCase(),
                name,
                count: items.filter((p) => p?.category === name).length,
            }));
            if (spec.id === "products.detail") {
                const match = items.find((p) => String(p._id || p.id) === String(params.productId)) || items[0] || null;
                return { product: match };
            }
            if (spec.id === "categories.list") return { categories: cats };
            return { ...fallbackStore, items, categories: cats };
        }
        if (!slug) {
            throw new Error("Store slug is required to query live storefront data.");
        }

        const cacheKey = `public:${slug}`;
        const cached = responseCache.get(cacheKey);
        let rawPayload;
        if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
            rawPayload = cached.data;
        } else if (inflightRequests.has(cacheKey)) {
            rawPayload = await inflightRequests.get(cacheKey);
        } else {
            const reqPromise = apiFetch(`/public/${encodeURIComponent(slug)}`, { auth: false })
                .then((res) => {
                    const data = res?.data || res || {};
                    responseCache.set(cacheKey, { data, ts: Date.now() });
                    return data;
                })
                .finally(() => {
                    inflightRequests.delete(cacheKey);
                });
            inflightRequests.set(cacheKey, reqPromise);
            rawPayload = await reqPromise;
        }

        const items = Array.isArray(rawPayload?.products?.items) ? rawPayload.products.items : [];
        if (spec.id === "products.detail") {
            const found = items.find((p) => String(p._id || p.id) === String(params.productId)) || items[0] || null;
            return { product: found };
        }
        if (spec.id === "categories.list") {
            const cats = Array.from(new Set(items.map((p) => p?.category).filter(Boolean))).map((name) => ({
                id: String(name).toLowerCase(),
                name,
                count: items.filter((p) => p?.category === name).length,
            }));
            return { categories: cats };
        }
        if (spec.id === "store-products" || spec.id === "search.products") {
            const col = resolveCollectionFromResponse({ items }, {
                dataPath: "items",
                category: params.category,
                search: params.search,
                sort: params.sort,
                limit: params.limit,
                page: params.page,
            });
            return {
                ...rawPayload,
                items: col.items,
                total: col.total,
                page: col.page,
                totalPages: col.totalPages,
            };
        }
        return rawPayload;
    }

    if (spec.id === "store-auth" || spec.id === "auth.signup") {
        const res = await apiFetch(spec.endpoint.replace(/^\/api/, ""), {
            method: "POST",
            auth: false,
            body: body || { storeId, slug, ...params },
        });
        return res;
    }

    if (spec.id === "auth.me") {
        const qs = new URLSearchParams();
        if (storeId) qs.set("storeId", storeId);
        if (slug) qs.set("slug", slug);
        return apiFetch(`/store-auth/me?${qs.toString()}`, { auth: false });
    }

    if (spec.id === "customers.list") {
        return apiFetch("/store-auth/customers", { auth: true });
    }

    if (spec.id === "custom.templates") {
        const res = await apiFetch("/templates", { auth: false });
        return { templates: Array.isArray(res?.templates) ? res.templates : Array.isArray(res) ? res : [] };
    }

    throw new Error(`No safe handler registered for endpoint "${spec.endpoint}".`);
}

/**
 * Execute a declarative Studio action safely against storefront state & verified APIs.
 */
export async function executeStudioAction(
    action,
    { item = null, storeSlug = "", onNavigate = null, onOpenAuth = null, onLogout = null } = {}
) {
    if (!action || typeof action !== "object") return { ok: true, type: "none" };
    const validation = validateActionConfig(action);
    if (!validation.valid) {
        return { ok: false, error: validation.errors[0] || "Invalid action configuration." };
    }

    const type = normalizeActionType(action.type || "none");
    const cfg = action.config || {};
    const ctx = { item: item || {} };
    const target = resolveBindingTemplate(action.target || cfg.target || "", ctx);

    if (type === "none") return { ok: true, type };

    if (type === "add_to_cart") {
        const prodId = resolveBindingTemplate(cfg.productId || "{{item._id}}", ctx, { preserveSingleType: true }) || item?._id;
        const qty = Number(cfg.quantity || 1);
        const nextCart = addItemToStoreCart(storeSlug, {
            _id: prodId || `prod-${Date.now()}`,
            name: item?.name || item?.title || cfg.productName || "Item",
            price: item?.price || cfg.price || "₹0",
            image: item?.image || "",
        }, qty);
        return { ok: true, type, cartCount: computeCartSummary(nextCart).count, message: cfg.feedbackText || "Added to cart" };
    }

    if (type === "remove_from_cart") {
        const prodId = resolveBindingTemplate(cfg.productId || "{{item._id}}", ctx);
        const nextCart = removeStoreCartItem(storeSlug, prodId);
        return { ok: true, type, cartCount: computeCartSummary(nextCart).count };
    }

    if (type === "update_cart_qty") {
        const prodId = resolveBindingTemplate(cfg.productId || "{{item._id}}", ctx);
        const nextCart = updateStoreCartItemQuantity(storeSlug, prodId, Number(cfg.delta || 1), false);
        return { ok: true, type, cartCount: computeCartSummary(nextCart).count };
    }

    if (type === "navigate_product") {
        const pid = resolveBindingTemplate(cfg.productId || target || "{{item._id}}", ctx);
        const path = storeSlug ? `/s/${storeSlug}/product/${pid}` : `/product/${pid}`;
        onNavigate?.(path);
        return { ok: true, type, path };
    }

    if (type === "navigate") {
        if (target) onNavigate?.(target);
        return { ok: true, type, target };
    }

    if (type === "external") {
        if (/^https?:\/\//i.test(target) && typeof window !== "undefined") {
            window.open(target, cfg.openInNewTab !== false ? "_blank" : "_self", "noopener,noreferrer");
        }
        return { ok: true, type, target };
    }

    if (type === "scroll") {
        if (target && typeof document !== "undefined") {
            const el = document.getElementById(target.replace(/^#/, ""));
            el?.scrollIntoView?.({ behavior: "smooth" });
        }
        return { ok: true, type, target };
    }

    if (type === "login") {
        onOpenAuth?.("login");
        return { ok: true, type };
    }

    if (type === "logout") {
        await onLogout?.();
        return { ok: true, type };
    }

    if (type === "submit_api" && target) {
        const payload = await executeApiSource(target, {
            slug: storeSlug,
            mode: "live",
        });
        return { ok: true, type, data: payload, message: cfg.feedbackText || "Completed" };
    }

    return { ok: true, type };
}
