// utils/seedTemplates.js
//
// Default marketplace templates (prices stored in INR paise).
// Each template provides a visually distinct multi-page architecture (pages[]).

const Template = require("../models/Template");
const {
    modernStore,
    fashionStore,
    restaurantPro,
    electronicsStore,
} = require("./templateSeeds/commerceAndBrand");
const {
    portfolioMinimal,
    creativeAgency,
    businessPro,
} = require("./templateSeeds/agencyAndPortfolio");
const {
    healthCare,
    education,
    realEstateHub,
} = require("./templateSeeds/servicesAndHub");

const DEFAULT_TEMPLATES = [
    modernStore,
    portfolioMinimal,
    creativeAgency,
    healthCare,
    education,
    businessPro,
    realEstateHub,
    fashionStore,
    restaurantPro,
    electronicsStore,
];

/**
 * Idempotently seed the marketplace template catalog into MongoDB.
 * When `force` is false, newly inserted templates get full defaults and existing
 * single-page / older-version templates automatically receive the multi-page v2
 * design update without overwriting admin pricing or status overrides.
 */
const seedDefaultTemplates = async ({ force = false } = {}) => {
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
    seedDefaultTemplates,
};
