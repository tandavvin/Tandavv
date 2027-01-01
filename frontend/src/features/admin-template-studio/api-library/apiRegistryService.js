// src/features/admin-template-studio/api-library/apiRegistryService.js
//
// Registry of reusable internal/external API data sources available to bind
// onto Admin Studio sections and elements.

export const STUDIO_API_SOURCES = [
    {
        id: "store-products",
        name: "Store Catalog Products",
        method: "GET",
        endpoint: "/api/public/:slug/products",
        description: "Live active products from the tenant's store catalog.",
        sampleFields: [
            "items",
            "items[0].name",
            "items[0].price",
            "items[0].category",
            "items[0].image",
        ],
        samplePayload: {
            items: [
                {
                    id: "prod-1",
                    name: "Enterprise Strategy Audit",
                    price: "₹45,000",
                    category: "Advisory",
                    badge: "Core",
                    image: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=600&q=80",
                },
                {
                    id: "prod-2",
                    name: "GTM Expansion Retainer",
                    price: "₹85,000",
                    category: "Strategy",
                    badge: "Popular",
                    image: "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=600&q=80",
                },
                {
                    id: "prod-3",
                    name: "Leadership Enablement",
                    price: "₹35,000",
                    category: "Training",
                    badge: "",
                    image: "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=600&q=80",
                },
            ],
        },
    },
    {
        id: "store-config",
        name: "Store Branding & Info",
        method: "GET",
        endpoint: "/api/public/:slug",
        description: "Store name, contact details, SEO title, and theme metadata.",
        sampleFields: ["storeName", "hero.title", "hero.subtitle", "footer.email"],
        samplePayload: {
            storeName: "Vanguard Advisory",
            hero: {
                title: "Execution-first growth strategy",
                subtitle: "Synced directly from store config.",
            },
            footer: { email: "partners@vanguard.example" },
        },
    },
    {
        id: "store-cart",
        name: "Storefront Shopping Cart",
        method: "GET",
        endpoint: "/api/public/:slug/cart",
        description: "Active customer bag subtotal, item count, and checkout trigger.",
        sampleFields: ["title", "subtitle", "buttonText"],
        samplePayload: {
            title: "Your Shopping Bag (2)",
            subtitle: "2 items ready for express checkout",
            buttonText: "Proceed to Pay",
        },
    },
    {
        id: "store-auth",
        name: "Store Customer Auth API",
        method: "POST",
        endpoint: "/api/store-auth/login",
        description: "Per-store customer authentication via HTTP-only session cookies.",
        sampleFields: ["title", "subtitle", "buttonText"],
        samplePayload: {
            title: "Sign In to Store Account",
            subtitle: "Manage orders and saved addresses",
            buttonText: "Sign In",
        },
    },
    {
        id: "custom-webhook",
        name: "Lead Form Submission API",
        method: "POST",
        endpoint: "/api/public/:slug/inquiries",
        description: "Sends form captures from Contact / Lead elements cleanly.",
        sampleFields: ["status", "message"],
        samplePayload: { status: "received", message: "Inquiry submitted" },
    },
];

export function getApiSourceById(sourceId) {
    return STUDIO_API_SOURCES.find((src) => src.id === sourceId) || null;
}
