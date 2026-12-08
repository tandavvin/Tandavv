// services/adminProductService.js

const mongoose = require("mongoose");
const crypto = require("crypto");
const StoreConfig = require("../models/StoreConfig");
const { getStoreEntitlements } = require("./entitlementService");
const { AppError } = require("../utils/AppError");

const getProductItems = (store) => {
    const items = store.products?.items;
    return Array.isArray(items) ? items : [];
};

/**
 * Assign permanent UUIDs to legacy products and persist only if missing IDs were added.
 */
const ensureProductIds = async (store) => {
    const products = store.products || {};
    const items = getProductItems(store);

    let changed = false;

    const updatedItems = items.map((product) => {
        if (product._id) return product;

        changed = true;

        return {
            ...product,
            _id: crypto.randomUUID(),
            updatedAt: new Date(),
        };
    });

    if (changed) {
        store.set("products", {
            ...products,
            items: updatedItems,
        });

        store.markModified("products");
        await store.save();
    }

    return updatedItems;
};

const formatProduct = (store, product) => ({
    ...product,
    _id: String(product._id),
    storeId: String(store._id),
    storeName: store.storeName,
    storeSlug: store.slug,
    storeStatus: store.status || "active",
});

const validatePrice = (price) =>
    price !== undefined &&
    price !== null &&
    String(price).trim() !== "" &&
    Number.isFinite(Number(price)) &&
    Number(price) >= 0;

/**
 * Fetch, filter, sort, and paginate products across all or a specific storefront.
 */
const getAllProducts = async ({
    search = "",
    category = "",
    storeId = "",
    page = 1,
    limit = 10,
} = {}) => {
    const currentPage = Math.max(1, Number(page) || 1);
    const perPage = Math.min(100, Math.max(1, Number(limit) || 10));

    const filter = {};

    if (storeId) {
        if (!mongoose.Types.ObjectId.isValid(storeId)) {
            throw new AppError(400, "Invalid store ID.");
        }

        filter._id = storeId;
    }

    const stores = await StoreConfig.find(filter).select("storeName slug status products");

    let products = [];

    for (const store of stores) {
        const items = await ensureProductIds(store);

        items.forEach((product) => {
            products.push(formatProduct(store, product));
        });
    }

    if (search.trim()) {
        const searchText = search.trim().toLowerCase();

        products = products.filter((product) =>
            [
                product.name,
                product.category,
                product.storeName,
            ].some((value) =>
                String(value || "").toLowerCase().includes(searchText)
            )
        );
    }

    if (category) {
        products = products.filter((product) => product.category === category);
    }

    products.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    const total = products.length;
    const startIndex = (currentPage - 1) * perPage;
    const paginatedProducts = products.slice(startIndex, startIndex + perPage);

    const stats = {
        totalProducts: total,
        activeProducts: products.filter((product) => product.status !== "inactive").length,
        inactiveProducts: products.filter((product) => product.status === "inactive").length,
        totalStores: stores.length,
    };

    return {
        data: paginatedProducts,
        stats,
        pagination: {
            total,
            page: currentPage,
            limit: perPage,
            totalPages: Math.ceil(total / perPage),
        },
    };
};

/**
 * Create a new product inside a storefront's embedded product list.
 */
const createProduct = async ({
    storeId,
    name,
    category,
    price,
    image,
    badge,
    link,
    description,
} = {}) => {
    if (!storeId || !mongoose.Types.ObjectId.isValid(storeId)) {
        throw new AppError(400, "A valid store is required.");
    }

    if (!name?.trim()) {
        throw new AppError(400, "Product name is required.");
    }

    if (!validatePrice(price)) {
        throw new AppError(400, "Enter a valid product price.");
    }

    const store = await StoreConfig.findById(storeId);

    if (!store) {
        throw new AppError(404, "Store not found.");
    }

    if (store.status === "suspended") {
        throw new AppError(403, "Cannot add products to a suspended store.");
    }

    const products = store.products || {};
    const items = await ensureProductIds(store);

    const entitlements = await getStoreEntitlements(store._id, store);
    if (entitlements.maxProducts !== null && items.length >= entitlements.maxProducts) {
        throw new AppError(
            403,
            `Your ${entitlements.planName} plan supports up to ${entitlements.maxProducts} products. Upgrade to add more products.`,
            { code: "PLAN_PRODUCT_LIMIT_REACHED" }
        );
    }

    const newProduct = {
        _id: crypto.randomUUID(),
        name: name.trim(),
        description: description?.trim() || "",
        category: category?.trim() || "Uncategorized",
        price: String(price).trim(),
        image: image?.trim() || "",
        badge: badge?.trim() || "",
        link: link?.trim() || "#",
        status: "active",
        createdAt: new Date(),
        updatedAt: new Date(),
    };

    store.set("products", {
        ...products,
        items: [...items, newProduct],
    });

    store.markModified("products");
    await store.save();

    return formatProduct(store, newProduct);
};

/**
 * Retrieve a single product by store ID and product ID.
 */
const getProductDetails = async (storeId, productId) => {
    if (!mongoose.Types.ObjectId.isValid(storeId)) {
        throw new AppError(400, "Invalid store ID.");
    }

    const store = await StoreConfig.findById(storeId);

    if (!store) {
        throw new AppError(404, "Store not found.");
    }

    const items = await ensureProductIds(store);
    const product = items.find((item) => String(item._id) === productId);

    if (!product) {
        throw new AppError(404, "Product not found.");
    }

    return formatProduct(store, product);
};

/**
 * Update allowed fields on an existing product.
 */
const updateProduct = async (storeId, productId, payload = {}) => {
    if (!mongoose.Types.ObjectId.isValid(storeId)) {
        throw new AppError(400, "Invalid store ID.");
    }

    const allowedFields = [
        "name",
        "description",
        "category",
        "price",
        "image",
        "badge",
        "link",
    ];

    const updates = {};

    allowedFields.forEach((field) => {
        if (payload[field] !== undefined) {
            updates[field] = payload[field];
        }
    });

    if (
        updates.name !== undefined &&
        (typeof updates.name !== "string" || !updates.name.trim())
    ) {
        throw new AppError(400, "Product name cannot be empty.");
    }

    if (updates.price !== undefined) {
        if (!validatePrice(updates.price)) {
            throw new AppError(400, "Enter a valid product price.");
        }

        updates.price = String(updates.price).trim();
    }

    if (updates.name !== undefined) {
        updates.name = updates.name.trim();
    }

    if (updates.description !== undefined) {
        if (typeof updates.description !== "string") {
            throw new AppError(400, "Invalid product description.");
        }

        updates.description = updates.description.trim();
    }

    const store = await StoreConfig.findById(storeId);

    if (!store) {
        throw new AppError(404, "Store not found.");
    }

    const products = store.products || {};
    const items = await ensureProductIds(store);

    const entitlements = await getStoreEntitlements(store._id, store);
    if (entitlements.maxProducts !== null && items.length >= entitlements.maxProducts) {
        throw new AppError(
            403,
            `Your ${entitlements.planName} plan supports up to ${entitlements.maxProducts} products. Upgrade to add more products.`,
            { code: "PLAN_PRODUCT_LIMIT_REACHED" }
        );
    }
    const index = items.findIndex((item) => String(item._id) === productId);

    if (index === -1) {
        throw new AppError(404, "Product not found.");
    }

    items[index] = {
        ...items[index],
        ...updates,
        updatedAt: new Date(),
    };

    store.set("products", {
        ...products,
        items,
    });

    store.markModified("products");
    await store.save();

    return formatProduct(store, items[index]);
};

/**
 * Activate or deactivate a product within a storefront.
 */
const updateProductStatus = async (storeId, productId, status) => {
    if (!mongoose.Types.ObjectId.isValid(storeId)) {
        throw new AppError(400, "Invalid store ID.");
    }

    if (!["active", "inactive"].includes(status)) {
        throw new AppError(400, "Invalid product status.");
    }

    const store = await StoreConfig.findById(storeId);

    if (!store) {
        throw new AppError(404, "Store not found.");
    }

    const products = store.products || {};
    const items = await ensureProductIds(store);

    const entitlements = await getStoreEntitlements(store._id, store);
    if (entitlements.maxProducts !== null && items.length >= entitlements.maxProducts) {
        throw new AppError(
            403,
            `Your ${entitlements.planName} plan supports up to ${entitlements.maxProducts} products. Upgrade to add more products.`,
            { code: "PLAN_PRODUCT_LIMIT_REACHED" }
        );
    }
    const index = items.findIndex((item) => String(item._id) === productId);

    if (index === -1) {
        throw new AppError(404, "Product not found.");
    }

    items[index] = {
        ...items[index],
        status,
        updatedAt: new Date(),
    };

    store.set("products", {
        ...products,
        items,
    });

    store.markModified("products");
    await store.save();

    return {
        message: `Product ${status === "active" ? "activated" : "deactivated"} successfully.`,
        data: formatProduct(store, items[index]),
    };
};

/**
 * Remove a product from a storefront's embedded product list.
 */
const deleteProduct = async (storeId, productId) => {
    if (!mongoose.Types.ObjectId.isValid(storeId)) {
        throw new AppError(400, "Invalid store ID.");
    }

    const store = await StoreConfig.findById(storeId);

    if (!store) {
        throw new AppError(404, "Store not found.");
    }

    const products = store.products || {};
    const items = await ensureProductIds(store);

    const entitlements = await getStoreEntitlements(store._id, store);
    if (entitlements.maxProducts !== null && items.length >= entitlements.maxProducts) {
        throw new AppError(
            403,
            `Your ${entitlements.planName} plan supports up to ${entitlements.maxProducts} products. Upgrade to add more products.`,
            { code: "PLAN_PRODUCT_LIMIT_REACHED" }
        );
    }

    const filteredItems = items.filter((item) => String(item._id) !== productId);

    if (filteredItems.length === items.length) {
        throw new AppError(404, "Product not found.");
    }

    store.set("products", {
        ...products,
        items: filteredItems,
    });

    store.markModified("products");
    await store.save();
};

module.exports = {
    getAllProducts,
    getProductDetails,
    createProduct,
    updateProduct,
    updateProductStatus,
    deleteProduct,
};
