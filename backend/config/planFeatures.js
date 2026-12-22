// config/planFeatures.js
//
// Centralized 50-element catalog & plan-based element access system.
// Starter: 20% (10/50 Basic), Pro Storefront: 80% (40/50), Business Growth: 100% (50/50).

const PLAN_LEVELS = {
    starter: 1,
    pro: 2,
    pro_storefront: 2,
    business_growth: 3,
};

const PLAN_FEATURES = {
    starter: {
        maxElements: 10,
        percentAccess: 20,
        allowedCategories: ["basic"],
    },
    pro: {
        maxElements: 40,
        percentAccess: 80,
        allowedCategories: ["basic", "standard", "commerce"],
    },
    pro_storefront: {
        maxElements: 40,
        percentAccess: 80,
        allowedCategories: ["basic", "standard", "commerce"],
    },
    business_growth: {
        maxElements: 50,
        percentAccess: 100,
        allowedCategories: ["basic", "standard", "commerce", "premium"],
    },
};

// Complete 50-element catalog matching TANDAVV subscription tiers
const ELEMENTS = [
    // A. Basic Elements — 10 elements (Starter, Pro, Business Growth)
    { id: "heading", name: "Heading", category: "basic", requiredPlan: "starter" },
    { id: "paragraph", name: "Paragraph", category: "basic", requiredPlan: "starter" },
    { id: "image", name: "Image", category: "basic", requiredPlan: "starter" },
    { id: "button", name: "Button", category: "basic", requiredPlan: "starter" },
    { id: "text-link", name: "Text Link", category: "basic", requiredPlan: "starter" },
    { id: "divider", name: "Divider", category: "basic", requiredPlan: "starter" },
    { id: "spacer", name: "Spacer", category: "basic", requiredPlan: "starter" },
    { id: "container", name: "Container", category: "basic", requiredPlan: "starter" },
    { id: "columns", name: "Columns", category: "basic", requiredPlan: "starter" },
    { id: "icon", name: "Icon", category: "basic", requiredPlan: "starter" },

    // B. Standard Website Elements — 15 elements (Pro Storefront & Business Growth)
    { id: "navigation-bar", name: "Navigation Bar", category: "standard", requiredPlan: "pro" },
    { id: "hero-section", name: "Hero Section", category: "standard", requiredPlan: "pro" },
    { id: "feature-cards", name: "Feature Cards", category: "standard", requiredPlan: "pro" },
    { id: "image-gallery", name: "Image Gallery", category: "standard", requiredPlan: "pro" },
    { id: "video-section", name: "Video Section", category: "standard", requiredPlan: "pro" },
    { id: "testimonial-cards", name: "Testimonial Cards", category: "standard", requiredPlan: "pro" },
    { id: "faq-accordion", name: "FAQ Accordion", category: "standard", requiredPlan: "pro" },
    { id: "contact-form", name: "Contact Form", category: "standard", requiredPlan: "pro" },
    { id: "newsletter-form", name: "Newsletter Form", category: "standard", requiredPlan: "pro" },
    { id: "statistics-counter", name: "Statistics Counter", category: "standard", requiredPlan: "pro" },
    { id: "logo-showcase", name: "Logo Showcase", category: "standard", requiredPlan: "pro" },
    { id: "pricing-cards", name: "Pricing Cards", category: "standard", requiredPlan: "pro" },
    { id: "team-members", name: "Team Members", category: "standard", requiredPlan: "pro" },
    { id: "blog-grid", name: "Blog Grid", category: "standard", requiredPlan: "pro" },
    { id: "footer-designs", name: "Footer Designs", category: "standard", requiredPlan: "pro" },

    // C. Storefront & Commerce Elements — 15 elements (Pro Storefront & Business Growth)
    { id: "product-card", name: "Product Card", category: "commerce", requiredPlan: "pro" },
    { id: "product-grid", name: "Product Grid", category: "commerce", requiredPlan: "pro" },
    { id: "product-carousel", name: "Product Carousel", category: "commerce", requiredPlan: "pro" },
    { id: "product-details", name: "Product Details", category: "commerce", requiredPlan: "pro" },
    { id: "product-variants-selector", name: "Product Variants Selector", category: "commerce", requiredPlan: "pro" },
    { id: "product-search", name: "Product Search", category: "commerce", requiredPlan: "pro" },
    { id: "category-navigation", name: "Category Navigation", category: "commerce", requiredPlan: "pro" },
    { id: "shopping-cart", name: "Shopping Cart", category: "commerce", requiredPlan: "pro" },
    { id: "cart-drawer", name: "Cart Drawer", category: "commerce", requiredPlan: "pro" },
    { id: "wishlist", name: "Wishlist", category: "commerce", requiredPlan: "pro" },
    { id: "product-filters", name: "Product Filters", category: "commerce", requiredPlan: "pro" },
    { id: "product-reviews", name: "Product Reviews", category: "commerce", requiredPlan: "pro" },
    { id: "related-products", name: "Related Products", category: "commerce", requiredPlan: "pro" },
    { id: "discount-banner", name: "Discount Banner", category: "commerce", requiredPlan: "pro" },
    { id: "checkout-section", name: "Checkout Section", category: "commerce", requiredPlan: "pro" },

    // D. Premium Business Elements — 10 elements (Business Growth only)
    { id: "mega-menu", name: "Mega Menu", category: "premium", requiredPlan: "business_growth" },
    { id: "advanced-product-comparison", name: "Advanced Product Comparison", category: "premium", requiredPlan: "business_growth" },
    { id: "countdown-timer", name: "Countdown Timer", category: "premium", requiredPlan: "business_growth" },
    { id: "promotional-popup", name: "Promotional Popup", category: "premium", requiredPlan: "business_growth" },
    { id: "advanced-search-filters", name: "Advanced Search & Filters", category: "premium", requiredPlan: "business_growth" },
    { id: "before-after-slider", name: "Before & After Slider", category: "premium", requiredPlan: "business_growth" },
    { id: "interactive-tabs", name: "Interactive Tabs", category: "premium", requiredPlan: "business_growth" },
    { id: "booking-appointment", name: "Booking & Appointment", category: "premium", requiredPlan: "business_growth" },
    { id: "advanced-analytics-widget", name: "Advanced Analytics Widget", category: "premium", requiredPlan: "business_growth" },
    { id: "custom-html-embed", name: "Custom HTML / Embed", category: "premium", requiredPlan: "business_growth" },
];

const ELEMENTS_BY_ID = new Map(ELEMENTS.map((el) => [el.id, el]));

const SECTION_TYPE_DEFAULT_ELEMENT = {
    countdown: "countdown-timer",
    pricing: "pricing-cards",
    faq: "faq-accordion",
    features: "feature-cards",
    gallery: "image-gallery",
    stats: "statistics-counter",
    team: "team-members",
    logos: "logo-showcase",
    form: "contact-form",
    cards: "feature-cards",
    cta: "hero-section",
};

const ELEMENT_KIND_DEFAULT_ID = {
    heading: "heading",
    paragraph: "paragraph",
    image: "image",
    button: "button",
    button_group: "button",
    text_link: "text-link",
    divider: "divider",
    spacer: "spacer",
    icon: "icon",
    icon_box: "icon",
    badge: "discount-banner",
    video: "video-section",
    card: "product-card",
    list: "feature-cards",
    alert: "discount-banner",
    socials: "footer-designs",
    custom_html: "custom-html-embed",
};

const normalizePlanKey = (plan) => {
    const clean = String(plan || "starter").trim().toLowerCase();
    return clean === "pro_storefront" ? "pro" : clean;
};

const canUseElement = (userPlan, requiredPlan) => {
    const userLevel = PLAN_LEVELS[normalizePlanKey(userPlan)] || 0;
    const requiredLevel = PLAN_LEVELS[normalizePlanKey(requiredPlan)] || Infinity;
    return userLevel >= requiredLevel;
};

const getElementById = (id) => {
    if (!id) return null;
    return ELEMENTS_BY_ID.get(String(id).trim().toLowerCase()) || null;
};

const getElementAccessSummary = (userPlan = "starter") => {
    const normalized = normalizePlanKey(userPlan);
    const cfg = PLAN_FEATURES[normalized] || PLAN_FEATURES.starter;
    return {
        effectivePlan: normalized,
        totalElements: ELEMENTS.length,
        maxElements: cfg.maxElements,
        lockedCount: Math.max(0, ELEMENTS.length - cfg.maxElements),
        percentAccess: cfg.percentAccess,
        allowedCategories: cfg.allowedCategories,
    };
};

const collectExistingCustomNodes = (existingStore) => {
    const existingSectionIds = new Set();
    const existingChildIds = new Set();

    const scanMap = (customMap) => {
        if (!customMap || typeof customMap !== "object") return;
        for (const [secId, cfg] of Object.entries(customMap)) {
            existingSectionIds.add(secId);
            if (Array.isArray(cfg?.elements)) {
                for (const child of cfg.elements) {
                    if (child?.id) existingChildIds.add(String(child.id));
                }
            }
        }
    };

    scanMap(existingStore?.customSections);
    if (Array.isArray(existingStore?.pages)) {
        for (const page of existingStore.pages) {
            scanMap(page?.custom);
        }
    }

    return { existingSectionIds, existingChildIds };
};

const resolveRequiredElementForNode = (node) => {
    if (!node || typeof node !== "object") return null;

    if (node.libraryElementId) {
        const direct = getElementById(node.libraryElementId);
        if (direct) return direct;
    }

    const kind = String(node.kind || "").trim().toLowerCase();
    if (kind && ELEMENT_KIND_DEFAULT_ID[kind]) {
        return getElementById(ELEMENT_KIND_DEFAULT_ID[kind]);
    }

    const secType = String(node.type || "").trim().toLowerCase();
    if (secType && SECTION_TYPE_DEFAULT_ELEMENT[secType]) {
        return getElementById(SECTION_TYPE_DEFAULT_ELEMENT[secType]);
    }

    return null;
};

/**
 * Validate newly inserted sections/elements against the store's active plan.
 * Existing restricted sections/elements created prior to a downgrade are preserved.
 */
const findRestrictedNewElement = (existingStore, update, effectivePlan) => {
    const { existingSectionIds, existingChildIds } =
        collectExistingCustomNodes(existingStore);

    const inspectCustomMap = (customMap) => {
        if (!customMap || typeof customMap !== "object") return null;

        for (const [secId, cfg] of Object.entries(customMap)) {
            if (!cfg || typeof cfg !== "object") continue;

            const isNewSection = !existingSectionIds.has(secId);
            if (isNewSection) {
                const requiredEl = resolveRequiredElementForNode(cfg);
                if (requiredEl && !canUseElement(effectivePlan, requiredEl.requiredPlan)) {
                    return requiredEl;
                }
            }

            if (Array.isArray(cfg.elements)) {
                for (const child of cfg.elements) {
                    if (!child || typeof child !== "object") continue;
                    const childId = child.id ? String(child.id) : "";
                    const isNewChild = isNewSection || !childId || !existingChildIds.has(childId);
                    if (!isNewChild) continue;

                    const requiredChildEl = resolveRequiredElementForNode(child);
                    if (
                        requiredChildEl &&
                        !canUseElement(effectivePlan, requiredChildEl.requiredPlan)
                    ) {
                        return requiredChildEl;
                    }
                }
            }
        }
        return null;
    };

    if (update?.customSections) {
        const restricted = inspectCustomMap(update.customSections);
        if (restricted) return restricted;
    }

    if (Array.isArray(update?.pages)) {
        for (const page of update.pages) {
            const restricted = inspectCustomMap(page?.custom);
            if (restricted) return restricted;
        }
    }

    return null;
};

module.exports = {
    PLAN_LEVELS,
    PLAN_FEATURES,
    ELEMENTS,
    canUseElement,
    getElementById,
    getElementAccessSummary,
    findRestrictedNewElement,
};
