// utils/sanitize.js
//
// Everything the editor sends is user-controlled JSON.
// This module sanitizes data before storing it in MongoDB.

const MAX_DEPTH = 14;
const MAX_ARRAY = 200;
const MAX_KEYS = 200;
const MAX_STRING = 20000;

const BAD_KEYS = new Set(["__proto__", "constructor", "prototype"]);

const DANGEROUS_PROTOCOL = /^\s*(javascript|vbscript)\s*:/i;

// --------------------------------------
// GENERAL VALUE SANITIZATION
// --------------------------------------

function sanitizeValue(value, depth = 0) {
  if (depth > MAX_DEPTH) return undefined;

  if (value === null) return null;

  switch (typeof value) {
    case "string":
      if (DANGEROUS_PROTOCOL.test(value)) return "";
      return value.length > MAX_STRING
        ? value.slice(0, MAX_STRING)
        : value;

    case "number":
      return Number.isFinite(value) ? value : 0;

    case "boolean":
      return value;

    case "object": {
      if (Array.isArray(value)) {
        return value
          .slice(0, MAX_ARRAY)
          .map((item) => sanitizeValue(item, depth + 1))
          .filter((item) => item !== undefined);
      }

      const out = {};
      let count = 0;

      for (const [key, val] of Object.entries(value)) {
        if (count >= MAX_KEYS) break;

        if (
          key.startsWith("$") ||
          key.includes(".") ||
          BAD_KEYS.has(key)
        ) {
          continue;
        }

        const clean = sanitizeValue(val, depth + 1);

        if (clean === undefined) continue;

        out[key] = clean;
        count += 1;
      }

      return out;
    }

    default:
      return undefined;
  }
}

// --------------------------------------
// VALIDATION HELPERS
// --------------------------------------

const isPlainObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value);

const SECTION_ID = /^[a-z0-9][a-z0-9_-]{0,39}$/;

// --------------------------------------
// SECTION ORDER SANITIZATION
// --------------------------------------

function sanitizeSectionsOrder(list) {
  if (!Array.isArray(list)) return null;

  const seen = new Set();
  const out = [];

  for (const item of list.slice(0, 60)) {
    if (
      !isPlainObject(item) ||
      typeof item.id !== "string" ||
      !SECTION_ID.test(item.id)
    ) {
      continue;
    }

    if (seen.has(item.id)) continue;

    seen.add(item.id);

    const entry = {
      id: item.id,
      label: String(item.label ?? item.id).slice(0, 60),
    };

    if (
      typeof item.type === "string" &&
      SECTION_ID.test(item.type)
    ) {
      entry.type = item.type;
    }

    out.push(entry);
  }

  return out;
}

// --------------------------------------
// CUSTOM SECTION SANITIZATION
// --------------------------------------

function sanitizeCustomSections(map) {
  if (!isPlainObject(map)) return null;

  const out = {};

  for (const [id, config] of Object.entries(map).slice(0, 60)) {
    if (!SECTION_ID.test(id) || !isPlainObject(config)) {
      continue;
    }

    const clean = sanitizeValue(config, 1);

    if (clean !== undefined) {
      out[id] = clean;
    }
  }

  return out;
}

// --------------------------------------
// MULTI-PAGE SANITIZATION
// --------------------------------------

function normalizePageSlug(value) {
  if (typeof value !== "string") return null;

  let slug = value.trim().toLowerCase();

  // Homepage.
  if (!slug || slug === "/") return "/";

  // Remove leading and trailing slashes.
  slug = slug.replace(/^\/+|\/+$/g, "");

  // Allow nested paths:
  // about
  // about/team
  // products/new-arrivals
  //
  // Disallow spaces, dots, query strings and special characters.
  if (
    !slug ||
    !/^[a-z0-9_-]+(?:\/[a-z0-9_-]+)*$/.test(slug)
  ) {
    return null;
  }

  return `/${slug}`;
}

function sanitizePages(pages) {
  if (!Array.isArray(pages)) return null;

  // Maximum 30 pages per store.
  const out = [];

  const pageIds = new Set();
  const pageSlugs = new Set();

  for (const page of pages.slice(0, 30)) {
    if (!isPlainObject(page)) continue;

    // Validate page ID.
    if (
      typeof page.id !== "string" ||
      !SECTION_ID.test(page.id) ||
      pageIds.has(page.id)
    ) {
      continue;
    }

    // Validate page name.
    const name =
      typeof page.name === "string"
        ? page.name.trim().slice(0, 60)
        : "";

    if (!name) continue;

    // Validate page slug.
    const normalizedSlug = normalizePageSlug(page.slug);

    if (!normalizedSlug) continue;

    const isRequestedHomePage = page.isHomePage === true;

    // A homepage must have the root URL.
    // A non-homepage cannot use the root URL.
    if (isRequestedHomePage && normalizedSlug !== "/") {
      continue;
    }

    if (!isRequestedHomePage && normalizedSlug === "/") {
      continue;
    }

    const slug = normalizedSlug;

    // Prevent duplicate page URLs.
    if (pageSlugs.has(slug)) continue;

    // Sanitize page sections.
    const sections = sanitizeSectionsOrder(page.sections);

    // Sanitize page-specific content.
    const content = isPlainObject(page.content)
      ? sanitizeValue(page.content)
      : {};

    // Sanitize custom sections belonging to this page.
    const custom = sanitizeCustomSections(page.custom);

    // Sanitize page-specific SEO.
    const seo = isPlainObject(page.seo)
      ? sanitizeValue(page.seo)
      : {};

    pageIds.add(page.id);
    pageSlugs.add(slug);

    out.push({
      id: page.id,
      name,
      slug,
      isHomePage: isRequestedHomePage,
      showInNav: page.showInNav !== false,
      sections: sections || [],
      content: content || {},
      custom: custom || {},
      seo: seo || {},
    });
  }

  // A valid website must have a homepage.
  // Return null rather than replacing existing pages with invalid data.
  if (!out.length || !pageSlugs.has("/")) {
    return null;
  }

  return out;
}

// --------------------------------------
// STORE CONFIGURATION
// --------------------------------------

const OBJECT_SECTIONS = [
  "navbar",
  "hero",
  "products",
  "about",
  "testimonials",
  "footer",
  "theme",
  "seo",
];

function buildStoreUpdate(body = {}) {
  const update = {};

  if (!isPlainObject(body)) {
    return update;
  }

  // Store name.
  if (typeof body.storeName === "string") {
    const name = body.storeName.trim().slice(0, 80);

    if (name) {
      update.storeName = name;
    }
  }

  // Global store configuration.
  for (const key of OBJECT_SECTIONS) {
    if (isPlainObject(body[key])) {
      const clean = sanitizeValue(body[key]);

      if (clean !== undefined) {
        update[key] = clean;
      }
    }
  }

  // Legacy single-page section order.
  const order = sanitizeSectionsOrder(body.sectionsOrder);

  if (order !== null) {
    update.sectionsOrder = order;
  }

  // Legacy custom sections.
  const custom = sanitizeCustomSections(body.customSections);

  if (custom !== null) {
    update.customSections = custom;
  }

  // Multi-page website configuration.
  // Invalid pages return null and are not saved.
  const pages = sanitizePages(body.pages);

  if (pages !== null) {
    update.pages = pages;
  }

  return update;
}

// --------------------------------------
// STORE SLUGS
// --------------------------------------

const RESERVED_SLUGS = new Set([
  "api",
  "admin",
  "login",
  "signup",
  "dashboard",
  "editor",
  "s",
  "store",
  "stores",
  "uploads",
  "assets",
  "static",
  "public",
  "app",
  "www",
  "help",
  "support",
  "null",
  "undefined",
]);

function slugify(text = "") {
  return String(text)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

function validateSlug(slug) {
  if (typeof slug !== "string") {
    return "Slug is required";
  }

  if (slug.length < 3 || slug.length > 40) {
    return "Slug must be 3-40 characters";
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return "Use only lowercase letters, numbers and single hyphens";
  }

  if (RESERVED_SLUGS.has(slug)) {
    return "This address is reserved, please choose another";
  }

  return null;
}

// --------------------------------------
// EXPORTS
// --------------------------------------

module.exports = {
  sanitizeValue,
  sanitizeSectionsOrder,
  sanitizeCustomSections,
  sanitizePages,
  buildStoreUpdate,
  slugify,
  validateSlug,
  isPlainObject,
  RESERVED_SLUGS,
};
