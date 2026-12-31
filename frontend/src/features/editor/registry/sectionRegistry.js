// src/features/editor/registry/sectionRegistry.js
//
// Editor Section Registry:
// Pre-built Multi-Element Sections Library, separated from the 50 individual elements.
// Enforces both plan entitlements and runtime renderability parity.

import {
    canUseElement,
    ELEMENTS_BY_ID,
    isRuntimeSupportedEntry,
} from "./componentRegistry";

export const SECTION_LIBRARY_CATEGORIES = [
    "All",
    "Navigation",
    "Hero",
    "Features",
    "Products",
    "Testimonials",
    "Pricing",
    "Gallery",
    "Team",
    "FAQ",
    "Contact",
    "CTA",
    "Footer",
];

const RAW_PREBUILT_SECTIONS_CATALOG = [
    // Navigation
    {
        id: "sec-nav-classic",
        name: "Classic Store Navbar",
        category: "Navigation",
        desc: "Logo, links, search & cart bar",
        requiredPlan: "pro",
        requiredComponents: ["navigation-bar"],
        actionType: "navbar_preset",
        presetId: "classic",
    },
    {
        id: "sec-nav-dark",
        name: "Dark Studio Header",
        category: "Navigation",
        desc: "High-contrast dark navbar",
        requiredPlan: "pro",
        requiredComponents: ["navigation-bar"],
        actionType: "navbar_preset",
        presetId: "dark",
    },
    {
        id: "sec-nav-mega",
        name: "Mega Menu Bar",
        category: "Navigation",
        desc: "Rich multi-column store menu",
        requiredPlan: "business_growth",
        requiredComponents: ["navigation-bar", "mega-menu"],
        libraryElementId: "mega-menu",
        actionType: "element",
        elementKind: "interactive_widget",
        elementOverrides: {
            widgetType: "mega-menu",
            title: "Mega Menu Navigation",
            subtitle: "Explore featured departments, seasonal drops, and bestsellers.",
        },
    },

    // Hero Layouts
    {
        id: "sec-hero-split",
        name: "Split Showcase Hero",
        category: "Hero",
        desc: "Text & CTA paired with product visual",
        requiredPlan: "pro",
        requiredComponents: ["hero-section", "heading", "button", "image"],
        actionType: "hero_variant",
        variantId: "split",
    },
    {
        id: "sec-hero-ecommerce",
        name: "E-Commerce Mosaic Hero",
        category: "Hero",
        desc: "Hero with 4 live featured item cards",
        requiredPlan: "pro",
        requiredComponents: ["hero-section", "product-card"],
        actionType: "hero_variant",
        variantId: "ecommerce",
    },
    {
        id: "sec-hero-centered",
        name: "Centered Gradient Hero",
        category: "Hero",
        desc: "Minimal centered conversion hero",
        requiredPlan: "pro",
        requiredComponents: ["hero-section", "heading", "button"],
        actionType: "hero_variant",
        variantId: "centered",
    },
    {
        id: "sec-hero-slider",
        name: "Multi-Slide Carousel Hero",
        category: "Hero",
        desc: "Rotating full-width campaign slides",
        requiredPlan: "pro",
        requiredComponents: ["hero-section", "image"],
        actionType: "hero_variant",
        variantId: "slider",
    },

    // Features
    {
        id: "sec-features-3col",
        name: "3-Column Feature Grid",
        category: "Features",
        desc: "Icons, headlines & short benefits",
        requiredPlan: "pro",
        requiredComponents: ["feature-cards", "icon"],
        libraryElementId: "feature-cards",
        actionType: "section",
        sectionType: "features",
        sectionLabel: "Feature Grid",
    },
    {
        id: "sec-cards-services",
        name: "Service Showcase Cards",
        category: "Features",
        desc: "Image cards with descriptions & CTAs",
        requiredPlan: "pro",
        requiredComponents: ["feature-cards", "image", "button"],
        libraryElementId: "feature-cards",
        actionType: "section",
        sectionType: "cards",
        sectionLabel: "Services Grid",
    },

    // Products
    {
        id: "sec-products-core",
        name: "Store Catalog Grid",
        category: "Products",
        desc: "Live store products showcase",
        requiredPlan: "pro",
        requiredComponents: ["product-grid", "product-card"],
        libraryElementId: "product-grid",
        actionType: "core_focus",
        sectionId: "products",
    },
    {
        id: "sec-products-compare",
        name: "Product Comparison Matrix",
        category: "Products",
        desc: "Compare tiers, specs & pricing",
        requiredPlan: "business_growth",
        requiredComponents: ["advanced-product-comparison", "product-card"],
        libraryElementId: "advanced-product-comparison",
        actionType: "element",
        elementKind: "commerce_widget",
        elementOverrides: {
            widgetType: "advanced-product-comparison",
            title: "Compare Product Editions",
            subtitle: "Side-by-side specifications for quick buyer decisions.",
        },
    },

    // Testimonials
    {
        id: "sec-testimonials-core",
        name: "Customer Reviews Strip",
        category: "Testimonials",
        desc: "Verified quotes & star ratings",
        requiredPlan: "pro",
        requiredComponents: ["testimonial-cards"],
        libraryElementId: "testimonial-cards",
        actionType: "core_focus",
        sectionId: "testimonials",
    },

    // Pricing
    {
        id: "sec-pricing-3tier",
        name: "3-Tier Pricing Table",
        category: "Pricing",
        desc: "Plans with highlighted popular tier",
        requiredPlan: "pro",
        requiredComponents: ["pricing-cards", "button"],
        libraryElementId: "pricing-cards",
        actionType: "section",
        sectionType: "pricing",
        sectionLabel: "Pricing Plans",
    },

    // Gallery & Logos
    {
        id: "sec-gallery-grid",
        name: "Lookbook Photo Gallery",
        category: "Gallery",
        desc: "Curated multi-image showcase",
        requiredPlan: "pro",
        requiredComponents: ["image-gallery", "image"],
        libraryElementId: "image-gallery",
        actionType: "section",
        sectionType: "gallery",
        sectionLabel: "Photo Gallery",
    },
    {
        id: "sec-logos-strip",
        name: "Partner Logo Strip",
        category: "Gallery",
        desc: "Press & brand trust badges",
        requiredPlan: "pro",
        requiredComponents: ["logo-showcase"],
        libraryElementId: "logo-showcase",
        actionType: "section",
        sectionType: "logos",
        sectionLabel: "Brand Partners",
    },

    // Team
    {
        id: "sec-team-grid",
        name: "Leadership Team Grid",
        category: "Team",
        desc: "Portraits, roles & bios",
        requiredPlan: "pro",
        requiredComponents: ["team-members", "image"],
        libraryElementId: "team-members",
        actionType: "section",
        sectionType: "team",
        sectionLabel: "Meet Our Team",
    },

    // FAQ
    {
        id: "sec-faq-accordion",
        name: "FAQ Accordion Section",
        category: "FAQ",
        desc: "Interactive expandable Q&A list",
        requiredPlan: "pro",
        requiredComponents: ["faq-accordion"],
        libraryElementId: "faq-accordion",
        actionType: "section",
        sectionType: "faq",
        sectionLabel: "Frequently Asked Questions",
    },

    // Contact & Booking
    {
        id: "sec-contact-form",
        name: "Contact & Inquiry Section",
        category: "Contact",
        desc: "Styled contact form with confirmation",
        requiredPlan: "pro",
        requiredComponents: ["contact-form", "button"],
        libraryElementId: "contact-form",
        actionType: "section",
        sectionType: "form",
        sectionLabel: "Contact Us",
    },
    {
        id: "sec-booking-widget",
        name: "Appointment Booking Section",
        category: "Contact",
        desc: "Schedule calls & store visits",
        requiredPlan: "business_growth",
        requiredComponents: ["booking-appointment", "button"],
        libraryElementId: "booking-appointment",
        actionType: "element",
        elementKind: "interactive_widget",
        elementOverrides: {
            widgetType: "booking-appointment",
            title: "Book an Appointment",
            subtitle: "Reserve a personalized session with our specialists.",
            buttonText: "Confirm Slot",
        },
    },

    // CTA
    {
        id: "sec-cta-banner",
        name: "Conversion CTA Banner",
        category: "CTA",
        desc: "Bold headline + dual buttons",
        requiredPlan: "pro",
        requiredComponents: ["hero-section", "heading", "button"],
        libraryElementId: "hero-section",
        actionType: "section",
        sectionType: "cta",
        sectionLabel: "Call To Action",
    },
    {
        id: "sec-cta-countdown",
        name: "Flash Sale Countdown CTA",
        category: "CTA",
        desc: "Urgency timer with promo CTA",
        requiredPlan: "business_growth",
        requiredComponents: ["countdown-timer", "button"],
        libraryElementId: "countdown-timer",
        actionType: "section",
        sectionType: "countdown",
        sectionLabel: "Flash Sale Timer",
    },

    // Footer
    {
        id: "sec-footer-classic",
        name: "Storefront Footer",
        category: "Footer",
        desc: "Navigation links, contact & copyright",
        requiredPlan: "pro",
        requiredComponents: ["footer-designs"],
        actionType: "core_focus",
        sectionId: "footer",
    },
];

export const PREBUILT_SECTIONS_CATALOG = RAW_PREBUILT_SECTIONS_CATALOG.filter(
    isRuntimeSupportedEntry
);

export function canUseSection(userPlan, section) {
    if (!section || !isRuntimeSupportedEntry(section)) return false;
    if (!canUseElement(userPlan, section.requiredPlan || "pro")) {
        return false;
    }
    const reqs = Array.isArray(section.requiredComponents) ? section.requiredComponents : [];
    for (const compId of reqs) {
        const comp = ELEMENTS_BY_ID.get(compId);
        if (comp && !canUseElement(userPlan, comp.requiredPlan)) {
            return false;
        }
    }
    return true;
}
