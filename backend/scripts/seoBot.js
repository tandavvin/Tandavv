// scripts/seoBot.js
//
// TANDAVV Search Engine Optimization & Indexing Bot CLI
// Usage:
//   node scripts/seoBot.js                 -> Run technical SEO audit + print sitemap summary
//   node scripts/seoBot.js --sync-sitemap  -> Sync frontend/public/sitemap.xml from catalog (and DB if available)
//   node scripts/seoBot.js --submit        -> Submit public URLs to IndexNow (Bing, Edge, DuckDuckGo, Yahoo, Yandex)
//   node scripts/seoBot.js --db            -> Connect to MONGO_URI to include live templates and published stores

const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");
const mongoose = require("mongoose");

dotenv.config({ path: path.resolve(__dirname, "..", ".env"), quiet: true });

const {
    generateSitemapXml,
    pingIndexNow,
    runSeoAudit,
    DEFAULT_SITE_ORIGIN,
} = require("../services/seoBotService");

const args = new Set(process.argv.slice(2));
const syncSitemap = args.has("--sync-sitemap") || args.has("--all");
const submitIndexNow = args.has("--submit") || args.has("--all");
const useDatabase = args.has("--db") || args.has("--all");

async function main() {
    let dbConnected = false;

    if (useDatabase && process.env.MONGO_URI) {
        try {
            await mongoose.connect(process.env.MONGO_URI);
            dbConnected = true;
            console.log("[SEO Bot] Connected to MongoDB for live storefront & template URLs.");
        } catch (err) {
            console.warn("[SEO Bot] MongoDB connection skipped:", err?.message || err);
        }
    }

    try {
        const rawOrigin =
            process.env.CANONICAL_SITE_URL ||
            process.env.FRONTEND_URL?.split(",")[0]?.trim() ||
            DEFAULT_SITE_ORIGIN;
        const effectiveOrigin =
            rawOrigin.includes("localhost") || rawOrigin.includes("://www.tandavv.in")
                ? DEFAULT_SITE_ORIGIN
                : rawOrigin;

        const { xml, counts, entries } = await generateSitemapXml({
            origin: effectiveOrigin,
            includeDatabase: dbConnected,
        });

        console.log("\n=== TANDAVV SEO Bot — Sitemap Coverage ===");
        console.log(`Origin:           ${effectiveOrigin}`);
        console.log(`Platform pages:   ${counts.platformPages}`);
        console.log(`Templates:        ${counts.templates}`);
        console.log(`Published stores: ${counts.publishedStores}`);
        console.log(`Total URLs:       ${counts.totalUrls}`);

        if (syncSitemap) {
            const sitemapPath = path.resolve(
                __dirname,
                "..",
                "..",
                "frontend",
                "public",
                "sitemap.xml"
            );
            fs.writeFileSync(sitemapPath, xml, "utf8");
            console.log(`[SEO Bot] Updated static sitemap at ${sitemapPath}`);
        }

        const audit = runSeoAudit();
        console.log(`\n=== TANDAVV SEO Audit Scorecard (${audit.passedCount}/${audit.totalChecks} — ${audit.scorePercent}%) ===`);
        for (const check of audit.checks) {
            const tag = check.passed ? "PASS" : "WARN";
            console.log(`  [${tag}] ${check.name}: ${check.details}`);
        }

        if (submitIndexNow) {
            const urls = entries.map((e) => e.loc);
            const result = await pingIndexNow({
                urls,
                origin: effectiveOrigin,
            });
            console.log("\n=== IndexNow Submission (Bing / Edge / DuckDuckGo / Yahoo / Yandex) ===");
            console.log(JSON.stringify(result, null, 2));
        } else {
            console.log(
                "\nTip: Set INDEXNOW_KEY in backend/.env and run `npm run seo:bot -- --all` to sync sitemap.xml and notify search engines via IndexNow."
            );
        }
    } finally {
        if (dbConnected) {
            await mongoose.disconnect();
        }
    }
}

main().catch((err) => {
    console.error("[SEO Bot] Fatal error:", err);
    process.exit(1);
});
