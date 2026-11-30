
// controllers/configController.js

const mongoose = require("mongoose");

const StoreConfig = require("../models/StoreConfig");

const {
  buildStoreUpdate,
  slugify,
  validateSlug,
  sanitizeValue,
  isPlainObject,
} = require("../utils/sanitize");

const isValidId = (id) =>
  typeof id === "string" && mongoose.isValidObjectId(id);

// ======================================
// DEFAULT PAGE STRUCTURE
// ======================================

const DEFAULT_PAGE_SECTIONS = [
  { id: "navbar", label: "Navbar" },
  { id: "hero", label: "Hero" },
  { id: "products", label: "Products" },
  { id: "about", label: "About" },
  { id: "testimonials", label: "Reviews" },
  { id: "footer", label: "Footer" },
];

// Convert an old single-page store into a Home page.
// This helper does not modify the database.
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

// ======================================
// OWNER RESPONSE FORMAT
// ======================================

// Never expose another user's data.
// Add a virtual Home page for legacy stores
// without changing their database records.
const toOwnerJSON = (doc) => {
  const obj = doc?.toObject
    ? doc.toObject()
    : { ...doc };

  delete obj.__v;

  // Keep existing multi-page configurations intact.
  if (Array.isArray(obj.pages) && obj.pages.length > 0) {
    return obj;
  }

  // Legacy single-page compatibility.
  obj.pages = [buildLegacyHomePage(obj)];

  return obj;
};

// ======================================
// SUMMARY FIELDS
// ======================================

const SUMMARY_FIELDS =
  "storeName slug published publishedAt templateId createdAt updatedAt hero.title hero.variant theme.brand navbar.logoName navbar.logoImg";

// ======================================
// GET ALL STORES FOR LOGGED-IN USER
// GET /all
// ?summary=1 -> lightweight dashboard response
// ======================================

const getAllStores = async (req, res) => {
  try {
    const summary = req.query.summary === "1";

    let query = StoreConfig.find({
      userId: req.user.id,
    }).sort({ createdAt: 1 });

    if (summary) {
      query = query.select(SUMMARY_FIELDS);
    }

    let stores = await query;

    // First visit: create a default store.
    if (stores.length === 0) {
      const created = await StoreConfig.create({
        userId: req.user.id,
        storeName: "My First Store",
      });

      stores = [created];
    }

    return res.status(200).json({
      success: true,
      count: stores.length,
      data: stores.map(toOwnerJSON),
    });
  } catch (error) {
    console.error("Get all stores error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch stores",
    });
  }
};

// ======================================
// GET ONE STORE
// GET /?storeId=<id>
// ======================================

const getConfig = async (req, res) => {
  try {
    const { storeId } = req.query;

    let config = null;

    if (storeId !== undefined) {
      if (!isValidId(storeId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid store id",
        });
      }

      config = await StoreConfig.findOne({
        _id: storeId,
        userId: req.user.id,
      });

      if (!config) {
        return res.status(404).json({
          success: false,
          message: "Store not found",
        });
      }
    } else {
      config = await StoreConfig.findOne({
        userId: req.user.id,
      }).sort({ createdAt: 1 });

      if (!config) {
        config = await StoreConfig.create({
          userId: req.user.id,
          storeName: "My First Store",
        });
      }
    }

    return res.status(200).json({
      success: true,
      data: toOwnerJSON(config),
    });
  } catch (error) {
    console.error("Get config error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch store configuration",
    });
  }
};

// ======================================
// CREATE STORE
// POST /create
// body: { storeName, templateId?, initial? }
// ======================================

const createStore = async (req, res) => {
  try {
    const { storeName, templateId, initial } = req.body || {};

    const doc = {
      userId: req.user.id,

      storeName:
        (typeof storeName === "string" &&
          storeName.trim().slice(0, 80)) ||
        "New Store",

      templateId:
        typeof templateId === "string"
          ? templateId.slice(0, 40)
          : "default",
    };

    // Apply starter template configuration.
    if (isPlainObject(initial)) {
      const initialUpdate = buildStoreUpdate(initial);

      Object.assign(doc, initialUpdate, {
        storeName: doc.storeName,
      });
    }

    const store = await StoreConfig.create(doc);

    return res.status(201).json({
      success: true,
      message: "Store created successfully",
      data: toOwnerJSON(store),
    });
  } catch (error) {
    console.error("Create store error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create store",
    });
  }
};

// ======================================
// UPDATE STORE
// PUT /?storeId=<id>
// ======================================

const updateConfig = async (req, res) => {
  try {
    const { storeId } = req.query;

    if (!storeId) {
      return res.status(400).json({
        success: false,
        message: "Store ID is required",
      });
    }

    if (!isValidId(storeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid store id",
      });
    }

    const update = buildStoreUpdate(req.body || {});

    if (Object.keys(update).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Nothing to update",
      });
    }

    // Update only if the store belongs to the logged-in user.
    const updated = await StoreConfig.findOneAndUpdate(
      {
        _id: storeId,
        userId: req.user.id,
      },
      {
        $set: update,
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Store not found or access denied",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Configuration saved successfully",
      data: toOwnerJSON(updated),
    });
  } catch (error) {
    console.error("Update config error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update configuration",
    });
  }
};

// ======================================
// DELETE STORE
// DELETE /:id
// The last remaining store cannot be deleted.
// ======================================

const deleteStore = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid store id",
      });
    }

    const count = await StoreConfig.countDocuments({
      userId: req.user.id,
    });

    if (count <= 1) {
      return res.status(409).json({
        success: false,
        message:
          "You need at least one store. Create another before deleting this one.",
      });
    }

    const deleted = await StoreConfig.findOneAndDelete({
      _id: id,
      userId: req.user.id,
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Store not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Store deleted",
    });
  } catch (error) {
    console.error("Delete store error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete store",
    });
  }
};

// ======================================
// DUPLICATE STORE
// POST /:id/duplicate
// Copy is unpublished and has no slug.
// ======================================

const duplicateStore = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid store id",
      });
    }

    const source = await StoreConfig.findOne({
      _id: id,
      userId: req.user.id,
    });

    if (!source) {
      return res.status(404).json({
        success: false,
        message: "Store not found",
      });
    }

    // toOwnerJSON supplies a virtual Home page for legacy stores.
    const data = toOwnerJSON(source);

    const copy = await StoreConfig.create({
      userId: req.user.id,

      storeName: `${data.storeName} (copy)`.slice(0, 80),

      templateId: data.templateId,

      // Global configuration.
      navbar: data.navbar,
      footer: data.footer,
      theme: data.theme,

      // Legacy configuration.
      hero: data.hero,
      products: data.products,
      about: data.about,
      testimonials: data.testimonials,
      seo: data.seo,
      sectionsOrder: data.sectionsOrder,
      customSections: data.customSections,

      // Multi-page configuration.
      // Legacy stores receive a compatible Home page here.
      pages: data.pages,
    });

    return res.status(201).json({
      success: true,
      message: "Store duplicated",
      data: toOwnerJSON(copy),
    });
  } catch (error) {
    console.error("Duplicate store error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to duplicate store",
    });
  }
};

// ======================================
// PUBLISH / UNPUBLISH
// PATCH /:id/publish
// body: { published: boolean, slug?: string }
// ======================================

const publishStore = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid store id",
      });
    }

    const { published, slug } = req.body || {};

    if (typeof published !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "`published` must be true or false",
      });
    }

    const store = await StoreConfig.findOne({
      _id: id,
      userId: req.user.id,
    });

    if (!store) {
      return res.status(404).json({
        success: false,
        message: "Store not found",
      });
    }

    // Validate custom store slug.
    if (typeof slug === "string" && slug.trim()) {
      const cleanSlug = slug.trim().toLowerCase();

      const problem = validateSlug(cleanSlug);

      if (problem) {
        return res.status(400).json({
          success: false,
          message: problem,
        });
      }

      const taken = await StoreConfig.findOne({
        slug: cleanSlug,
        _id: { $ne: store._id },
      }).select("_id");

      if (taken) {
        return res.status(409).json({
          success: false,
          message: "That address is already taken",
        });
      }

      store.slug = cleanSlug;
    }

    if (published) {
      if (!store.slug) {
        const base = slugify(store.storeName) || "store";

        const candidate = `${base}-${Math.random()
          .toString(36)
          .slice(2, 6)}`;

        store.slug = validateSlug(candidate)
          ? `store-${Math.random().toString(36).slice(2, 8)}`
          : candidate;
      }

      store.publishedAt = new Date();
    }

    store.published = published;

    await store.save();

    return res.status(200).json({
      success: true,
      message: published
        ? "Your store is live"
        : "Your store is no longer public",
      data: toOwnerJSON(store),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "That address is already taken",
      });
    }

    console.error("Publish store error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update publish status",
    });
  }
};

// ======================================
// EXPORT STORE DATA
// GET /export?storeId=<id>
// ======================================

const exportStoreData = async (req, res) => {
  try {
    const { storeId } = req.query;

    let storeData = null;

    if (storeId !== undefined) {
      if (!isValidId(storeId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid store id",
        });
      }

      storeData = await StoreConfig.findOne({
        _id: storeId,
        userId: req.user.id,
      });

      if (!storeData) {
        return res.status(404).json({
          success: false,
          message: "Store not found",
        });
      }
    } else {
      storeData = await StoreConfig.findOne({
        userId: req.user.id,
      }).sort({ createdAt: 1 });

      if (!storeData) {
        return res.status(404).json({
          success: false,
          message: "No stores found to export",
        });
      }
    }

    res.setHeader(
      "Content-Disposition",
      `attachment; filename=tandav-store-export-${storeData._id}.json`
    );

    res.setHeader("Content-Type", "application/json");

    return res
      .status(200)
      .send(JSON.stringify(toOwnerJSON(storeData), null, 2));
  } catch (error) {
    console.error("Export store error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to export store data",
    });
  }
};

// ======================================
// ADD PAGE
//
// Legacy helper retained for compatibility.
// Creates an actual page record and a Navbar link.
// NOTE: This function must be registered in configRoutes.js
// before it can be called through the API.
// ======================================

const addOrUpdatePage = async (req, res) => {
  try {
    const { storeId } = req.query;
    const { name, href, content } = req.body || {};

    if (!storeId || !isValidId(storeId)) {
      return res.status(400).json({
        success: false,
        message: "A valid store ID is required",
      });
    }

    const cleanName =
      typeof name === "string" ? name.trim().slice(0, 60) : "";

    if (!cleanName) {
      return res.status(400).json({
        success: false,
        message: "Page name is required",
      });
    }

    const store = await StoreConfig.findOne({
      _id: storeId,
      userId: req.user.id,
    });

    if (!store) {
      return res.status(404).json({
        success: false,
        message: "Store not found",
      });
    }

    // Create a URL path.
    const requestedHref =
      typeof href === "string" && href.trim()
        ? href.trim()
        : `/${slugify(cleanName)}`;

    // Only local website paths are allowed.
    if (
      !requestedHref.startsWith("/") ||
      requestedHref.startsWith("//") ||
      requestedHref.includes("?") ||
      requestedHref.includes("#")
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid internal page URL",
      });
    }

    const cleanHref =
      requestedHref === "/"
        ? "/"
        : `/${requestedHref.replace(/^\/+|\/+$/g, "").toLowerCase()}`;

    if (cleanHref === "/") {
      return res.status(400).json({
        success: false,
        message: "The homepage already exists",
      });
    }

    // Initialize legacy stores with a Home page.
    const pages =
      Array.isArray(store.pages) && store.pages.length
        ? store.pages.map((page) =>
            typeof page.toObject === "function"
              ? page.toObject()
              : page
          )
        : [buildLegacyHomePage(store.toObject())];

    if (pages.some((page) => page.slug === cleanHref)) {
      return res.status(409).json({
        success: false,
        message: "A page with this URL already exists",
      });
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

    const cleanContent = isPlainObject(content)
      ? sanitizeValue(content)
      : {};

    const newPage = {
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
    };

    pages.push(newPage);

    // Update the global Navbar links.
    const currentNavbar = isPlainObject(store.navbar)
      ? { ...store.navbar }
      : {};

    const currentLinks = Array.isArray(currentNavbar.navLinks)
      ? [...currentNavbar.navLinks]
      : [];

    currentLinks.push({
      name: cleanName,
      href: cleanHref,
    });

    currentNavbar.navLinks = currentLinks;

    store.pages = pages;
    store.navbar = currentNavbar;

    store.markModified("pages");
    store.markModified("navbar");

    await store.save();

    return res.status(201).json({
      success: true,
      message: "Page created successfully",
      data: toOwnerJSON(store),
    });
  } catch (error) {
    console.error("Add page error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create page",
    });
  }
};

// ======================================
// EXPORTS
// ======================================

module.exports = {
  getAllStores,
  getConfig,
  createStore,
  updateConfig,
  deleteStore,
  duplicateStore,
  publishStore,
  exportStoreData,
  sanitizeValue,
  addOrUpdatePage,
};
