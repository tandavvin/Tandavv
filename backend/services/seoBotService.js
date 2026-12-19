// services/seoBotService.js
//
// Legitimate Search Engine Indexing & SEO Automation:
// 1. Dynamic XML sitemap generation for tandavv.in + templates + published storefronts
// 2. IndexNow submission bot (Bing, Edge, DuckDuckGo via Bing, Yahoo, Yandex)
// 3. Automated technical SEO & crawler-readiness audit

const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const Template = require("../models/Template");
const StoreConfig = require("../models/StoreConfig");
const { DEFAULT_TEMPLATES } = require("../utils/seedTemplates");

const DEFAULT_SITE_ORIGIN = "https://tandavv.in";
const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";

const STATIC_PLATFORM_ROUTES = [
    { path: "/", changefreq: "daily", priority: "1.0" },
    { path: "/templates", changefreq: "daily", priority: "0.9" },
    { path: "/pricing", changefreq: "weekly", priority: "0.85" },
    { path: "/about", changefreq: "monthly", priority: "0.7" },
];

const escapeXml = (str = "") =>
    String(str).replace(/[&<>"']/g, (ch) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
    })[ch]);

const normalizeOrigin = (origin = DEFAULT_SITE_ORIGIN) => {
    const clean = String(origin || DEFAULT_SITE_ORIGIN).trim().replace(/\/+$/, "");
    return /^https?:\/\//i.test(clean) ? clean : DEFAULT_SITE_ORIGIN;
};

const toIsoDate = (dateValue) => {
    if (!dateValue) return null;
    const parsed = new Date(dateValue);
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
};

/**
 * Build deduplicated sitemap URL entries from platform pages, active templates, and published stores.
 */
const buildSitemapEntries = async ({
    origin = DEFAULT_SITE_ORIGIN,
    includeDatabase = true,
} = {}) => {
    const siteOrigin = normalizeOrigin(origin);
    const entryMap = new Map();

    const addEntry = (pathname, { lastmod = null, changefreq = "weekly", priority = "0.7" } = {}) => {
        const cleanPath = pathname.startsWith("/") ? pathname : `/${pathname}`;
        const loc = `${siteOrigin}${cleanPath === "/" ? "/" : cleanPath}`;
        if (!entryMap.has(loc)) {
            entryMap.set(loc, {
                loc,
                lastmod: toIsoDate(lastmod),
                changefreq,
                priority,
            });
        }
    };

    for (const route of STATIC_PLATFORM_ROUTES) {
        addEntry(route.path, {
            changefreq: route.changefreq,
            priority: route.priority,
        });
    }

    let templateDocs = [];
    let publishedStores = [];

    const dbReady =
        includeDatabase &&
        (mongoose.connection?.readyState === 1 ||
            Object.prototype.hasOwnProperty.call(Template, "find"));

    if (dbReady) {
        try {
            templateDocs = await Template.find({
                isActive: true,
                isPublished: true,
            })
                .select("slug updatedAt")
                .lean();
        } catch {
            templateDocs = [];
        }

        try {
            if (
                mongoose.connection?.readyState === 1 ||
                Object.prototype.hasOwnProperty.call(StoreConfig, "find")
            ) {
                publishedStores = await StoreConfig.find({
                    published: true,
                    status: { $ne: "suspended" },
                    slug: { $exists: true, $nin: [null, ""] },
                })
                    .select("slug updatedAt publishedAt")
                    .lean();
            }
        } catch {
            publishedStores = [];
        }
    }

    if (!templateDocs.length && Array.isArray(DEFAULT_TEMPLATES)) {
        templateDocs = DEFAULT_TEMPLATES.filter(
            (t) => t.isActive !== false && t.isPublished !== false && t.slug
        ).map((t) => ({ slug: t.slug, updatedAt: null }));
    }

    for (const tpl of templateDocs) {
        if (!tpl?.slug) continue;
        const slug = encodeURIComponent(String(tpl.slug).trim().toLowerCase());
        addEntry(`/templates/${slug}`, {
            lastmod: tpl.updatedAt || null,
            changefreq: "weekly",
            priority: "0.8",
        });
        addEntry(`/templates/${slug}/preview`, {
            lastmod: tpl.updatedAt || null,
            changefreq: "monthly",
            priority: "0.6",
        });
    }

    for (const store of publishedStores) {
        if (!store?.slug) continue;
        const slug = encodeURIComponent(String(store.slug).trim().toLowerCase());
        addEntry(`/s/${slug}`, {
            lastmod: store.updatedAt || store.publishedAt || null,
            changefreq: "daily",
            priority: "0.75",
        });
    }

    return {
        entries: Array.from(entryMap.values()),
        counts: {
            platformPages: STATIC_PLATFORM_ROUTES.length,
            templates: templateDocs.length,
            publishedStores: publishedStores.length,
            totalUrls: entryMap.size,
        },
    };
};

/**
 * Render valid XML sitemap string for crawlers (Googlebot, Bingbot, etc.).
 */
const generateSitemapXml = async (options = {}) => {
    const { entries, counts } = await buildSitemapEntries(options);

    const urlBlocks = entries
        .map((entry) => {
            const lines = [
                "  <url>",
                `    <loc>${escapeXml(entry.loc)}</loc>`,
            ];
            if (entry.lastmod) {
                lines.push(`    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`);
            }
            if (entry.changefreq) {
                lines.push(`    <changefreq>${escapeXml(entry.changefreq)}</changefreq>`);
            }
            if (entry.priority) {
                lines.push(`    <priority>${escapeXml(entry.priority)}</priority>`);
            }
            lines.push("  </url>");
            return lines.join("\n");
        })
        .join("\n");

    const xml =
        '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        `${urlBlocks}\n` +
        "</urlset>\n";

    return { xml, counts, entries };
};

/**
 * Submit updated URLs to IndexNow (Bing, Edge, DuckDuckGo via Bing, Yahoo, Yandex).
 */
const pingIndexNow = async ({
    urls = [],
    origin = DEFAULT_SITE_ORIGIN,
    key = process.env.INDEXNOW_KEY || "",
    keyLocation = process.env.INDEXNOW_KEY_LOCATION || "",
} = {}) => {
    const cleanKey = String(key || "").trim();
    if (!cleanKey) {
        return {
            submitted: false,
            skipped: true,
            reason: "INDEXNOW_KEY is not configured.",
            urlCount: 0,
        };
    }

    const siteOrigin = normalizeOrigin(origin);
    const parsedHost = new URL(siteOrigin).host;

    const cleanUrls = Array.from(
        new Set(
            (Array.isArray(urls) ? urls : [])
                .map((u) => String(u || "").trim())
                .filter((u) => /^https?:\/\//i.test(u))
        )
    ).slice(0, 10000);

    if (!cleanUrls.length) {
        return {
            submitted: false,
            skipped: true,
            reason: "No valid URLs provided for submission.",
            urlCount: 0,
        };
    }

    const resolvedKeyLocation =
        String(keyLocation || "").trim() || `${siteOrigin}/${cleanKey}.txt`;

    const response = await fetch(INDEXNOW_ENDPOINT, {
        method: "POST",
        headers: {
            "Content-Type": "application/json; charset=utf-8",
        },
        body: JSON.stringify({
            host: parsedHost,
            key: cleanKey,
            keyLocation: resolvedKeyLocation,
            urlList: cleanUrls,
        }),
    });

    if (!response.ok) {
        const bodyText = await response.text().catch(() => "");
        return {
            submitted: false,
            skipped: false,
            status: response.status,
            error: bodyText || `IndexNow HTTP ${response.status}`,
            urlCount: cleanUrls.length,
        };
    }

    return {
        submitted: true,
        skipped: false,
        status: response.status,
        urlCount: cleanUrls.length,
        urls: cleanUrls,
    };
};

/**
 * Fire-and-forget IndexNow submission when a merchant publishes a storefront.
 */
const submitStoreUrlsOnPublish = async (store) => {
    if (!store?.slug || store.published !== true || store.status === "suspended") {
        return { submitted: false, skipped: true, reason: "Store is not publicly live." };
    }

    const origin = normalizeOrigin(process.env.FRONTEND_URL || DEFAULT_SITE_ORIGIN);
    const urls = [`${origin}/s/${encodeURIComponent(String(store.slug).trim().toLowerCase())}`];

    try {
        return await pingIndexNow({ urls, origin });
    } catch (error) {
        console.error("[SEO Bot] IndexNow publish ping failed:", error?.message || error);
        return {
            submitted: false,
            skipped: false,
            error: error?.message || "IndexNow ping failed",
            urlCount: urls.length,
        };
    }
};

/**
 * Inspect frontend technical SEO & crawler readiness files.
 */
const runSeoAudit = ({
    frontendDir = path.resolve(__dirname, "..", "..", "frontend"),
} = {}) => {
    const readIfExists = (relPath) => {
        const fullPath = path.join(frontendDir, relPath);
        if (!fs.existsSync(fullPath)) return null;
        return fs.readFileSync(fullPath, "utf8");
    };

    const checks = [];
    const addCheck = (name, passed, details) => {
        checks.push({ name, passed: Boolean(passed), details });
    };

    const indexHtml = readIfExists("index.html");
    addCheck(
        "index.html primary SEO tags",
        Boolean(
            indexHtml &&
                indexHtml.includes("<title>") &&
                indexHtml.includes('name="description"') &&
                indexHtml.includes('rel="canonical"') &&
                indexHtml.includes('property="og:title"')
        ),
        indexHtml ? "Title, meta description, canonical, and Open Graph tags present." : "index.html missing"
    );

    const robotsTxt = readIfExists(path.join("public", "robots.txt"));
    addCheck(
        "robots.txt crawler directives",
        Boolean(robotsTxt && robotsTxt.includes("Sitemap:") && robotsTxt.includes("User-agent:")),
        robotsTxt ? "robots.txt declares User-agent and Sitemap directives." : "public/robots.txt missing"
    );

    const sitemapXml = readIfExists(path.join("public", "sitemap.xml"));
    addCheck(
        "sitemap.xml multi-route coverage",
        Boolean(
            sitemapXml &&
                sitemapXml.includes("https://tandavv.in/") &&
                sitemapXml.includes("/templates") &&
                sitemapXml.includes("/pricing") &&
                sitemapXml.includes("/about")
        ),
        sitemapXml
            ? "sitemap.xml covers homepage, templates, pricing, and about routes."
            : "public/sitemap.xml missing"
    );

    const llmsTxt = readIfExists(path.join("public", "llms.txt"));
    addCheck(
        "llms.txt AI search descriptor",
        Boolean(llmsTxt && llmsTxt.includes("TANDAVV") && llmsTxt.includes("https://tandavv.in/")),
        llmsTxt ? "llms.txt present for AI search discovery." : "public/llms.txt missing"
    );

    const orgSchema = readIfExists(path.join("src", "components", "OrganizationSchema.jsx"));
    addCheck(
        "JSON-LD Organization/WebSite/SoftwareApplication schema",
        Boolean(
            orgSchema &&
                orgSchema.includes("application/ld+json") &&
                orgSchema.includes("Organization") &&
                orgSchema.includes("WebSite") &&
                orgSchema.includes("SoftwareApplication")
        ),
        orgSchema ? "Structured JSON-LD graph present." : "OrganizationSchema.jsx missing or incomplete"
    );

    const publicPages = [
        { file: "src/pages/LandingPage.jsx", label: "LandingPage" },
        { file: "src/pages/Templates.jsx", label: "Templates" },
        { file: "src/pages/Pricing.jsx", label: "Pricing" },
        { file: "src/pages/About.jsx", label: "About" },
        { file: "src/pages/PublicTemplateDetails.jsx", label: "PublicTemplateDetails" },
    ];

    for (const page of publicPages) {
        const content = readIfExists(page.file);
        addCheck(
            `${page.label} <SEO> metadata`,
            Boolean(content && content.includes("<SEO")),
            content ? `${page.label} includes dynamic <SEO> tags.` : `${page.file} missing`
        );
    }

    const passedCount = checks.filter((c) => c.passed).length;

    return {
        passedCount,
        totalChecks: checks.length,
        scorePercent: checks.length ? Math.round((passedCount / checks.length) * 100) : 0,
        checks,
    };
};

module.exports = {
    DEFAULT_SITE_ORIGIN,
    STATIC_PLATFORM_ROUTES,
    buildSitemapEntries,
    generateSitemapXml,
    pingIndexNow,
    submitStoreUrlsOnPublish,
    runSeoAudit,
};
