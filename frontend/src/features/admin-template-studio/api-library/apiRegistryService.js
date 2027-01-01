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
        sampleFields: ["items[0].name", "items[0].price", "items[0].category", "items[0].image"],
        samplePayload: {
            items: [
                {
                    name: "Enterprise Strategy Audit",
                    price: "₹45,000",
                    category: "Advisory",
                    image: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=600&q=80",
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
        sampleFields: ["storeName", "footer.email", "footer.phone", "seo.title"],
        samplePayload: {
            storeName: "Vanguard Advisory",
            footer: { email: "partners@vanguard.example", phone: "+91 22 6120 4400" },
            seo: { title: "Vanguard Advisory" },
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
