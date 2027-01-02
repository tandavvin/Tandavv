// services/adminTemplateService.js

const mongoose = require("mongoose");
const crypto = require("node:crypto");
const Template = require("../models/Template");
const TemplateRevision = require("../models/TemplateRevision");
const TemplateAuditLog = require("../models/TemplateAuditLog");
const TemplatePurchase = require("../models/TemplatePurchase");
const StoreConfig = require("../models/StoreConfig");
const PlanConfig = require("../models/PlanConfig");
const {
    getPlansCatalog,
    loadPlanOverrides,
    setPlanOverrides,
    sanitizePlanPatch,
    sanitizeTemplatePlanOverrides,
} = require("../config/plans");
const { buildStoreUpdate, slugify } = require("../utils/sanitize");
const { AppError } = require("../utils/AppError");

const isValidId = (id) =>
    typeof id === "string" && mongoose.isValidObjectId(id);

const parsePositiveInt = (value, fallback, max = 100) => {
    const parsed = Number.parseInt(value, 10);
    if (!Number.isFinite(parsed) || parsed < 1) return fallback;
    return Math.min(parsed, max);
};

const VALID_STATUS_TRANSITIONS = {
    draft: new Set(["draft", "published", "unpublished", "archived"]),
    published: new Set(["published", "unpublished", "archived"]),
    unpublished: new Set(["unpublished", "published", "draft", "archived"]),
    archived: new Set(["archived", "draft", "unpublished"]),
};

const deriveTemplateStatus = (tpl) => {
    if (!tpl) return "draft";
    if (["draft", "published", "unpublished", "archived"].includes(tpl.status)) {
        return tpl.status;
    }
    if (tpl.isActive === false) return "archived";
    if (tpl.isPublished) return "published";
    return "unpublished";
};

const buildActorMeta = (actor = null) => ({
    actorId: actor?.id && mongoose.isValidObjectId(actor.id) ? actor.id : null,
    actorName: String(actor?.name || actor?.email || "Admin").trim().slice(0, 80) || "Admin",
    actorEmail: String(actor?.email || "").trim().slice(0, 120),
    actorRole: String(actor?.role || "").trim().slice(0, 40),
});

async function writeTemplateAuditLog({
    template,
    action,
    revisionNumber = null,
    actor = null,
    details = {},
}) {
    try {
        if (!template?._id) return null;
        const actorMeta = buildActorMeta(actor);
        return await TemplateAuditLog.create({
            templateId: template._id,
            templateSlug: template.slug || "",
            templateName: template.name || "",
            action,
            revisionNumber,
            ...actorMeta,
            details,
        });
    } catch {
        // Non-blocking audit helper fallback
        return null;
    }
}

async function getNextRevisionNumber(templateId) {
    const latest = await TemplateRevision.findOne({ templateId })
        .sort({ revisionNumber: -1 })
        .select("revisionNumber")
        .lean();
    return Number(latest?.revisionNumber || 0) + 1;
}

const SENSITIVE_CLONE_KEYS = new Set([
    "password",
    "token",
    "refreshToken",
    "secret",
    "apiKey",
    "authorization",
    "customers",
]);

function stripSensitiveKeys(node) {
    if (Array.isArray(node)) {
        return node.map((item) => stripSensitiveKeys(item));
    }
    if (node && typeof node === "object") {
        const out = {};
        for (const [k, v] of Object.entries(node)) {
            if (SENSITIVE_CLONE_KEYS.has(k)) continue;
            out[k] = stripSensitiveKeys(v);
        }
        return out;
    }
    return node;
}

function makeFreshId(prefix = "node") {
    const clean = String(prefix || "node")
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, "")
        .slice(0, 18) || "node";
    return `${clean}-${crypto.randomBytes(3).toString("hex")}`;
}

function regenerateElementTree(elements, idMap) {
    if (!Array.isArray(elements)) return [];
    return elements.map((el) => {
        if (!el || typeof el !== "object") return el;
        const oldId = el.id;
        const newId = oldId ? makeFreshId(el.kind || el.type || "el") : makeFreshId("el");
        if (oldId) idMap.set(oldId, newId);
        const cloned = { ...el, id: newId };
        if (Array.isArray(cloned.elements)) {
            cloned.elements = regenerateElementTree(cloned.elements, idMap);
        }
        if (Array.isArray(cloned.children)) {
            cloned.children = regenerateElementTree(cloned.children, idMap);
        }
        return cloned;
    });
}

function cloneTemplateConfigForDuplicate(rawConfig = {}, newStoreName = "") {
    const cloned = stripSensitiveKeys(
        JSON.parse(JSON.stringify(rawConfig && typeof rawConfig === "object" ? rawConfig : {}))
    );
    if (newStoreName) {
        cloned.storeName = String(newStoreName).trim().slice(0, 80);
    }

    const idMap = new Map();
    const coreIds = new Set(["navbar", "hero", "products", "about", "testimonials", "footer"]);

    if (cloned.navbar && Array.isArray(cloned.navbar.children)) {
        cloned.navbar.children = regenerateElementTree(cloned.navbar.children, idMap);
    }

    if (Array.isArray(cloned.sectionsOrder)) {
        const nextCustom = {};
        const oldCustom =
            cloned.customSections && typeof cloned.customSections === "object"
                ? cloned.customSections
                : {};
        cloned.sectionsOrder = cloned.sectionsOrder.map((sec) => {
            if (!sec || typeof sec !== "object") return sec;
            if (coreIds.has(sec.id)) return sec;
            const newSecId = makeFreshId(sec.type || "sec");
            idMap.set(sec.id, newSecId);
            if (oldCustom[sec.id]) {
                const secCopy = { ...oldCustom[sec.id] };
                if (Array.isArray(secCopy.elements)) {
                    secCopy.elements = regenerateElementTree(secCopy.elements, idMap);
                }
                if (secCopy.element && typeof secCopy.element === "object") {
                    secCopy.element = regenerateElementTree([secCopy.element], idMap)[0];
                }
                nextCustom[newSecId] = secCopy;
            }
            return { ...sec, id: newSecId };
        });
        cloned.customSections = nextCustom;
    }

    if (Array.isArray(cloned.pages)) {
        cloned.pages = cloned.pages.map((page) => {
            if (!page || typeof page !== "object") return page;
            const pageId = page.isHomePage || page.slug === "/" ? page.id || "home" : makeFreshId("page");
            const nextPageCustom = {};
            const oldPageCustom = page.custom && typeof page.custom === "object" ? page.custom : {};
            const nextSections = (page.sections || []).map((sec) => {
                if (!sec || typeof sec !== "object") return sec;
                if (coreIds.has(sec.id)) return sec;
                const newSecId = idMap.get(sec.id) || makeFreshId(sec.type || "sec");
                idMap.set(sec.id, newSecId);
                if (oldPageCustom[sec.id]) {
                    const secCopy = { ...oldPageCustom[sec.id] };
                    if (Array.isArray(secCopy.elements)) {
                        secCopy.elements = regenerateElementTree(secCopy.elements, idMap);
                    }
                    if (secCopy.element && typeof secCopy.element === "object") {
                        secCopy.element = regenerateElementTree([secCopy.element], idMap)[0];
                    }
                    nextPageCustom[newSecId] = secCopy;
                }
                return { ...sec, id: newSecId };
            });
            return {
                ...page,
                id: pageId,
                sections: nextSections,
                custom: nextPageCustom,
            };
        });
    }

    return buildStoreUpdate(cloned);
}

/**
 * List all templates for Super Admin / Sub Admin with filtering, sorting, stats, and lifecycle metadata.
 */
const getAllTemplates = async ({
    search = "",
    category = "all",
    pricing = "all",
    status = "all",
    sort = "updated_desc",
    page = 1,
    limit = 10,
} = {}) => {
    const currentPage = parsePositiveInt(page, 1, 10000);
    const perPage = parsePositiveInt(limit, 10, 100);
    const skip = (currentPage - 1) * perPage;

    const filter = {};

    const cleanCategory = String(category || "").trim();
    if (cleanCategory && cleanCategory.toLowerCase() !== "all") {
        const escaped = cleanCategory.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        filter.category = new RegExp(`^${escaped}$`, "i");
    }

    if (pricing === "free") {
        filter.isFree = true;
    } else if (pricing === "paid") {
        filter.isFree = false;
    }

    const normStatus = String(status || "all").trim().toLowerCase();
    if (normStatus === "published") {
        filter.isPublished = true;
        filter.isActive = true;
        filter.status = { $nin: ["draft", "unpublished", "archived"] };
    } else if (normStatus === "draft") {
        filter.status = "draft";
        filter.isActive = { $ne: false };
    } else if (normStatus === "unpublished") {
        filter.$or = [{ status: "unpublished" }, { isPublished: false, isActive: true, status: { $ne: "draft" } }];
    } else if (normStatus === "archived") {
        filter.$or = [{ status: "archived" }, { isActive: false }];
    }

    const cleanSearch = String(search || "").trim().slice(0, 100);
    if (cleanSearch) {
        const escaped = cleanSearch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = new RegExp(escaped, "i");
        const searchOr = [
            { name: regex },
            { slug: regex },
            { category: regex },
            { description: regex },
        ];
        if (filter.$or) {
            filter.$and = [{ $or: filter.$or }, { $or: searchOr }];
            delete filter.$or;
        } else {
            filter.$or = searchOr;
        }
    }

    const sortMap = {
        updated_desc: { updatedAt: -1, createdAt: -1 },
        newest: { createdAt: -1 },
        oldest: { createdAt: 1 },
        name_asc: { name: 1 },
    };
    const sortOption = sortMap[sort] || sortMap.updated_desc;

    const [
        templates,
        total,
        allCategories,
        totalCount,
        publishedCount,
        draftCount,
        archivedCount,
        freeCount,
        paidCount,
    ] = await Promise.all([
        Template.find(filter)
            .sort(sortOption)
            .skip(skip)
            .limit(perPage)
            .lean(),
        Template.countDocuments(filter),
        Template.distinct("category"),
        Template.countDocuments({}),
        Template.countDocuments({ isPublished: true, isActive: true }),
        Template.countDocuments({ status: "draft", isActive: { $ne: false } }),
        Template.countDocuments({ $or: [{ status: "archived" }, { isActive: false }] }),
        Template.countDocuments({ isFree: true }),
        Template.countDocuments({ isFree: false }),
    ]);

    const enrichedTemplates = templates.map((tpl) => ({
        ...tpl,
        status: deriveTemplateStatus(tpl),
        draftRevision: Number(tpl.draftRevision || 1),
        publishedRevision: tpl.publishedRevision ?? (tpl.isPublished ? 1 : null),
        plans: Object.values(getPlansCatalog(tpl.planOverrides)),
    }));

    return {
        data: enrichedTemplates,
        defaultPlans: Object.values(getPlansCatalog()),
        categories: allCategories.filter(Boolean).sort(),
        statistics: {
            total: totalCount,
            published: publishedCount,
            draft: draftCount,
            archived: archivedCount,
            unpublished: Math.max(0, totalCount - publishedCount - archivedCount),
            free: freeCount,
            paid: paidCount,
        },
        pagination: {
            total,
            page: currentPage,
            limit: perPage,
            totalPages: Math.ceil(total / perPage),
        },
    };
};

/**
 * Get a single template with separated draftConfig/published config, revisions count, and store usage.
 */
const getTemplateDetails = async (templateId) => {
    if (!isValidId(templateId)) {
        throw new AppError(400, "Invalid template ID.");
    }

    const template = await Template.findById(templateId).lean();
    if (!template) {
        throw new AppError(404, "Template not found.");
    }

    const [purchaseCount, storeCount, revisionCount, auditCount] = await Promise.all([
        TemplatePurchase.countDocuments({
            templateId: template._id,
            status: "completed",
        }),
        StoreConfig.countDocuments({ templateId: template.slug }),
        TemplateRevision.countDocuments({ templateId: template._id }),
        TemplateAuditLog.countDocuments({ templateId: template._id }),
    ]);

    const effectiveDraft =
        template.draftConfig && typeof template.draftConfig === "object"
            ? template.draftConfig
            : template.templateConfig || {};

    return {
        ...template,
        status: deriveTemplateStatus(template),
        draftRevision: Number(template.draftRevision || 1),
        publishedRevision: template.publishedRevision ?? (template.isPublished ? 1 : null),
        draftConfig: effectiveDraft,
        publishedConfig: template.isPublished ? template.templateConfig || {} : null,
        plans: Object.values(getPlansCatalog(template.planOverrides)),
        purchaseCount,
        storeCount,
        revisionCount,
        auditCount,
    };
};

/**
 * Create a new marketplace template cleanly separating draftConfig from published templateConfig.
 */
const createTemplate = async (payload = {}, actor = null) => {
    const name = String(payload.name || "").trim().slice(0, 100);
    const category = String(payload.category || "").trim();

    if (!name || !category) {
        throw new AppError(400, "Template name and category are required.");
    }

    const rawSlug = payload.slug ? String(payload.slug) : name;
    const cleanSlug = slugify(rawSlug);
    if (!cleanSlug) {
        throw new AppError(400, "A valid template slug is required.");
    }

    const existing = await Template.findOne({ slug: cleanSlug }).select("_id");
    if (existing) {
        throw new AppError(409, "A template with this slug already exists.");
    }

    const pricePaise = Math.max(0, Math.round(Number(payload.price || 0)));
    const isFree =
        payload.isFree !== undefined ? Boolean(payload.isFree) : pricePaise === 0;
    const finalPrice = isFree ? 0 : pricePaise;

    const features = Array.isArray(payload.features)
        ? payload.features
              .map((f) => String(f || "").trim())
              .filter(Boolean)
              .slice(0, 20)
        : [];

    const initialConfig =
        payload.templateConfig && typeof payload.templateConfig === "object"
            ? buildStoreUpdate(payload.templateConfig)
            : {};

    const publishOnCreate = payload.isPublished !== undefined ? Boolean(payload.isPublished) : true;
    const isActive = payload.isActive !== undefined ? Boolean(payload.isActive) : true;
    const initialStatus = !isActive ? "archived" : publishOnCreate ? "published" : "draft";
    const actorMeta = buildActorMeta(actor);
    const now = new Date();

    const created = await Template.create({
        name,
        slug: cleanSlug,
        category,
        description: String(payload.description || "").trim().slice(0, 1000),
        thumbnail: String(payload.thumbnail || "").trim(),
        previewUrl: String(payload.previewUrl || "").trim(),
        features,
        price: finalPrice,
        currency: "INR",
        isFree: finalPrice === 0,
        isPublished: initialStatus === "published",
        isActive,
        status: initialStatus,
        version: String(payload.version || "1.0.0").trim() || "1.0.0",
        draftConfig: initialConfig,
        // Never leak unpublished draft into templateConfig unless created directly as published
        templateConfig: initialStatus === "published" ? initialConfig : {},
        draftRevision: 1,
        publishedRevision: initialStatus === "published" ? 1 : null,
        publishedAt: initialStatus === "published" ? now : null,
        createdBy: actorMeta.actorId,
        updatedBy: actorMeta.actorId,
        publishedBy: initialStatus === "published" ? actorMeta.actorId : null,
        planOverrides:
            payload.planOverrides && typeof payload.planOverrides === "object"
                ? sanitizeTemplatePlanOverrides(payload.planOverrides, {})
                : {},
    });

    await TemplateRevision.create({
        templateId: created._id,
        revisionNumber: 1,
        versionLabel: created.version,
        kind: initialStatus === "published" ? "published" : "snapshot",
        statusAtCreation: initialStatus,
        summary: initialStatus === "published" ? "Initial published revision" : "Initial draft",
        isImmutable: initialStatus === "published",
        config: initialConfig,
        metadataSnapshot: {
            name: created.name,
            description: created.description,
            category: created.category,
            thumbnail: created.thumbnail,
        },
        authorId: actorMeta.actorId,
        authorName: actorMeta.actorName,
        authorEmail: actorMeta.actorEmail,
    });

    await writeTemplateAuditLog({
        template: created,
        action: "template_created",
        revisionNumber: 1,
        actor,
        details: { status: initialStatus },
    });

    return {
        ...(created.toObject ? created.toObject() : created),
        status: initialStatus,
    };
};

/**
 * Atomically save a draft revision with optimistic concurrency check (`expectedRevision`).
 * Never overwrites the live published `templateConfig`.
 */
const saveTemplateDraft = async (templateId, payload = {}, actor = null) => {
    if (!isValidId(templateId)) {
        throw new AppError(400, "Invalid template ID.");
    }

    const existing = await Template.findById(templateId);
    if (!existing) {
        throw new AppError(404, "Template not found.");
    }

    const currentStatus = deriveTemplateStatus(existing);
    if (currentStatus === "archived") {
        throw new AppError(409, "Archived templates cannot be edited. Restore from archive first.");
    }

    const expectedRev =
        payload.expectedRevision !== undefined && payload.expectedRevision !== null
            ? Number(payload.expectedRevision)
            : null;
    const currentRev = Number(existing.draftRevision || 1);

    if (expectedRev !== null && Number.isFinite(expectedRev) && expectedRev !== currentRev) {
        throw new AppError(
            409,
            `Concurrent edit detected: server is on draft revision ${currentRev}, but request expected revision ${expectedRev}.`
        );
    }

    const setPatch = {};
    const actorMeta = buildActorMeta(actor);
    if (actorMeta.actorId) setPatch.updatedBy = actorMeta.actorId;

    if (payload.name !== undefined) {
        const cleanName = String(payload.name || "").trim().slice(0, 100);
        if (!cleanName) throw new AppError(400, "Template name cannot be empty.");
        setPatch.name = cleanName;
    }
    if (payload.category !== undefined) {
        const cleanCat = String(payload.category || "").trim();
        if (!cleanCat) throw new AppError(400, "Category cannot be empty.");
        setPatch.category = cleanCat;
    }
    if (payload.description !== undefined) {
        setPatch.description = String(payload.description || "").trim().slice(0, 1000);
    }
    if (payload.thumbnail !== undefined) {
        setPatch.thumbnail = String(payload.thumbnail || "").trim();
    }
    if (payload.version !== undefined) {
        const v = String(payload.version || "").trim();
        if (v) setPatch.version = v;
    }

    const incomingConfig = payload.draftConfig || payload.templateConfig;
    let sanitizedDraft = null;
    if (incomingConfig && typeof incomingConfig === "object") {
        sanitizedDraft = buildStoreUpdate(incomingConfig);
        setPatch.draftConfig = sanitizedDraft;
    }

    const atomicFilter = { _id: templateId };
    if (expectedRev !== null && Number.isFinite(expectedRev)) {
        atomicFilter.draftRevision = expectedRev;
    }

    const updated = await Template.findOneAndUpdate(
        atomicFilter,
        {
            $set: setPatch,
            $inc: { draftRevision: 1 },
        },
        { new: true }
    );

    if (!updated) {
        throw new AppError(
            409,
            "Draft save conflict: a newer revision was saved concurrently. Reload the latest draft."
        );
    }

    const nextRev = Number(updated.draftRevision || currentRev + 1);
    const shouldCreateSnapshot = Boolean(payload.createSnapshot);

    if (shouldCreateSnapshot) {
        const revNum = await getNextRevisionNumber(templateId);
        await TemplateRevision.create({
            templateId: updated._id,
            revisionNumber: revNum,
            versionLabel: updated.version || "1.0.0",
            kind: "snapshot",
            statusAtCreation: deriveTemplateStatus(updated),
            summary: String(payload.summary || `Saved checkpoint v${revNum}`).trim().slice(0, 300),
            isImmutable: false,
            config:
                sanitizedDraft ||
                updated.draftConfig ||
                updated.templateConfig ||
                {},
            metadataSnapshot: {
                name: updated.name,
                description: updated.description,
                category: updated.category,
                thumbnail: updated.thumbnail,
            },
            authorId: actorMeta.actorId,
            authorName: actorMeta.actorName,
            authorEmail: actorMeta.actorEmail,
        });

        await writeTemplateAuditLog({
            template: updated,
            action: "version_created",
            revisionNumber: revNum,
            actor,
            details: { draftRevision: nextRev, summary: payload.summary || "" },
        });
    } else if (!payload.isAutosave) {
        await writeTemplateAuditLog({
            template: updated,
            action: "draft_saved",
            revisionNumber: nextRev,
            actor,
            details: { draftRevision: nextRev },
        });
    }

    const obj = updated.toObject ? updated.toObject() : updated;
    return {
        ...obj,
        status: deriveTemplateStatus(obj),
        draftRevision: nextRev,
        plans: Object.values(getPlansCatalog(obj.planOverrides)),
    };
};

/**
 * Update an existing template (preserves published templateConfig when saving Studio drafts).
 */
const updateTemplate = async (templateId, payload = {}, actor = null) => {
    if (!isValidId(templateId)) {
        throw new AppError(400, "Invalid template ID.");
    }

    const template = await Template.findById(templateId);
    if (!template) {
        throw new AppError(404, "Template not found.");
    }

    // If expectedRevision is provided or draftConfig passed, use optimistic concurrency draft save
    if (payload.expectedRevision !== undefined || payload.draftConfig !== undefined || payload.isAutosave) {
        return saveTemplateDraft(templateId, payload, actor);
    }

    const previousName = template.name;
    const actorMeta = buildActorMeta(actor);
    if (actorMeta.actorId) template.updatedBy = actorMeta.actorId;

    if (payload.name !== undefined) {
        const cleanName = String(payload.name || "").trim().slice(0, 100);
        if (!cleanName) {
            throw new AppError(400, "Template name cannot be empty.");
        }
        template.name = cleanName;
    }

    if (payload.category !== undefined) {
        const cleanCat = String(payload.category || "").trim();
        if (!cleanCat) {
            throw new AppError(400, "Category cannot be empty.");
        }
        template.category = cleanCat;
    }

    if (payload.description !== undefined) {
        template.description = String(payload.description || "").trim().slice(0, 1000);
    }

    if (payload.thumbnail !== undefined) {
        template.thumbnail = String(payload.thumbnail || "").trim();
    }

    if (payload.previewUrl !== undefined) {
        template.previewUrl = String(payload.previewUrl || "").trim();
    }

    if (Array.isArray(payload.features)) {
        template.features = payload.features
            .map((f) => String(f || "").trim())
            .filter(Boolean)
            .slice(0, 20);
    }

    if (payload.price !== undefined || payload.isFree !== undefined) {
        const rawPrice =
            payload.price !== undefined ? Number(payload.price) : template.price;
        const cleanPrice = Math.max(0, Math.round(Number.isFinite(rawPrice) ? rawPrice : 0));
        const nextIsFree =
            payload.isFree !== undefined ? Boolean(payload.isFree) : cleanPrice === 0;
        template.price = nextIsFree ? 0 : cleanPrice;
        template.isFree = template.price === 0;
    }

    if (payload.version !== undefined) {
        template.version = String(payload.version || "").trim() || template.version;
    }

    if (payload.templateConfig && typeof payload.templateConfig === "object") {
        const sanitized = buildStoreUpdate(payload.templateConfig);
        template.draftConfig = sanitized;
        template.draftRevision = Number(template.draftRevision || 1) + 1;
        template.markModified("draftConfig");
        // Only write templateConfig on non-published legacy calls if explicitly requested
        if (deriveTemplateStatus(template) !== "published" && payload.publishImmediately) {
            template.templateConfig = sanitized;
            template.markModified("templateConfig");
        }
    }

    if (payload.planOverrides && typeof payload.planOverrides === "object") {
        template.planOverrides = sanitizeTemplatePlanOverrides(
            payload.planOverrides,
            template.planOverrides || {}
        );
        template.markModified("planOverrides");
    }

    await template.save();

    if (payload.name && payload.name !== previousName) {
        await writeTemplateAuditLog({
            template,
            action: "template_renamed",
            revisionNumber: template.draftRevision,
            actor,
            details: { from: previousName, to: template.name },
        });
    } else if (payload.templateConfig) {
        await writeTemplateAuditLog({
            template,
            action: "draft_saved",
            revisionNumber: template.draftRevision,
            actor,
        });
    } else {
        await writeTemplateAuditLog({
            template,
            action: "metadata_updated",
            revisionNumber: template.draftRevision,
            actor,
        });
    }

    return {
        ...(template.toObject ? template.toObject() : template),
        status: deriveTemplateStatus(template),
        plans: Object.values(getPlansCatalog(template.planOverrides)),
    };
};

/**
 * Explicitly create a named version checkpoint from the current draft.
 */
const createTemplateVersion = async (templateId, { summary = "", versionLabel = "" } = {}, actor = null) => {
    if (!isValidId(templateId)) {
        throw new AppError(400, "Invalid template ID.");
    }

    const template = await Template.findById(templateId);
    if (!template) {
        throw new AppError(404, "Template not found.");
    }

    const actorMeta = buildActorMeta(actor);
    const revNum = await getNextRevisionNumber(templateId);
    const snapshot = buildStoreUpdate(template.draftConfig || template.templateConfig || {});

    const rev = await TemplateRevision.create({
        templateId: template._id,
        revisionNumber: revNum,
        versionLabel: String(versionLabel || template.version || "1.0.0").trim(),
        kind: "snapshot",
        statusAtCreation: deriveTemplateStatus(template),
        summary: String(summary || `Version snapshot #${revNum}`).trim().slice(0, 300),
        isImmutable: false,
        config: snapshot,
        metadataSnapshot: {
            name: template.name,
            description: template.description,
            category: template.category,
            thumbnail: template.thumbnail,
        },
        authorId: actorMeta.actorId,
        authorName: actorMeta.actorName,
        authorEmail: actorMeta.actorEmail,
    });

    await writeTemplateAuditLog({
        template,
        action: "version_created",
        revisionNumber: revNum,
        actor,
        details: { summary: rev.summary },
    });

    return rev;
};

/**
 * List chronological revision history for a template (admin-only).
 */
const listTemplateVersions = async (templateId) => {
    if (!isValidId(templateId)) {
        throw new AppError(400, "Invalid template ID.");
    }

    const template = await Template.findById(templateId)
        .select("_id name slug version status draftRevision publishedRevision publishedAt")
        .lean();
    if (!template) {
        throw new AppError(404, "Template not found.");
    }

    const revisions = await TemplateRevision.find({ templateId })
        .sort({ revisionNumber: -1 })
        .lean();

    return {
        template: {
            ...template,
            status: deriveTemplateStatus(template),
        },
        revisions,
    };
};

const getTemplateVersion = async (templateId, revisionNumber) => {
    if (!isValidId(templateId)) {
        throw new AppError(400, "Invalid template ID.");
    }
    const revNum = Number.parseInt(revisionNumber, 10);
    if (!Number.isFinite(revNum) || revNum < 1) {
        throw new AppError(400, "Valid revision number is required.");
    }

    const revision = await TemplateRevision.findOne({
        templateId,
        revisionNumber: revNum,
    }).lean();
    if (!revision) {
        throw new AppError(404, "Template revision not found.");
    }
    return revision;
};

/**
 * Restore any historical version into a NEW draft revision without modifying existing published revisions.
 */
const restoreTemplateVersion = async (templateId, revisionNumber, actor = null) => {
    if (!isValidId(templateId)) {
        throw new AppError(400, "Invalid template ID.");
    }
    const revNum = Number.parseInt(revisionNumber, 10);
    if (!Number.isFinite(revNum) || revNum < 1) {
        throw new AppError(400, "Valid revision number is required.");
    }

    const [template, sourceRevision] = await Promise.all([
        Template.findById(templateId),
        TemplateRevision.findOne({ templateId, revisionNumber: revNum }).lean(),
    ]);

    if (!template) {
        throw new AppError(404, "Template not found.");
    }
    if (!sourceRevision) {
        throw new AppError(404, `Revision #${revNum} not found.`);
    }

    if (deriveTemplateStatus(template) === "archived") {
        throw new AppError(409, "Restore the template from Archive before restoring a historical revision.");
    }

    const restoredConfig = buildStoreUpdate(
        JSON.parse(JSON.stringify(sourceRevision.config || {}))
    );
    const actorMeta = buildActorMeta(actor);
    const nextHistoryRev = await getNextRevisionNumber(templateId);

    const updated = await Template.findOneAndUpdate(
        { _id: templateId },
        {
            $set: {
                draftConfig: restoredConfig,
                ...(actorMeta.actorId ? { updatedBy: actorMeta.actorId } : {}),
            },
            $inc: { draftRevision: 1 },
        },
        { new: true }
    );

    const newRevisionRecord = await TemplateRevision.create({
        templateId: template._id,
        revisionNumber: nextHistoryRev,
        versionLabel: sourceRevision.versionLabel || template.version || "1.0.0",
        kind: "restore",
        statusAtCreation: deriveTemplateStatus(updated),
        summary: `Restored draft from Revision #${revNum}`,
        isImmutable: false,
        config: restoredConfig,
        metadataSnapshot: {
            name: updated.name,
            description: updated.description,
            category: updated.category,
            thumbnail: updated.thumbnail,
        },
        authorId: actorMeta.actorId,
        authorName: actorMeta.actorName,
        authorEmail: actorMeta.actorEmail,
    });

    await writeTemplateAuditLog({
        template: updated,
        action: "version_restored",
        revisionNumber: nextHistoryRev,
        actor,
        details: { restoredFromRevision: revNum },
    });

    return {
        template: {
            ...(updated.toObject ? updated.toObject() : updated),
            status: deriveTemplateStatus(updated),
            draftConfig: restoredConfig,
        },
        restoredRevision: newRevisionRecord,
    };
};

/**
 * Validate backend structural rules and atomically publish the current draft as an immutable published revision.
 * On any error, the previous published revision and `templateConfig` remain untouched.
 */
const publishTemplate = async (
    templateId,
    { expectedRevision, versionLabel = "", summary = "" } = {},
    actor = null
) => {
    if (!isValidId(templateId)) {
        throw new AppError(400, "Invalid template ID.");
    }

    const template = await Template.findById(templateId);
    if (!template) {
        throw new AppError(404, "Template not found.");
    }

    const currentStatus = deriveTemplateStatus(template);
    if (!VALID_STATUS_TRANSITIONS[currentStatus]?.has("published")) {
        throw new AppError(
            409,
            `Cannot publish a template in "${currentStatus}" status. Restore it to draft first.`
        );
    }

    const currentDraftRev = Number(template.draftRevision || 1);
    if (expectedRevision !== undefined && expectedRevision !== null && Number(expectedRevision) !== currentDraftRev) {
        throw new AppError(
            409,
            `Cannot publish stale draft revision ${expectedRevision}; latest draft is revision ${currentDraftRev}.`
        );
    }

    const rawDraft =
        template.draftConfig && typeof template.draftConfig === "object"
            ? template.draftConfig
            : template.templateConfig || {};

    if (Array.isArray(rawDraft.pages)) {
        if (rawDraft.pages.length === 0) {
            throw new AppError(400, "Validation failed: Template must contain at least one page.");
        }
        const hasHome = rawDraft.pages.some((p) => p?.isHomePage || p?.slug === "/");
        if (!hasHome) {
            throw new AppError(400, "Validation failed: One Home page with slug '/' is required.");
        }
    }

    const publishedSnapshot = buildStoreUpdate(JSON.parse(JSON.stringify(rawDraft)));
    const actorMeta = buildActorMeta(actor);
    const nextRevNumber = await getNextRevisionNumber(templateId);
    const nextVersion = String(versionLabel || template.version || "1.0.0").trim() || "1.0.0";
    const now = new Date();

    let createdRevision = null;
    try {
        createdRevision = await TemplateRevision.create({
            templateId: template._id,
            revisionNumber: nextRevNumber,
            versionLabel: nextVersion,
            kind: "published",
            statusAtCreation: "published",
            summary: String(summary || `Published revision #${nextRevNumber}`).trim().slice(0, 300),
            isImmutable: true,
            config: publishedSnapshot,
            metadataSnapshot: {
                name: template.name,
                description: template.description,
                category: template.category,
                thumbnail: template.thumbnail,
            },
            authorId: actorMeta.actorId,
            authorName: actorMeta.actorName,
            authorEmail: actorMeta.actorEmail,
        });

        const atomicFilter = { _id: templateId };
        if (expectedRevision !== undefined && expectedRevision !== null) {
            atomicFilter.draftRevision = Number(expectedRevision);
        }

        const updated = await Template.findOneAndUpdate(
            atomicFilter,
            {
                $set: {
                    templateConfig: publishedSnapshot,
                    draftConfig: publishedSnapshot,
                    publishedRevision: nextRevNumber,
                    publishedAt: now,
                    archivedAt: null,
                    status: "published",
                    isPublished: true,
                    isActive: true,
                    version: nextVersion,
                    ...(actorMeta.actorId ? { publishedBy: actorMeta.actorId, updatedBy: actorMeta.actorId } : {}),
                },
                $inc: { draftRevision: 1 },
            },
            { new: true }
        );

        if (!updated) {
            throw new AppError(409, "Publish conflict: draft changed concurrently before publish completed.");
        }

        await writeTemplateAuditLog({
            template: updated,
            action: "template_published",
            revisionNumber: nextRevNumber,
            actor,
            details: { versionLabel: nextVersion, summary: createdRevision.summary },
        });

        const obj = updated.toObject ? updated.toObject() : updated;
        return {
            template: {
                ...obj,
                status: "published",
                plans: Object.values(getPlansCatalog(obj.planOverrides)),
            },
            revision: createdRevision,
        };
    } catch (err) {
        // Compensating rollback ensures an incomplete publish never leaves an orphan published revision
        if (createdRevision?._id && typeof TemplateRevision.deleteOne === "function") {
            await TemplateRevision.deleteOne({ _id: createdRevision._id }).catch(() => {});
        }
        throw err;
    }
};

/**
 * Unpublish a live template from public availability while preserving historical published revisions.
 */
const unpublishTemplate = async (templateId, actor = null) => {
    if (!isValidId(templateId)) {
        throw new AppError(400, "Invalid template ID.");
    }

    const template = await Template.findById(templateId);
    if (!template) {
        throw new AppError(404, "Template not found.");
    }

    const currentStatus = deriveTemplateStatus(template);
    if (!VALID_STATUS_TRANSITIONS[currentStatus]?.has("unpublished")) {
        throw new AppError(409, `Cannot unpublish template in "${currentStatus}" status.`);
    }

    template.status = "unpublished";
    template.isPublished = false;
    template.isActive = true;
    const actorMeta = buildActorMeta(actor);
    if (actorMeta.actorId) template.updatedBy = actorMeta.actorId;

    await template.save();

    await writeTemplateAuditLog({
        template,
        action: "template_unpublished",
        revisionNumber: template.publishedRevision || template.draftRevision,
        actor,
    });

    return {
        ...(template.toObject ? template.toObject() : template),
        status: "unpublished",
    };
};

const archiveTemplate = async (templateId, actor = null) => {
    if (!isValidId(templateId)) {
        throw new AppError(400, "Invalid template ID.");
    }

    const template = await Template.findById(templateId);
    if (!template) {
        throw new AppError(404, "Template not found.");
    }

    template.status = "archived";
    template.isPublished = false;
    template.isActive = false;
    template.archivedAt = new Date();
    const actorMeta = buildActorMeta(actor);
    if (actorMeta.actorId) template.updatedBy = actorMeta.actorId;

    await template.save();

    await writeTemplateAuditLog({
        template,
        action: "template_archived",
        revisionNumber: template.draftRevision,
        actor,
    });

    return {
        ...(template.toObject ? template.toObject() : template),
        status: "archived",
    };
};

const restoreArchivedTemplate = async (templateId, actor = null) => {
    if (!isValidId(templateId)) {
        throw new AppError(400, "Invalid template ID.");
    }

    const template = await Template.findById(templateId);
    if (!template) {
        throw new AppError(404, "Template not found.");
    }

    template.status = "draft";
    template.isPublished = false;
    template.isActive = true;
    template.archivedAt = null;
    const actorMeta = buildActorMeta(actor);
    if (actorMeta.actorId) template.updatedBy = actorMeta.actorId;

    await template.save();

    await writeTemplateAuditLog({
        template,
        action: "template_restored_archive",
        revisionNumber: template.draftRevision,
        actor,
    });

    return {
        ...(template.toObject ? template.toObject() : template),
        status: "draft",
    };
};

/**
 * Duplicate a template with fresh slug, regenerated node IDs, and zero private credentials or tenant data.
 */
const duplicateTemplate = async (templateId, { name = "", slug = "" } = {}, actor = null) => {
    if (!isValidId(templateId)) {
        throw new AppError(400, "Invalid template ID.");
    }

    const source = await Template.findById(templateId).lean();
    if (!source) {
        throw new AppError(404, "Source template not found.");
    }

    const nextName = String(name || `${source.name} Copy`).trim().slice(0, 100);
    const baseSlug = slugify(slug || nextName) || `${source.slug}-copy`;
    let candidateSlug = baseSlug;
    let suffix = 2;
    while (await Template.findOne({ slug: candidateSlug }).select("_id").lean()) {
        candidateSlug = `${baseSlug.slice(0, 34)}-${suffix}`;
        suffix += 1;
    }

    const sourceConfig =
        source.draftConfig && typeof source.draftConfig === "object"
            ? source.draftConfig
            : source.templateConfig || {};
    const clonedConfig = cloneTemplateConfigForDuplicate(sourceConfig, nextName);
    const actorMeta = buildActorMeta(actor);

    const duplicated = await Template.create({
        name: nextName,
        slug: candidateSlug,
        category: source.category,
        description: source.description || "",
        thumbnail: source.thumbnail || "",
        previewUrl: "",
        features: Array.isArray(source.features) ? [...source.features] : [],
        price: Number(source.price || 0),
        currency: source.currency || "INR",
        isFree: Boolean(source.isFree),
        isPublished: false,
        isActive: true,
        status: "draft",
        version: "1.0.0",
        draftConfig: clonedConfig,
        templateConfig: {},
        draftRevision: 1,
        publishedRevision: null,
        publishedAt: null,
        createdBy: actorMeta.actorId,
        updatedBy: actorMeta.actorId,
        publishedBy: null,
        planOverrides: source.planOverrides ? { ...source.planOverrides } : {},
    });

    await TemplateRevision.create({
        templateId: duplicated._id,
        revisionNumber: 1,
        versionLabel: "1.0.0",
        kind: "snapshot",
        statusAtCreation: "draft",
        summary: `Duplicated from "${source.name}"`,
        isImmutable: false,
        config: clonedConfig,
        metadataSnapshot: {
            name: duplicated.name,
            description: duplicated.description,
            category: duplicated.category,
            thumbnail: duplicated.thumbnail,
        },
        authorId: actorMeta.actorId,
        authorName: actorMeta.actorName,
        authorEmail: actorMeta.actorEmail,
    });

    await writeTemplateAuditLog({
        template: duplicated,
        action: "template_duplicated",
        revisionNumber: 1,
        actor,
        details: { sourceTemplateId: source._id, sourceSlug: source.slug },
    });

    return {
        ...(duplicated.toObject ? duplicated.toObject() : duplicated),
        status: "draft",
    };
};

/**
 * Admin-protected draft/revision preview without exposing unpublished drafts publicly.
 */
const getAdminTemplatePreview = async (templateId, { revision = null } = {}) => {
    if (!isValidId(templateId)) {
        throw new AppError(400, "Invalid template ID.");
    }

    const template = await Template.findById(templateId).lean();
    if (!template) {
        throw new AppError(404, "Template not found.");
    }

    let previewConfig =
        template.draftConfig && typeof template.draftConfig === "object"
            ? template.draftConfig
            : template.templateConfig || {};
    let resolvedRevision = Number(template.draftRevision || 1);

    if (revision !== null && revision !== undefined && String(revision).trim() !== "") {
        const revNum = Number.parseInt(revision, 10);
        const revDoc = await TemplateRevision.findOne({
            templateId,
            revisionNumber: revNum,
        }).lean();
        if (!revDoc) {
            throw new AppError(404, `Revision #${revNum} not found.`);
        }
        previewConfig = revDoc.config || {};
        resolvedRevision = revDoc.revisionNumber;
    }

    return {
        templateId: template._id,
        name: template.name,
        slug: template.slug,
        category: template.category,
        status: deriveTemplateStatus(template),
        revisionNumber: resolvedRevision,
        templateConfig: previewConfig,
    };
};

const getTemplateAuditLogs = async (templateId, { page = 1, limit = 50 } = {}) => {
    if (!isValidId(templateId)) {
        throw new AppError(400, "Invalid template ID.");
    }

    const currentPage = parsePositiveInt(page, 1, 1000);
    const perPage = parsePositiveInt(limit, 50, 100);
    const skip = (currentPage - 1) * perPage;

    const [logs, total] = await Promise.all([
        TemplateAuditLog.find({ templateId })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(perPage)
            .lean(),
        TemplateAuditLog.countDocuments({ templateId }),
    ]);

    return {
        logs,
        pagination: {
            total,
            page: currentPage,
            limit: perPage,
            totalPages: Math.ceil(total / perPage),
        },
    };
};

/**
 * Update per-template plan configurations (pricing, expiry, license, storefront, GST, SEO, domain).
 */
const updateTemplatePlans = async (templateId, payload = {}) => {
    if (!isValidId(templateId)) {
        throw new AppError(400, "Invalid template ID.");
    }

    const template = await Template.findById(templateId);
    if (!template) {
        throw new AppError(404, "Template not found.");
    }

    if (payload.reset === true) {
        template.planOverrides = {};
    } else {
        const rawOverrides =
            payload.planOverrides && typeof payload.planOverrides === "object"
                ? payload.planOverrides
                : payload;

        template.planOverrides = sanitizeTemplatePlanOverrides(
            rawOverrides,
            template.planOverrides || {}
        );
    }

    template.markModified("planOverrides");
    await template.save();

    return {
        ...(template.toObject ? template.toObject() : template),
        plans: Object.values(getPlansCatalog(template.planOverrides)),
    };
};

/**
 * Legacy status toggle routed through clean lifecycle state transitions.
 */
const updateTemplateStatus = async (templateId, { isPublished, isActive } = {}, actor = null) => {
    if (isActive === false) {
        return archiveTemplate(templateId, actor);
    }
    if (isPublished === true) {
        const res = await publishTemplate(templateId, {}, actor);
        return res.template;
    }
    if (isPublished === false) {
        return unpublishTemplate(templateId, actor);
    }
    return getTemplateDetails(templateId);
};

/**
 * Delete a template if it has no completed purchase records.
 */
const deleteTemplate = async (templateId) => {
    if (!isValidId(templateId)) {
        throw new AppError(400, "Invalid template ID.");
    }

    const template = await Template.findById(templateId);
    if (!template) {
        throw new AppError(404, "Template not found.");
    }

    const purchaseCount = await TemplatePurchase.countDocuments({
        templateId: template._id,
    });

    if (purchaseCount > 0) {
        throw new AppError(
            409,
            "This template has existing purchases and cannot be deleted. Unpublish or archive it instead."
        );
    }

    await Promise.all([
        Template.deleteOne({ _id: template._id }),
        TemplateRevision.deleteMany({ templateId: template._id }),
        TemplateAuditLog.deleteMany({ templateId: template._id }),
    ]);
};

/**
 * Retrieve all subscription plans with live pricing (paise) and expiry durations (days).
 */
const getAllPlans = async () => {
    await loadPlanOverrides();
    return Object.values(getPlansCatalog());
};

/**
 * Super Admin: update plan pricing and expiry durations for any plan (starter, pro, business_growth).
 */
const updatePlanConfig = async (planId, payload = {}, adminUserId = null) => {
    const normalizedPlanId = String(planId || "").trim().toLowerCase();
    const catalog = getPlansCatalog();
    const currentPlan = catalog[normalizedPlanId];

    if (!currentPlan) {
        throw new AppError(400, "Invalid plan ID. Must be starter, pro, or business_growth.");
    }

    const sanitized = sanitizePlanPatch(payload, currentPlan);

    await PlanConfig.findOneAndUpdate(
        { planId: normalizedPlanId },
        {
            $set: {
                planId: normalizedPlanId,
                ...sanitized,
                ...(adminUserId ? { updatedBy: adminUserId } : {}),
            },
        },
        { upsert: true, new: true, runValidators: true }
    );

    const allDocs = await PlanConfig.find({}).lean();
    setPlanOverrides(allDocs);

    return getPlansCatalog()[normalizedPlanId];
};

module.exports = {
    VALID_STATUS_TRANSITIONS,
    deriveTemplateStatus,
    cloneTemplateConfigForDuplicate,
    getAllTemplates,
    getTemplateDetails,
    createTemplate,
    saveTemplateDraft,
    updateTemplate,
    createTemplateVersion,
    listTemplateVersions,
    getTemplateVersion,
    restoreTemplateVersion,
    publishTemplate,
    unpublishTemplate,
    archiveTemplate,
    restoreArchivedTemplate,
    duplicateTemplate,
    getAdminTemplatePreview,
    getTemplateAuditLogs,
    updateTemplatePlans,
    updateTemplateStatus,
    deleteTemplate,
    getAllPlans,
    updatePlanConfig,
};
