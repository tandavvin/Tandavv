// src/features/templates/runtime/registries/templateRegistry.js

import businessPro from "../../definitions/business-pro";

export const TEMPLATE_REGISTRY = {
    [businessPro.id]: businessPro,
};

export const getTemplate = (templateId) => {
    const key = String(templateId || "").trim().toLowerCase();
    return TEMPLATE_REGISTRY[key] || null;
};

export const getRegisteredTemplates = () => Object.values(TEMPLATE_REGISTRY);

/**
 * Safely adapt an existing customer StoreConfig to the registered template's
 * current version without overwriting existing customer theme or page data.
 */
export function resolveVersionedTemplateConfig(templateDef, config = {}) {
    if (!templateDef) return config;

    const baseMigrated =
        typeof templateDef.migrateConfig === "function"
            ? templateDef.migrateConfig(config, config?.templateVersion)
            : config;

    return {
        ...baseMigrated,
        templateId: baseMigrated.templateId || templateDef.id,
        templateVersion: baseMigrated.templateVersion || templateDef.version || "1.0.0",
        theme: {
            ...(templateDef.theme || {}),
            ...(baseMigrated.theme || {}),
        },
    };
}
