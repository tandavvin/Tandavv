// src/pages/Templates/Website_Templates/index.js
//
// Central registry mapping each template slug / folder name to its dedicated template component.

import Storefront from "../../../Templates/Storefront";

import ModernStore from "./ModernStore/ModernStore";
import PortfolioMinimal from "./PortfolioMinimal/PortfolioMinimal";
import CreativeAgency from "./CreativeAgency/CreativeAgency";
import HealthCare from "./HealthCare/HealthCare";
import Education from "./Education/Education";
import BusinessPro from "./BusinessPro/BusinessPro";
import RealEstateHub from "./RealEstateHub/RealEstateHub";
import FashionStore from "./FashionStore/FashionStore";
import RestaurantPro from "./RestaurantPro/RestaurantPro";
import ElectronicsStore from "./ElectronicsStore/ElectronicsStore";
import WebsiteTemplateRenderer from "./WebsiteTemplateRenderer";

export const WEBSITE_TEMPLATES_MAP = {
    "modern-store": ModernStore,
    "portfolio-minimal": PortfolioMinimal,
    portfolio: PortfolioMinimal,
    "creative-agency": CreativeAgency,
    "health-care": HealthCare,
    education: Education,
    "business-pro": BusinessPro,
    "real-estate-hub": RealEstateHub,
    "fashion-store": FashionStore,
    "restaurant-pro": RestaurantPro,
    restaurant: RestaurantPro,
    "electronics-store": ElectronicsStore,
};

export function getWebsiteTemplateComponent(templateSlug) {
    const key = String(templateSlug || "").trim().toLowerCase();
    return WEBSITE_TEMPLATES_MAP[key] || Storefront;
}

export {
    WebsiteTemplateRenderer,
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
};
