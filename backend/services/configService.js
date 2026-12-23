// services/configService.js

const mongoose = require("mongoose");
const StoreConfig = require("../models/StoreConfig");
const StoreDomain = require("../models/StoreDomain");
const StoreMember = require("../models/StoreMember");
const {
    buildStoreUpdate,
    slugify,
    validateSlug,
    sanitizeValue,
    isPlainObject,
} = require("../utils/sanitize");
const { getStoreEntitlements } = require("./entitlementService");
const { findRestrictedNewElement } = require("../config/planFeatures");
const {
    ROLE_PERMISSIONS,
    getEffectiveMemberPermissions,
} = require("../middleware/rbacMiddleware");
const { submitStoreUrlsOnPublish } = require("./seoBotService");
const { AppError } = require("../utils/AppError");

const canQueryStoreMember = () =>
    typeof StoreMember.find === "function" &&
    typeof StoreMember.findOne === "function" &&
    (mongoose.connection?.readyState === 1 ||
        Object.prototype.hasOwnProperty.call(StoreMember, "findOne"));

const isValidId = (id) =>
    typeof id === "string" && mongoose.isValidObjectId(id);

const DEFAULT_PAGE_SECTIONS = [
    { id: "navbar", label: "Navbar" },
    { id: "hero", label: "Hero" },
    { id: "products", label: "Products" },
    { id: "about", label: "About" },
    { id: "testimonials", label: "Reviews" },
    { id: "footer", label: "Footer" },
];

const SUMMARY_FIELDS =
    "storeName slug published publishedAt templateId plan status isPrimary createdAt updatedAt hero.title hero.variant theme.brand navbar.logoName navbar.logoImg";

const buildLegacyHomePage = (data = {}) => ({
    id: "home",
    name: "Home",
    slug: "/",
    isHomePage: true,
    sections:
        Array.isArray(data.sectionsOrder) && data.sectionsOrder.length
            ? data.sectionsOrder
            : DEFAULT_PAGE_SECTIONS.map((section) => ({ ...section })),
    content: {
        hero: data.hero || {},
        products: data.products || {},
        about: data.about || {},
        testimonials: data.testimonials || {},
    },
    custom: data.customSections || {},
    seo: data.seo || {},
});

const resolveConfigStoreAccess = async (storeId, userId) => {
    const owned = await StoreConfig.findOne({ _id: storeId, userId });
    if (owned) {
        return {
            store: owned,
            isOwner: true,
            role: "owner",
            permissions: ROLE_PERMISSIONS.owner,
        };
    }

    if (canQueryStoreMember()) {
        const membership = await StoreMember.findOne({
            storeId,
            userId,
            status: "active",
        });
        if (membership) {
            const store = await StoreConfig.findById(storeId);
            if (store) {
                return {
                    store,
                    isOwner: false,
                    role: membership.role,
                    permissions: getEffectiveMemberPermissions(membership),
                };
            }
        }
    }

    return null;
};

const assertMemberUpdatePermissions = (access, update, existingStore) => {
    if (!access || access.isOwner) return;
    const perms = new Set(access.permissions || []);

    const hasWebsiteEdit = perms.has("website.edit");
    const hasPagesEdit = hasWebsiteEdit || perms.has("pages.edit") || perms.has("pages.create");

    if (Array.isArray(update.products?.items)) {
        const oldCount = Array.isArray(existingStore?.products?.items)
            ? existingStore.products.items.length
            : 0;
        const newCount = update.products.items.length;

        if (newCount > oldCount && !perms.has("products.create") && !perms.has("products.edit")) {
            throw new AppError(403, "Missing permission: products.create");
        }
        if (newCount < oldCount && !perms.has("products.delete")) {
            throw new AppError(403, "Missing permission: products.delete");
        }
        if (!perms.has("products.edit") && !perms.has("products.create") && !perms.has("products.delete")) {
            throw new AppError(403, "Missing permission: products.edit");
        }
    }

    if (Array.isArray(update.pages) && !hasPagesEdit) {
        throw new AppError(403, "Missing permission: pages.edit");
    }

    if (update.seo !== undefined && !perms.has("website.edit") && !perms.has("pages.edit")) {
        throw new AppError(403, "Missing permission: website.edit");
    }

    if (
        (update.storeName !== undefined || update.slug !== undefined) &&
        !perms.has("settings.manage") &&
        !hasWebsiteEdit
    ) {
        throw new AppError(403, "Missing permission: settings.manage");
    }

    const websiteKeys = [
        "navbar",
        "footer",
        "theme",
        "hero",
        "about",
        "testimonials",
        "sectionsOrder",
        "customSections",
        "published",
    ];
    if (websiteKeys.some((k) => update[k] !== undefined) && !hasWebsiteEdit) {
        throw new AppError(403, "Missing permission: website.edit");
    }
};

const toOwnerJSON = (doc, access = null) => {
    const obj = doc?.toObject ? doc.toObject() : { ...doc };
    delete obj.__v;

    if (!Array.isArray(obj.pages) || obj.pages.length === 0) {
        obj.pages = [buildLegacyHomePage(obj)];
    }

    if (access) {
        obj.isStoreOwner = Boolean(access.isOwner);
        obj.accessRole = access.role || "owner";
        obj.accessPermissions = Array.isArray(access.permissions)
            ? access.permissions
            : [...ROLE_PERMISSIONS.owner];
    } else if (obj.isStoreOwner === undefined) {
        obj.isStoreOwner = true;
        obj.accessRole = "owner";
        obj.accessPermissions = [...ROLE_PERMISSIONS.owner];
    }

    return obj;
};

/**
 * Fetch all stores owned by the user (returns [] if the user has not created or activated one yet).
 */
const getAllStores = async (userId, { summary = false } = {}) => {
    let query = StoreConfig.find({ userId }).sort({ isPrimary: -1, createdAt: 1 });

    if (summary) {
        query = query.select(SUMMARY_FIELDS);
    }

    const ownedStores = await query;

    if (
        ownedStores.length > 0 &&
        !ownedStores.some((store) => store.isPrimary === true)
    ) {
        const defaultPrimary = ownedStores[0];
        defaultPrimary.isPrimary = true;
        if (defaultPrimary._id) {
            await StoreConfig.findOneAndUpdate(
                { _id: defaultPrimary._id, userId },
                { $set: { isPrimary: true } }
            );
        }
    }

    const out = ownedStores.map((store) =>
        toOwnerJSON(store, {
            isOwner: true,
            role: "owner",
            permissions: ROLE_PERMISSIONS.owner,
        })
    );

    if (canQueryStoreMember()) {
        const memberships = await StoreMember.find({
            userId,
            status: "active",
        });

        const ownedIds = new Set(ownedStores.map((s) => String(s._id)));
        const sharedMemberships = (memberships || []).filter(
            (m) => m.storeId && !ownedIds.has(String(m.storeId))
        );

        if (sharedMemberships.length > 0) {
            for (const m of sharedMemberships) {
                let memberStoreQuery = StoreConfig.findById(m.storeId);
                if (summary && typeof memberStoreQuery?.select === "function") {
                    memberStoreQuery = memberStoreQuery.select(SUMMARY_FIELDS);
                }
                const sharedStore = await memberStoreQuery;
                if (sharedStore) {
                    out.push(
                        toOwnerJSON(sharedStore, {
                            isOwner: false,
                            role: m.role,
                            permissions: getEffectiveMemberPermissions(m),
                        })
                    );
                }
            }
        }
    }

    return out;
};

/**
 * Fetch a specific store by ID (owned or active team member) or the user's primary store.
 */
const getConfig = async (userId, { storeId } = {}) => {
    if (storeId !== undefined) {
        if (!isValidId(storeId)) {
            throw new AppError(400, "Invalid store id");
        }

        const owned = await StoreConfig.findOne({ _id: storeId, userId });
        if (owned) {
            return toOwnerJSON(owned, {
                isOwner: true,
                role: "owner",
                permissions: ROLE_PERMISSIONS.owner,
            });
        }

        if (canQueryStoreMember()) {
            const membership = await StoreMember.findOne({
                storeId,
                userId,
                status: "active",
            });
            if (membership) {
                const sharedStore = await StoreConfig.findById(storeId);
                if (sharedStore) {
                    return toOwnerJSON(sharedStore, {
                        isOwner: false,
                        role: membership.role,
                        permissions: getEffectiveMemberPermissions(membership),
                    });
                }
            }
        }

        throw new AppError(404, "Store not found");
    }

    let config = await StoreConfig.findOne({ userId, isPrimary: true });

    if (!config) {
        config = await StoreConfig.findOne({ userId }).sort({ createdAt: 1 });

        if (config && !config.isPrimary && config._id) {
            config.isPrimary = true;
            await StoreConfig.findOneAndUpdate(
                { _id: config._id, userId },
                { $set: { isPrimary: true } }
            );
        }
    }

    if (config) {
        return toOwnerJSON(config, {
            isOwner: true,
            role: "owner",
            permissions: ROLE_PERMISSIONS.owner,
        });
    }

    if (canQueryStoreMember()) {
        const membership = await StoreMember.findOne({
            userId,
            status: "active",
        });
        if (membership?.storeId) {
            const sharedStore = await StoreConfig.findById(membership.storeId);
            if (sharedStore) {
                return toOwnerJSON(sharedStore, {
                    isOwner: false,
                    role: membership.role,
                    permissions: getEffectiveMemberPermissions(membership),
                });
            }
        }
    }

    return null;
};

/**
 * Create a new storefront with optional sanitized starter configuration.
 */
const createStore = async (userId, { storeName, templateId, initial } = {}) => {
    const existingPrimary = await StoreConfig.findOne({ userId, isPrimary: true });

    const doc = {
        userId,
        storeName:
            (typeof storeName === "string" && storeName.trim().slice(0, 80)) ||
            "New Store",
        templateId:
            typeof templateId === "string" ? templateId.slice(0, 40) : "default",
        isPrimary: !existingPrimary,
    };

    if (isPlainObject(initial)) {
        const initialUpdate = buildStoreUpdate(initial);
        Object.assign(doc, initialUpdate, { storeName: doc.storeName });
    }

    const store = await StoreConfig.create(doc);
    return toOwnerJSON(store);
};

/**
 * Update permitted fields on a store owned by the authenticated user.
 */
const updateConfig = async (userId, storeId, payload = {}) => {
    if (!storeId) {
        throw new AppError(400, "Store ID is required");
    }

    if (!isValidId(storeId)) {
        throw new AppError(400, "Invalid store id");
    }

    const update = buildStoreUpdate(payload);

    if (Object.keys(update).length === 0) {
        throw new AppError(400, "Nothing to update");
    }

    const access = await resolveConfigStoreAccess(storeId, userId);
    if (!access?.store) {
        throw new AppError(404, "Store not found or access denied");
    }

    const existingStore = access.store;
    assertMemberUpdatePermissions(access, update, existingStore);

    const hasProductUpdate = Array.isArray(update.products?.items);
    const hasSeoUpdate =
        isPlainObject(update.seo) && Object.keys(update.seo).length > 0;
    const hasElementOrSectionUpdate =
        isPlainObject(update.customSections) || Array.isArray(update.pages);

    if (hasProductUpdate || hasSeoUpdate || hasElementOrSectionUpdate) {
        const entitlements = await getStoreEntitlements(
            existingStore._id,
            existingStore
        );

        if (hasSeoUpdate && !entitlements.allowSeo) {
            throw new AppError(
                403,
                `SEO settings are disabled on your ${entitlements.planName} plan.`,
                { code: "SEO_NOT_INCLUDED" }
            );
        }

        if (hasElementOrSectionUpdate) {
            const restrictedEl = findRestrictedNewElement(
                existingStore,
                update,
                entitlements.effectivePlan
            );
            if (restrictedEl) {
                const requiredPlanLabel =
                    restrictedEl.requiredPlan === "business_growth"
                        ? "Business Growth"
                        : "Pro Storefront";
                throw new AppError(
                    403,
                    `${restrictedEl.name} requires the ${requiredPlanLabel} plan. Upgrade your plan to insert this element.`,
                    {
                        code: "ELEMENT_PLAN_RESTRICTED",
                        elementId: restrictedEl.id,
                        requiredPlan: restrictedEl.requiredPlan,
                    }
                );
            }
        }

        if (hasProductUpdate) {
            const existingCount = Array.isArray(existingStore.products?.items)
                ? existingStore.products.items.length
                : 0;
            const newCount = update.products.items.length;

            if (
                entitlements.maxProducts !== null &&
                newCount > entitlements.maxProducts &&
                newCount > existingCount
            ) {
                throw new AppError(
                    403,
                    `Your ${entitlements.planName} plan supports up to ${entitlements.maxProducts} products. Upgrade to add more products.`,
                    { code: "PLAN_PRODUCT_LIMIT_REACHED" }
                );
            }
        }
    }

    const updated = await StoreConfig.findOneAndUpdate(
        { _id: storeId },
        { $set: update },
        { new: true, runValidators: true }
    );

    if (!updated) {
        throw new AppError(404, "Store not found or access denied");
    }

    return toOwnerJSON(updated, access);
};

/**
 * Delete a store while preventing deletion of the user's last remaining store.
 */
const deleteStore = async (userId, id) => {
    if (!isValidId(id)) {
        throw new AppError(400, "Invalid store id");
    }

    const count = await StoreConfig.countDocuments({ userId });

    if (count <= 1) {
        throw new AppError(
            409,
            "You need at least one store. Create another before deleting this one."
        );
    }

    const deleted = await StoreConfig.findOneAndDelete({ _id: id, userId });

    if (!deleted) {
        throw new AppError(404, "Store not found");
    }

    if (deleted.isPrimary) {
        const nextStore = await StoreConfig.findOne({ userId }).sort({ createdAt: 1 });
        if (nextStore?._id) {
            await StoreConfig.findOneAndUpdate(
                { _id: nextStore._id, userId },
                { $set: { isPrimary: true } }
            );
        }
    }
};

/**
 * Mark one of the user's stores as their primary website for Dashboard Overview and Website Overview.
 */
const setPrimaryStore = async (userId, id) => {
    if (!isValidId(id)) {
        throw new AppError(400, "Invalid store id");
    }

    const target = await StoreConfig.findOne({ _id: id, userId });

    if (!target) {
        throw new AppError(404, "Store not found");
    }

    if (target.status === "suspended") {
        throw new AppError(403, "Suspended stores cannot be set as primary.");
    }

    if (typeof StoreConfig.updateMany === "function") {
        await StoreConfig.updateMany(
            { userId, _id: { $ne: target._id }, isPrimary: true },
            { $set: { isPrimary: false } }
        );
    } else {
        const primaries = await StoreConfig.find({ userId, isPrimary: true });
        for (const p of primaries) {
            if (String(p._id) !== String(target._id)) {
                await StoreConfig.findOneAndUpdate(
                    { _id: p._id, userId },
                    { $set: { isPrimary: false } }
                );
            }
        }
    }

    const updated = await StoreConfig.findOneAndUpdate(
        { _id: target._id, userId },
        { $set: { isPrimary: true } },
        { new: true }
    );

    return toOwnerJSON(updated || { ...target.toObject(), isPrimary: true });
};

/**
 * Duplicate a user's store content into a new unpublished copy without a slug.
 */
const duplicateStore = async (userId, id) => {
    if (!isValidId(id)) {
        throw new AppError(400, "Invalid store id");
    }

    const source = await StoreConfig.findOne({ _id: id, userId });

    if (!source) {
        throw new AppError(404, "Store not found");
    }

    const data = toOwnerJSON(source);

    const existingPrimary = await StoreConfig.findOne({ userId, isPrimary: true });

    const copy = await StoreConfig.create({
        userId,
        storeName: `${data.storeName} (copy)`.slice(0, 80),
        templateId: data.templateId,
        isPrimary: !existingPrimary,
        navbar: data.navbar,
        footer: data.footer,
        theme: data.theme,
        hero: data.hero,
        products: data.products,
        about: data.about,
        testimonials: data.testimonials,
        seo: data.seo,
        sectionsOrder: data.sectionsOrder,
        customSections: data.customSections,
        pages: data.pages,
    });

    return toOwnerJSON(copy);
};

/**
 * Check whether a sitename/slug is valid and unclaimed in MongoDB (StoreConfig + StoreDomain).
 */
const checkSlugAvailability = async ({ slug, storeId } = {}) => {
    const cleanSlug = String(slug || "").trim().toLowerCase();
    const problem = validateSlug(cleanSlug);
    if (problem) {
        return {
            available: false,
            valid: false,
            slug: cleanSlug,
            message: problem,
        };
    }

    const excludeFilter = isValidId(storeId) ? { _id: { $ne: storeId } } : {};
    const takenStore = await StoreConfig.findOne({
        slug: cleanSlug,
        ...excludeFilter,
    }).select("_id");

    if (takenStore) {
        return {
            available: false,
            valid: true,
            slug: cleanSlug,
            message: "That address is already taken by another website",
        };
    }

    const domainExcludeFilter = isValidId(storeId)
        ? { storeId: { $ne: storeId } }
        : {};
    const takenDomain = await StoreDomain.findOne({
        domain: `${cleanSlug}.tandavv.in`,
        ...domainExcludeFilter,
    }).select("_id");

    if (takenDomain) {
        return {
            available: false,
            valid: true,
            slug: cleanSlug,
            message: "That address is already taken by another store domain",
        };
    }

    return {
        available: true,
        valid: true,
        slug: cleanSlug,
        message: "This website address is available",
    };
};

/**
 * Publish or unpublish a store, validating or generating its public slug.
 */
const publishStore = async (userId, id, { published, slug } = {}) => {
    if (!isValidId(id)) {
        throw new AppError(400, "Invalid store id");
    }

    if (typeof published !== "boolean") {
        throw new AppError(400, "`published` must be true or false");
    }

    const access = await resolveConfigStoreAccess(id, userId);
    const store = access?.store || null;

    if (!store) {
        throw new AppError(404, "Store not found");
    }

    if (!access.isOwner && !(access.permissions || []).includes("website.edit")) {
        throw new AppError(403, "Missing permission: website.edit");
    }

    if (typeof slug === "string" && slug.trim()) {
        const cleanSlug = slug.trim().toLowerCase();
        const availability = await checkSlugAvailability({
            slug: cleanSlug,
            storeId: String(store._id),
        });

        if (!availability.valid) {
            throw new AppError(400, availability.message);
        }

        if (!availability.available) {
            throw new AppError(409, availability.message);
        }

        store.slug = availability.slug;
    }

    if (published) {
        if (!store.slug) {
            const base = slugify(store.storeName) || "store";
            const candidate = `${base}-${Math.random().toString(36).slice(2, 6)}`;

            store.slug = validateSlug(candidate)
                ? `store-${Math.random().toString(36).slice(2, 8)}`
                : candidate;
        }

        store.publishedAt = new Date();
    }

    store.published = published;

    try {
        await store.save();
    } catch (error) {
        if (error.code === 11000) {
            throw new AppError(409, "That address is already taken");
        }
        throw error;
    }

    if (published) {
        void submitStoreUrlsOnPublish(store);
    }

    return {
        message: published
            ? "Your store is live"
            : "Your store is no longer public",
        data: toOwnerJSON(store),
    };
};

/**
 * Export a user's store configuration as a formatted JSON string.
 */
const exportStoreData = async (userId, storeId) => {
    let storeData = null;

    if (storeId !== undefined) {
        if (!isValidId(storeId)) {
            throw new AppError(400, "Invalid store id");
        }

        storeData = await StoreConfig.findOne({ _id: storeId, userId });

        if (!storeData) {
            throw new AppError(404, "Store not found");
        }
    } else {
        storeData = await StoreConfig.findOne({ userId }).sort({ createdAt: 1 });

        if (!storeData) {
            throw new AppError(404, "No stores found to export");
        }
    }

    return {
        storeId: storeData._id,
        json: JSON.stringify(toOwnerJSON(storeData), null, 2),
    };
};

/**
 * Add a new page and corresponding navbar link to a store.
 */
const addOrUpdatePage = async (userId, storeId, { name, href, content } = {}) => {
    if (!storeId || !isValidId(storeId)) {
        throw new AppError(400, "A valid store ID is required");
    }

    const cleanName = typeof name === "string" ? name.trim().slice(0, 60) : "";

    if (!cleanName) {
        throw new AppError(400, "Page name is required");
    }

    const store = await StoreConfig.findOne({ _id: storeId, userId });

    if (!store) {
        throw new AppError(404, "Store not found");
    }

    const requestedHref =
        typeof href === "string" && href.trim()
            ? href.trim()
            : `/${slugify(cleanName)}`;

    if (
        !requestedHref.startsWith("/") ||
        requestedHref.startsWith("//") ||
        requestedHref.includes("?") ||
        requestedHref.includes("#")
    ) {
        throw new AppError(400, "Please provide a valid internal page URL");
    }

    const cleanHref =
        requestedHref === "/"
            ? "/"
            : `/${requestedHref.replace(/^\/+|\/+$/g, "").toLowerCase()}`;

    if (cleanHref === "/") {
        throw new AppError(400, "The homepage already exists");
    }

    const pages =
        Array.isArray(store.pages) && store.pages.length
            ? store.pages.map((page) =>
                  typeof page.toObject === "function" ? page.toObject() : page
              )
            : [buildLegacyHomePage(store.toObject())];

    if (pages.some((page) => page.slug === cleanHref)) {
        throw new AppError(409, "A page with this URL already exists");
    }

    let pageId = slugify(cleanName) || "page";

    if (!/^[a-z0-9][a-z0-9_-]{0,39}$/.test(pageId)) {
        pageId = "page";
    }

    const existingIds = new Set(pages.map((page) => page.id));
    let uniquePageId = pageId;
    let suffix = 2;

    while (existingIds.has(uniquePageId)) {
        uniquePageId = `${pageId.slice(0, 35)}-${suffix}`;
        suffix += 1;
    }

    const cleanContent = isPlainObject(content) ? sanitizeValue(content) : {};

    pages.push({
        id: uniquePageId,
        name: cleanName,
        slug: cleanHref,
        isHomePage: false,
        sections: [
            { id: "navbar", label: "Navbar" },
            { id: "hero", label: "Hero" },
            { id: "footer", label: "Footer" },
        ],
        content: cleanContent || {},
        custom: {},
        seo: {},
    });

    const currentNavbar = isPlainObject(store.navbar) ? { ...store.navbar } : {};
    const currentLinks = Array.isArray(currentNavbar.navLinks)
        ? [...currentNavbar.navLinks]
        : [];

    currentLinks.push({ name: cleanName, href: cleanHref });
    currentNavbar.navLinks = currentLinks;

    store.pages = pages;
    store.navbar = currentNavbar;

    store.markModified("pages");
    store.markModified("navbar");

    await store.save();

    return toOwnerJSON(store);
};

module.exports = {
    getAllStores,
    getConfig,
    createStore,
    updateConfig,
    deleteStore,
    duplicateStore,
    checkSlugAvailability,
    publishStore,
    exportStoreData,
    addOrUpdatePage,
    setPrimaryStore,
};
