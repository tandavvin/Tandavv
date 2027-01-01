// src/features/admin-template-studio/registry/sectionRegistry.js
//
// Admin Studio Sections Registry with declarative `propertySchema`.

import {
    isRenderableCoreSection,
    isRenderableCustomSection,
} from "../../templates/runtime/registries/sectionRegistry";

const SURFACE_FIELDS = [
    {
        tab: "style",
        path: "background",
        label: "Surface Background",
        type: "select",
        options: [
            { value: "white", label: "White" },
            { value: "gray", label: "Soft Gray" },
            { value: "brand", label: "Brand Tint" },
            { value: "dark", label: "Dark" },
        ],
    },
    {
        tab: "layout",
        path: "spacing",
        label: "Section Padding",
        type: "select",
        options: [
            { value: "compact", label: "Compact" },
            { value: "normal", label: "Normal" },
            { value: "spacious", label: "Spacious" },
        ],
    },
];

const RAW_STUDIO_SECTIONS = [
    {
        id: "hero",
        label: "Hero Section",
        description: "Headline, supporting copy, CTA buttons, and visual",
        category: "Core",
        iconName: "PanelsTopLeft",
        kind: "core",
        coreId: "hero",
        defaults: {
            variant: "split",
            visible: true,
            eyebrow: "Featured Highlight",
            title: "Build modern digital experiences faster",
            subtitle:
                "Customize headlines, buttons, and media right inside the Admin Template Studio.",
            buttonText: "Explore Now",
            buttonLink: "#products",
            secondaryButtonText: "Learn More",
            secondaryButtonLink: "#about",
            heroImg:
                "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80",
        },
        propertySchema: [
            {
                tab: "content",
                path: "variant",
                label: "Hero Layout Variant",
                type: "select",
                options: [
                    { value: "split", label: "Split Executive" },
                    { value: "banner", label: "Full Banner" },
                    { value: "centered", label: "Centered Focus" },
                    { value: "gradient", label: "Gradient" },
                    { value: "ecommerce", label: "Product Mosaic" },
                    { value: "slider", label: "Slider" },
                ],
            },
            { tab: "content", path: "eyebrow", label: "Eyebrow", type: "text" },
            { tab: "content", path: "title", label: "Headline", type: "textarea", rows: 2 },
            { tab: "content", path: "subtitle", label: "Description", type: "textarea", rows: 3 },
            { tab: "content", path: "buttonText", label: "Primary Button Text", type: "text" },
            { tab: "content", path: "buttonLink", label: "Primary Button Link", type: "text" },
            { tab: "content", path: "heroImg", label: "Hero Image URL", type: "image" },
            ...SURFACE_FIELDS,
        ],
    },
    {
        id: "navbar",
        label: "Navbar Section",
        description: "Storefront header, logo, navigation links, and CTAs",
        category: "Core",
        iconName: "PanelTop",
        kind: "core",
        coreId: "navbar",
        defaults: {
            logoName: "Brand Studio",
            backgroundColor: "white",
            navPosition: "start",
            enableUnderlineAnimation: true,
            showLoginButton: true,
            showSignUpButton: true,
            signUpText: "Get Started",
        },
        propertySchema: [
            { tab: "content", path: "logoName", label: "Brand / Logo Name", type: "text" },
            { tab: "content", path: "signUpText", label: "CTA Button Text", type: "text" },
            { tab: "content", path: "signUpLink", label: "CTA Button Link", type: "text" },
            { tab: "content", path: "showLoginButton", label: "Show Login Button", type: "toggle" },
            { tab: "content", path: "enableSearch", label: "Enable Search Input", type: "toggle" },
            { tab: "content", path: "enableCartBadge", label: "Enable Cart Icon", type: "toggle" },
            { tab: "layout", path: "isSticky", label: "Sticky Navbar", type: "toggle" },
        ],
    },
    {
        id: "products",
        label: "Products Section",
        description: "Catalog cards grid synced with store items",
        category: "Commerce",
        iconName: "ShoppingBag",
        kind: "core",
        coreId: "products",
        defaults: {
            visible: true,
            eyebrow: "Catalog",
            sectionTitle: "Featured Offerings",
            subtitle: "Showcase products, packages, or services cleanly.",
            columns: 3,
            buttonText: "View Details",
        },
        propertySchema: [
            { tab: "content", path: "eyebrow", label: "Eyebrow", type: "text" },
            { tab: "content", path: "sectionTitle", label: "Section Title", type: "text" },
            { tab: "content", path: "subtitle", label: "Subtitle", type: "textarea", rows: 2 },
            { tab: "content", path: "columns", label: "Columns", type: "select", options: [{ value: 2, label: "2 Columns" }, { value: 3, label: "3 Columns" }, { value: 4, label: "4 Columns" }] },
            { tab: "content", path: "buttonText", label: "Card Button Text", type: "text" },
            ...SURFACE_FIELDS,
        ],
    },
    {
        id: "features",
        label: "Features Section",
        description: "Multi-column highlight grid with icons",
        category: "Content",
        iconName: "Sparkles",
        kind: "custom",
        sectionType: "features",
        defaults: {
            type: "features",
            eyebrow: "Why Choose Us",
            heading: "Designed for conversion and clarity",
            subtitle: "Highlight core benefits with crisp iconography.",
            columns: 3,
            background: "white",
            spacing: "normal",
            items: [
                {
                    icon: "bolt",
                    title: "Fast Performance",
                    description: "Sub-second storefronts optimized for mobile visitors.",
                },
                {
                    icon: "shield",
                    title: "Enterprise Security",
                    description: "Tenant isolation and reliable SSL hosting included.",
                },
                {
                    icon: "chart",
                    title: "Built-In Analytics",
                    description: "Track visits, engagement, and orders in real time.",
                },
            ],
        },
        propertySchema: [
            { tab: "content", path: "eyebrow", label: "Eyebrow", type: "text" },
            { tab: "content", path: "heading", label: "Heading", type: "text" },
            { tab: "content", path: "subtitle", label: "Subtitle", type: "textarea", rows: 2 },
            { tab: "content", path: "columns", label: "Columns", type: "select", options: [{ value: 2, label: "2 Columns" }, { value: 3, label: "3 Columns" }, { value: 4, label: "4 Columns" }] },
            ...SURFACE_FIELDS,
        ],
    },
    {
        id: "testimonials",
        label: "Testimonials Section",
        description: "Customer quotes, ratings, and social proof",
        category: "Social Proof",
        iconName: "MessageSquareQuote",
        kind: "core",
        coreId: "testimonials",
        defaults: {
            visible: true,
            eyebrow: "Client Feedback",
            sectionTitle: "Trusted by growing teams",
            layout: "cards",
            background: "gray",
        },
        propertySchema: [
            { tab: "content", path: "eyebrow", label: "Eyebrow", type: "text" },
            { tab: "content", path: "sectionTitle", label: "Heading", type: "text" },
            { tab: "content", path: "layout", label: "Layout Style", type: "select", options: [{ value: "cards", label: "Cards" }, { value: "quotes", label: "Editorial Quotes" }] },
            ...SURFACE_FIELDS,
        ],
    },
    {
        id: "faq",
        label: "FAQ Section",
        description: "Expandable frequently asked questions accordion",
        category: "Content",
        iconName: "CircleHelp",
        kind: "custom",
        sectionType: "faq",
        defaults: {
            type: "faq",
            eyebrow: "FAQ",
            heading: "Frequently Asked Questions",
            subtitle: "Clear answers before customers reach out.",
            background: "white",
            spacing: "normal",
            items: [
                {
                    question: "How quickly can we launch?",
                    answer: "Publish your storefront in minutes with zero code.",
                },
                {
                    question: "Can we connect a custom domain?",
                    answer: "Yes, Pro and Business Growth plans support branded domains.",
                },
            ],
        },
        propertySchema: [
            { tab: "content", path: "eyebrow", label: "Eyebrow", type: "text" },
            { tab: "content", path: "heading", label: "Heading", type: "text" },
            { tab: "content", path: "subtitle", label: "Subtitle", type: "textarea", rows: 2 },
            { tab: "content", path: "openFirst", label: "Expand First Question", type: "toggle" },
            ...SURFACE_FIELDS,
        ],
    },
    {
        id: "pricing",
        label: "Pricing Section",
        description: "Tiered plans and feature comparison cards",
        category: "Conversion",
        iconName: "BadgeIndianRupee",
        kind: "custom",
        sectionType: "pricing",
        defaults: {
            type: "pricing",
            eyebrow: "Pricing",
            heading: "Transparent Plans",
            subtitle: "Start simple and upgrade as you grow.",
            background: "gray",
            spacing: "normal",
            plans: [
                {
                    name: "Starter",
                    price: "₹0",
                    period: "/ month",
                    features: "Essential storefront\nCustom branding",
                    buttonText: "Get Started",
                    buttonLink: "#cta",
                },
                {
                    name: "Growth",
                    price: "₹4,999",
                    period: "/ month",
                    highlighted: true,
                    badge: "Popular",
                    features: "Custom domain\nPriority support\nUnlimited pages",
                    buttonText: "Choose Growth",
                    buttonLink: "#cta",
                },
            ],
        },
        propertySchema: [
            { tab: "content", path: "eyebrow", label: "Eyebrow", type: "text" },
            { tab: "content", path: "heading", label: "Heading", type: "text" },
            { tab: "content", path: "subtitle", label: "Subtitle", type: "textarea", rows: 2 },
            ...SURFACE_FIELDS,
        ],
    },
    {
        id: "cta",
        label: "CTA Banner",
        description: "High-contrast call-to-action strip",
        category: "Conversion",
        iconName: "Megaphone",
        kind: "custom",
        sectionType: "cta",
        defaults: {
            type: "cta",
            heading: "Ready to launch your storefront?",
            subtitle: "Start customizing every section and go live today.",
            buttonText: "Book a Demo",
            buttonLink: "/contact",
            style: "brand",
            align: "center",
            spacing: "normal",
        },
        propertySchema: [
            { tab: "content", path: "heading", label: "Headline", type: "text" },
            { tab: "content", path: "subtitle", label: "Subtitle", type: "textarea", rows: 2 },
            { tab: "content", path: "buttonText", label: "Button Label", type: "text" },
            { tab: "content", path: "buttonLink", label: "Button Link", type: "text" },
            { tab: "style", path: "style", label: "Banner Theme", type: "select", options: [{ value: "brand", label: "Brand" }, { value: "dark", label: "Dark" }, { value: "light", label: "Light" }] },
            { tab: "layout", path: "align", label: "Alignment", type: "select", options: [{ value: "left", label: "Left" }, { value: "center", label: "Center" }] },
            SURFACE_FIELDS[1],
        ],
    },
    {
        id: "form",
        label: "Contact Form Section",
        description: "Lead capture form with message confirmation",
        category: "Conversion",
        iconName: "Mail",
        kind: "custom",
        sectionType: "form",
        defaults: {
            type: "form",
            eyebrow: "Get in Touch",
            heading: "Send us a message",
            buttonText: "Submit Inquiry",
            successMessage: "Thank you! We will respond within one business day.",
            background: "gray",
            spacing: "normal",
        },
        propertySchema: [
            { tab: "content", path: "eyebrow", label: "Eyebrow", type: "text" },
            { tab: "content", path: "heading", label: "Heading", type: "text" },
            { tab: "content", path: "buttonText", label: "Submit Button Text", type: "text" },
            { tab: "content", path: "successMessage", label: "Success Message", type: "text" },
            ...SURFACE_FIELDS,
        ],
    },
    {
        id: "footer",
        label: "Footer Section",
        description: "Navigation links, contact info, and copyright",
        category: "Core",
        iconName: "PanelBottom",
        kind: "core",
        coreId: "footer",
        defaults: {
            visible: true,
            backgroundColor: "slate",
            description: "Crafted with TANDAVV Website Builder.",
        },
        propertySchema: [
            { tab: "content", path: "logoName", label: "Brand Name", type: "text" },
            { tab: "content", path: "description", label: "Footer Tagline", type: "textarea", rows: 2 },
            { tab: "content", path: "email", label: "Contact Email", type: "text" },
            { tab: "content", path: "phone", label: "Phone", type: "text" },
            { tab: "style", path: "backgroundColor", label: "Footer Theme", type: "select", options: [{ value: "slate", label: "Dark Slate" }, { value: "white", label: "Light" }, { value: "gray", label: "Soft Gray" }] },
        ],
    },
];

export const STUDIO_SECTIONS = RAW_STUDIO_SECTIONS.filter((item) =>
    item.kind === "core"
        ? isRenderableCoreSection(item.coreId)
        : isRenderableCustomSection(item.sectionType)
);

export const STUDIO_SECTION_BY_ID = new Map(
    STUDIO_SECTIONS.map((item) => [item.id, item])
);

export function findSectionSchemaSpec(sectionId, sectionData) {
    if (sectionId && STUDIO_SECTION_BY_ID.has(sectionId)) {
        return STUDIO_SECTION_BY_ID.get(sectionId);
    }
    const secType = sectionData?.type;
    if (secType && STUDIO_SECTION_BY_ID.has(secType)) {
        return STUDIO_SECTION_BY_ID.get(secType);
    }
    return null;
}
