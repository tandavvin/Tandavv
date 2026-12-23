// src/pages/Templates/index.js
//
// Unified entry point for template marketplace pages, common sections, Storefront renderer,
// and per-template Website_Templates designs.

export { default as Storefront } from "./Storefront";
export { default as Templates } from "./Templates";
export { default as PublicTemplateDetails } from "./PublicTemplateDetails";
export {
    WebsiteTemplateRenderer,
    WEBSITE_TEMPLATES_MAP,
    getWebsiteTemplateComponent,
    ModernStore,
    PortfolioMinimal,
    CreativeAgency,
    HealthCare,
    Education,
    BusinessPro,
    RealEstateHub,
    FashionStore,
    RestaurantPro,
    ElectronicsStore,
} from "./Website_Templates";
