// utils/templateSeeds/helpers.js
//
// Shared multi-page builder helpers for default marketplace templates.

const buildPage = ({
    id,
    name,
    slug,
    isHomePage = false,
    sections,
    content = {},
    custom = {},
    seo = {},
}) => ({
    id,
    name,
    slug,
    isHomePage,
    sections,
    content: {
        hero: content.hero || {},
        products: content.products || {},
        about: content.about || {},
        testimonials: content.testimonials || {},
    },
    custom,
    seo,
});

const buildMultiPageConfig = ({
    theme,
    navbar,
    footer,
    seo = {},
    pages = [],
}) => {
    const home = pages.find((p) => p.isHomePage) || pages[0];

    return {
        theme,
        navbar,
        hero: home?.content?.hero || {},
        products: home?.content?.products || {},
        about: home?.content?.about || {},
        testimonials: home?.content?.testimonials || {},
        footer,
        sectionsOrder: home?.sections || [],
        customSections: home?.custom || {},
        seo: home?.seo || seo,
        pages,
    };
};

const coreSection = (id, label, type) =>
    type ? { id, label, type } : { id, label };

module.exports = {
    buildPage,
    buildMultiPageConfig,
    coreSection,
};
