// utils/seedTemplates.js
//
// Default marketplace template (prices stored in INR paise).
// Provides the Business Pro multi-page template configuration (pages[]).

const Template = require("../models/Template");
const { businessPro } = require("./templateSeeds/businessPro");

const DEFAULT_TEMPLATES = [businessPro];

const RETIRED_TEMPLATE_SLUGS = [
    "modern-store",
    "portfolio-minimal",
    "creative-agency",
    "health-care",
    "healthcare",
    "education",
    "real-estate-hub",
    "real-estats-hub",
    "fashion-store",
    "restaurant-pro",
    "electronics-store",
];

const RETIRED_TEMPLATE_NAME_REGEX =
    /^(electronics store|restaurant pro|fashion store|real estates? hub|real estats hub|education|health\s*care|creative agency|portfolio minimal|modern store)$/i;

/**
 * Remove retired marketplace templates from MongoDB and idempotently seed
 * Business Pro. When `force` is false, newly inserted templates get full
 * defaults and existing single-page / older-version templates receive the
 * multi-page v2 design update without overwriting admin pricing overrides.
 */
const seedDefaultTemplates = async ({ force = false, pruneRetired = true } = {}) => {
    if (pruneRetired) {
        await Template.deleteMany({
            $or: [
                { slug: { $in: RETIRED_TEMPLATE_SLUGS } },
                { name: RETIRED_TEMPLATE_NAME_REGEX },
            ],
        });
    }

    const results = [];

    for (const tpl of DEFAULT_TEMPLATES) {
        if (force) {
            const doc = await Template.findOneAndUpdate(
                { slug: tpl.slug },
                { $set: tpl },
                { upsert: true, new: true, runValidators: true }
            );
            results.push(doc);
            continue;
        }

        const existing = await Template.findOne({ slug: tpl.slug }).lean();

        if (!existing) {
            const doc = await Template.findOneAndUpdate(
                { slug: tpl.slug },
                { $setOnInsert: tpl },
                { upsert: true, new: true, runValidators: true }
            );
            results.push(doc);
            continue;
        }

        const existingPagesCount = Array.isArray(existing.templateConfig?.pages)
            ? existing.templateConfig.pages.length
            : 0;
        const needsDesignUpgrade =
            existingPagesCount <= 1 || String(existing.version || "") !== String(tpl.version);

        if (needsDesignUpgrade) {
            const doc = await Template.findOneAndUpdate(
                { slug: tpl.slug },
                {
                    $set: {
                        templateConfig: tpl.templateConfig,
                        features: tpl.features,
                        description: tpl.description,
                        previewUrl: tpl.previewUrl,
                        version: tpl.version,
                    },
                },
                { new: true, runValidators: true }
            );
            results.push(doc);
        } else {
            results.push(existing);
        }
    }

    return results;
};

module.exports = {
    DEFAULT_TEMPLATES,
    RETIRED_TEMPLATE_SLUGS,
    seedDefaultTemplates,
};
