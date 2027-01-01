// src/features/admin-template-studio/registry/sectionRegistry.js
//
// Admin Studio Sections Registry.
// Validates every section definition against the storefront runtime registry.

import {
    isRenderableCoreSection,
    isRenderableCustomSection,
} from "../../templates/runtime/registries/sectionRegistry";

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
