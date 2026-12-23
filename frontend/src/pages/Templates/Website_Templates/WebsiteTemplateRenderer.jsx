// src/pages/Templates/Website_Templates/WebsiteTemplateRenderer.jsx
//
// Static component router rendering the dedicated Website_Templates folder design for each slug.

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

export default function WebsiteTemplateRenderer({ templateSlug, ...props }) {
    switch (String(templateSlug || "").trim().toLowerCase()) {
        case "modern-store":
            return <ModernStore {...props} />;
        case "portfolio-minimal":
        case "portfolio":
            return <PortfolioMinimal {...props} />;
        case "creative-agency":
            return <CreativeAgency {...props} />;
        case "health-care":
            return <HealthCare {...props} />;
        case "education":
            return <Education {...props} />;
        case "business-pro":
            return <BusinessPro {...props} />;
        case "real-estate-hub":
            return <RealEstateHub {...props} />;
        case "fashion-store":
            return <FashionStore {...props} />;
        case "restaurant-pro":
        case "restaurant":
            return <RestaurantPro {...props} />;
        case "electronics-store":
            return <ElectronicsStore {...props} />;
        default:
            return <Storefront {...props} />;
    }
}
