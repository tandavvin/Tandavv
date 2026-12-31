// src/features/templates/definitions/business-pro/manifest.js

import "./styles/business-pro.css";
import { businessProTheme } from "./theme";
import { businessProSiteConfig } from "./defaults/siteConfig";
import { businessProPages } from "./defaults/pageConfig";
import { businessProSectionOverrides } from "./sections/sectionOverrides";
import { BUSINESS_PRO_V1, upgradeV1ToV2 } from "./versions/v1";
import { BUSINESS_PRO_V2 } from "./versions/v2";

export function migrateBusinessProConfig(config = {}, fromVersion = config?.templateVersion) {
    const version = String(fromVersion || "1.0.0").trim();
    if (version === "2.0.0") {
        return {
            ...config,
            templateVersion: "2.0.0",
        };
    }

    if (BUSINESS_PRO_V1.supportedAliases.includes(version) || !fromVersion) {
        return upgradeV1ToV2(config, businessProTheme, businessProPages);
    }

    return {
        ...config,
        templateVersion: version,
    };
}

export const businessProManifest = {
    id: "business-pro",
    name: "Business Pro",
    category: "Corporate",
    version: BUSINESS_PRO_V2.version,
    supportedVersions: ["1.0.0", "1.1.0", "2.0.0"],
    versions: {
        v1: BUSINESS_PRO_V1,
        v2: BUSINESS_PRO_V2,
    },
    description:
        "Executive consulting website with corporate underline navigation, split hero, services directory, leadership team & discovery call booking.",
    rootClassName: "tpl-business-pro antialiased selection:bg-blue-100 selection:text-blue-900",
    theme: businessProTheme,
    defaultSiteConfig: businessProSiteConfig,
    defaultPages: businessProPages,
    sectionOverrides: businessProSectionOverrides,
    migrateConfig: migrateBusinessProConfig,
    features: {
        multiPage: true,
        ecommerce: false,
        blog: false,
        customSections: true,
    },
};

export default businessProManifest;
