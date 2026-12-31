// src/features/templates/definitions/business-pro/index.js

import { businessProManifest, migrateBusinessProConfig } from "./manifest";
import { businessProTheme } from "./theme";
import { businessProSiteConfig } from "./defaults/siteConfig";
import { businessProPages } from "./defaults/pageConfig";
import { businessProSectionOverrides } from "./sections/sectionOverrides";
import { BUSINESS_PRO_V1 } from "./versions/v1";
import { BUSINESS_PRO_V2 } from "./versions/v2";

export {
    businessProManifest,
    businessProTheme,
    businessProSiteConfig,
    businessProPages,
    businessProSectionOverrides,
    migrateBusinessProConfig,
    BUSINESS_PRO_V1,
    BUSINESS_PRO_V2,
};

export default businessProManifest;
