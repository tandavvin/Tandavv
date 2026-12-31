// src/features/templates/definitions/business-pro/sections/sectionOverrides.js
//
// Maps section types and core section IDs to Business Pro's bespoke components.

import BusinessProHero from "./Hero";
import BusinessProServices from "./Services";
import BusinessProFeatures from "./Features";
import BusinessProTeam from "./Team";

export const businessProSectionOverrides = {
    core: {
        hero: BusinessProHero,
        products: BusinessProServices,
    },
    custom: {
        features: BusinessProFeatures,
        team: BusinessProTeam,
    },
};

export default businessProSectionOverrides;
