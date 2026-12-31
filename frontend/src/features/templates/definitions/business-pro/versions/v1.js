// src/features/templates/definitions/business-pro/versions/v1.js
// Legacy single-page Business Pro schema snapshot & non-destructive upgrader to v2.

export const BUSINESS_PRO_V1 = {
    version: "1.0.0",
    supportedAliases: ["1.0.0", "1.1.0"],
    description: "Initial Business Pro single-page storefront configuration.",
};

/**
 * Upgrade a v1 Business Pro store config toward v2 without overwriting
 * existing customer brand names, theme colors, copy, or sections.
 */
export function upgradeV1ToV2(config = {}, targetTheme = {}, defaultPages = []) {
    const existingTheme = config.theme && typeof config.theme === "object" ? config.theme : {};
    const hasPages = Array.isArray(config.pages) && config.pages.length > 0;

    return {
        ...config,
        templateVersion: "2.0.0",
        theme: {
            ...targetTheme,
            ...existingTheme,
        },
        ...(hasPages ? {} : defaultPages.length > 0 ? { pages: defaultPages } : {}),
    };
}
