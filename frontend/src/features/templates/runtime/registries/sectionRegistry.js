// src/features/templates/runtime/registries/sectionRegistry.js
//
// Runtime Section Registry:
// Defines available core sections, custom section types, and hero variants
// that the storefront runtime can render.

import Navbar from "../../shared/sections/Navbar";
import HeroSection from "../../shared/sections/Hero/HeroSection";
import Products from "../../shared/sections/Products";
import About from "../../shared/sections/About";
import Testimonials from "../../shared/sections/Testimonials";
import Footer from "../../shared/sections/Footer";
import CustomSection from "../../shared/sections/CustomSection";

import Cta from "../../shared/sections/Custom/Cta";
import Faq from "../../shared/sections/Custom/Faq";
import Features from "../../shared/sections/Custom/Features";
import Gallery from "../../shared/sections/Custom/Gallery";
import Pricing from "../../shared/sections/Custom/Pricing";
import TextBlock from "../../shared/sections/Custom/TextBlock";
import CardsGrid from "../../shared/sections/Custom/CardsGrid";
import StatsGrid from "../../shared/sections/Custom/StatsGrid";
import TeamGrid from "../../shared/sections/Custom/TeamGrid";
import LogosStrip from "../../shared/sections/Custom/LogosStrip";
import FormSection from "../../shared/sections/Custom/FormSection";
import CountdownSection from "../../shared/sections/Custom/CountdownSection";
import ContainerBlock from "../../shared/sections/Custom/ContainerBlock";
import ElementBlock from "../../shared/sections/Custom/ElementBlock";

export const CORE_SECTION_REGISTRY = {
    navbar: Navbar,
    hero: HeroSection,
    products: Products,
    about: About,
    testimonials: Testimonials,
    footer: Footer,
};

export const CORE_SECTION_IDS = new Set(Object.keys(CORE_SECTION_REGISTRY));

export const HERO_VARIANT_IDS = new Set([
    "banner",
    "centered",
    "split",
    "gradient",
    "video",
    "product",
    "portfolio",
    "ecommerce",
    "slider",
]);

export const CUSTOM_SECTION_REGISTRY = {
    cta: Cta,
    faq: Faq,
    features: Features,
    gallery: Gallery,
    pricing: Pricing,
    text: TextBlock,
    cards: CardsGrid,
    stats: StatsGrid,
    team: TeamGrid,
    logos: LogosStrip,
    form: FormSection,
    countdown: CountdownSection,
    container: ContainerBlock,
    element: ElementBlock,
};

export const SECTION_REGISTRY = {
    ...CORE_SECTION_REGISTRY,
    custom: CustomSection,
    customByType: CUSTOM_SECTION_REGISTRY,
};

export function isRenderableCoreSection(sectionId) {
    return CORE_SECTION_IDS.has(sectionId);
}

export function isRenderableCustomSection(customType) {
    return Object.prototype.hasOwnProperty.call(CUSTOM_SECTION_REGISTRY, customType);
}

export function isRenderableHeroVariant(variantId) {
    return HERO_VARIANT_IDS.has(variantId);
}

export function resolveCoreSectionComponent(templateDef, sectionId) {
    return (
        templateDef?.sectionOverrides?.core?.[sectionId] ||
        CORE_SECTION_REGISTRY[sectionId] ||
        null
    );
}

export function resolveCustomSectionComponent(templateDef, customType) {
    return (
        templateDef?.sectionOverrides?.custom?.[customType] ||
        CUSTOM_SECTION_REGISTRY[customType] ||
        CustomSection
    );
}
