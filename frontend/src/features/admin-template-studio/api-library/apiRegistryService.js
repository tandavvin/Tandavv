// src/features/admin-template-studio/api-library/apiRegistryService.js
//
// Allowlisted API Library Registry for Tandavv Admin Template Studio.
// Only references verified backend routes and documented storefront state adapters.
// Zero secrets, credentials, or arbitrary external endpoints.

import { isValidBindingPath } from "./responseMapper";

export const STUDIO_API_CATEGORIES = [
    "All",
    "Products",
    "Categories",
    "Cart",
    "Orders",
    "Customers",
    "Store Information",
    "Search",
    "Authentication",
    "Forms",
    "Custom / Other",
];

const SAMPLE_PRODUCTS = [
    {
        _id: "prod-1",
        id: "prod-1",
        name: "Enterprise Strategy Audit",
        price: "₹45,000",
        category: "Advisory",
        badge: "Core",
        description: "Comprehensive technical and revenue architecture audit.",
        image: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=600&q=80",
        images: [
            {
                url: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=600&q=80",
            },
        ],
        status: "active",
    },
    {
        _id: "prod-2",
        id: "prod-2",
        name: "GTM Expansion Retainer",
        price: "₹85,000",
        category: "Strategy",
        badge: "Popular",
        description: "Monthly go-to-market execution and funnel optimization.",
        image: "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=600&q=80",
        images: [
            {
                url: "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=600&q=80",
            },
        ],
        status: "active",
    },
    {
        _id: "prod-3",
        id: "prod-3",
        name: "Leadership Enablement",
        price: "₹35,000",
        category: "Training",
        badge: "",
        description: "Team onboarding workshops and operational playbooks.",
        image: "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=600&q=80",
        images: [
            {
                url: "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=600&q=80",
            },
        ],
        status: "active",
    },
    {
        _id: "prod-4",
        id: "prod-4",
        name: "Brand Systems Kit",
        price: "₹24,500",
        category: "Advisory",
        badge: "New",
        description: "Reusable visual design language and UI kit.",
        image: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=600&q=80",
        images: [
            {
                url: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=600&q=80",
            },
        ],
        status: "active",
    },
];

export const STUDIO_API_SOURCES = [
    {
        id: "store-products",
        aliases: ["products.list"],
        name: "Store Catalog Products",
        category: "Products",
        method: "GET",
        endpoint: "/api/public/:slug",
        authRequired: "none",
        liveSupported: true,
        description: "Live active products resolved from the tenant's published storefront payload (`data.products.items`).",
        pathParams: ["slug"],
        queryParams: ["limit", "page", "sort", "category", "search"],
        requestBodySchema: null,
        responseSchema: {
            items: "Array<{ _id, name, price, category, description, image, badge, status }>",
            categories: "Array<string>",
        },
        capabilities: { pagination: true, filtering: true, sorting: true, search: true },
        defaultDataPath: "items",
        defaultMapping: {
            title: "name",
            image: "image",
            price: "price",
            description: "description",
            category: "category",
            _id: "_id",
        },
        sampleFields: [
            "items",
            "items[0].name",
            "items[0].price",
            "items[0].category",
            "items[0].description",
            "items[0].image",
            "items[0].images[0].url",
            "items[0]._id",
        ],
        samplePayload: {
            items: SAMPLE_PRODUCTS,
            categories: ["Advisory", "Strategy", "Training"],
        },
    },
    {
        id: "products.detail",
        name: "Single Product Details",
        category: "Products",
        method: "GET",
        endpoint: "/api/public/:slug",
        authRequired: "none",
        liveSupported: true,
        description: "Resolves an individual product record from the published storefront catalog by `productId`.",
        pathParams: ["slug"],
        queryParams: ["productId"],
        requestBodySchema: null,
        responseSchema: {
            product: "{ _id, name, price, category, description, image, badge, status }",
        },
        capabilities: { pagination: false, filtering: false, sorting: false, search: false },
        defaultDataPath: "product",
        defaultMapping: {
            title: "product.name",
            price: "product.price",
            description: "product.description",
            image: "product.image",
            category: "product.category",
        },
        sampleFields: [
            "product._id",
            "product.name",
            "product.price",
            "product.description",
            "product.category",
            "product.image",
        ],
        samplePayload: { product: SAMPLE_PRODUCTS[0] },
    },
    {
        id: "categories.list",
        name: "Store Product Categories",
        category: "Categories",
        method: "GET",
        endpoint: "/api/public/:slug",
        authRequired: "none",
        liveSupported: true,
        description: "Extracts distinct active product categories from the storefront catalog.",
        pathParams: ["slug"],
        queryParams: [],
        requestBodySchema: null,
        responseSchema: { categories: "Array<{ id, name, count }>" },
        capabilities: { pagination: false, filtering: false, sorting: false, search: false },
        defaultDataPath: "categories",
        defaultMapping: { items: "categories" },
        sampleFields: ["categories", "categories[0].name", "categories[0].count"],
        samplePayload: {
            categories: [
                { id: "advisory", name: "Advisory", count: 2 },
                { id: "strategy", name: "Strategy", count: 1 },
                { id: "training", name: "Training", count: 1 },
            ],
        },
    },
    {
        id: "search.products",
        name: "Product Search & Filters",
        category: "Search",
        method: "GET",
        endpoint: "/api/public/:slug",
        authRequired: "none",
        liveSupported: true,
        description: "Searches published storefront products by keyword, category, and sort order.",
        pathParams: ["slug"],
        queryParams: ["search", "category", "sort", "limit"],
        requestBodySchema: null,
        responseSchema: { items: "Array<Product>", total: "number" },
        capabilities: { pagination: true, filtering: true, sorting: true, search: true },
        defaultDataPath: "items",
        defaultMapping: { items: "items", title: "items[0].name", price: "items[0].price" },
        sampleFields: ["items", "total", "items[0].name", "items[0].price", "items[0].image"],
        samplePayload: { items: SAMPLE_PRODUCTS, total: SAMPLE_PRODUCTS.length },
    },
    {
        id: "store-config",
        aliases: ["store.info"],
        name: "Store Branding & Info",
        category: "Store Information",
        method: "GET",
        endpoint: "/api/public/:slug",
        authRequired: "none",
        liveSupported: true,
        description: "Live published storefront configuration: storeName, hero, footer, SEO metadata, and pages.",
        pathParams: ["slug"],
        queryParams: [],
        requestBodySchema: null,
        responseSchema: { storeName: "string", slug: "string", hero: "object", footer: "object" },
        capabilities: { pagination: false, filtering: false, sorting: false, search: false },
        defaultDataPath: "",
        defaultMapping: { title: "storeName", subtitle: "hero.subtitle" },
        sampleFields: ["storeName", "slug", "hero.title", "hero.subtitle", "footer.email"],
        samplePayload: {
            storeName: "Vanguard Advisory",
            slug: "vanguard",
            hero: {
                title: "Execution-first growth strategy",
                subtitle: "Synced directly from store config.",
            },
            footer: { email: "partners@vanguard.example" },
        },
    },
    {
        id: "store-cart",
        aliases: ["cart.state"],
        name: "Storefront Shopping Cart",
        category: "Cart",
        method: "GET",
        endpoint: "storefront:cart",
        authRequired: "none",
        liveSupported: false,
        description: "Tenant-isolated storefront visitor cart session (add, update quantity, remove, subtotal). No backend /api/cart route exists yet.",
        pathParams: ["slug"],
        queryParams: [],
        requestBodySchema: null,
        responseSchema: { items: "Array<CartItem>", subtotal: "number", count: "number" },
        capabilities: { pagination: false, filtering: false, sorting: false, search: false },
        defaultDataPath: "items",
        defaultMapping: { title: "title", subtitle: "subtitle", buttonText: "buttonText" },
        sampleFields: ["items", "subtotal", "count", "title", "subtitle", "buttonText"],
        samplePayload: {
            items: [{ ...SAMPLE_PRODUCTS[0], quantity: 1 }],
            subtotal: 45000,
            count: 1,
            title: "Your Shopping Bag",
            subtitle: "Items in your cart",
            buttonText: "Checkout Now",
        },
    },
    {
        id: "orders.summary",
        name: "Store Order Checkout Preview",
        category: "Orders",
        method: "GET",
        endpoint: "/api/public/:slug",
        authRequired: "store_customer",
        liveSupported: false,
        description: "Customer order history summary placeholder; backend storefront checkout order API is not yet mounted.",
        pathParams: ["slug"],
        queryParams: [],
        requestBodySchema: null,
        responseSchema: { orders: "Array<Order>" },
        capabilities: { pagination: true, filtering: false, sorting: false, search: false },
        defaultDataPath: "orders",
        defaultMapping: {},
        sampleFields: ["orders", "orders[0].orderNumber", "orders[0].total"],
        samplePayload: {
            orders: [{ orderNumber: "ORD-1001", total: "₹45,000", status: "Confirmed" }],
        },
    },
    {
        id: "store-auth",
        aliases: ["auth.login"],
        name: "Store Customer Login API",
        category: "Authentication",
        method: "POST",
        endpoint: "/api/store-auth/login",
        authRequired: "none",
        liveSupported: true,
        description: "Per-storefront visitor sign-in via HTTP-only cookies and refresh token rotation.",
        pathParams: [],
        queryParams: [],
        requestBodySchema: {
            storeId: "string",
            slug: "string",
            email: "string (required)",
            password: "string (required)",
        },
        responseSchema: { success: "boolean", customer: "{ _id, name, email }" },
        capabilities: { pagination: false, filtering: false, sorting: false, search: false },
        defaultDataPath: "customer",
        defaultMapping: { title: "title", subtitle: "subtitle", buttonText: "buttonText" },
        sampleFields: ["success", "customer.name", "customer.email", "title", "subtitle", "buttonText"],
        samplePayload: {
            success: true,
            customer: { name: "Demo Customer", email: "visitor@example.com" },
            title: "Sign In to Store Account",
            subtitle: "Manage orders and saved addresses",
            buttonText: "Sign In",
        },
    },
    {
        id: "auth.signup",
        name: "Store Customer Signup API",
        category: "Authentication",
        method: "POST",
        endpoint: "/api/store-auth/signup",
        authRequired: "none",
        liveSupported: true,
        description: "Registers a customer scoped to a specific tenant storefront via HTTP-only cookies.",
        pathParams: [],
        queryParams: [],
        requestBodySchema: {
            storeId: "string",
            slug: "string",
            name: "string (required)",
            email: "string (required)",
            password: "string (required, min 6)",
        },
        responseSchema: { success: "boolean", customer: "{ _id, name, email }" },
        capabilities: { pagination: false, filtering: false, sorting: false, search: false },
        defaultDataPath: "customer",
        defaultMapping: { title: "title", subtitle: "subtitle", buttonText: "buttonText" },
        sampleFields: ["success", "customer.name", "customer.email"],
        samplePayload: {
            success: true,
            customer: { name: "New Member", email: "member@example.com" },
            title: "Create Store Account",
            subtitle: "Join for faster checkout",
            buttonText: "Create Account",
        },
    },
    {
        id: "auth.me",
        name: "Store Customer Session Profile",
        category: "Authentication",
        method: "GET",
        endpoint: "/api/store-auth/me",
        authRequired: "store_customer",
        liveSupported: true,
        description: "Reads active customer profile scoped to `storeId` / `slug` via HTTP-only session cookie.",
        pathParams: [],
        queryParams: ["slug", "storeId"],
        requestBodySchema: null,
        responseSchema: { success: "boolean", customer: "{ _id, name, email }" },
        capabilities: { pagination: false, filtering: false, sorting: false, search: false },
        defaultDataPath: "customer",
        defaultMapping: { title: "customer.name", subtitle: "customer.email" },
        sampleFields: ["customer.name", "customer.email"],
        samplePayload: { customer: { name: "Active Customer", email: "customer@example.com" } },
    },
    {
        id: "customers.list",
        name: "Merchant Store Customers",
        category: "Customers",
        method: "GET",
        endpoint: "/api/store-auth/customers",
        authRequired: "admin",
        liveSupported: true,
        description: "Authenticated merchant/admin view of customer accounts scoped cleanly to the store.",
        pathParams: [],
        queryParams: [],
        requestBodySchema: null,
        responseSchema: { customers: "Array<{ _id, name, email, status }>" },
        capabilities: { pagination: true, filtering: true, sorting: false, search: true },
        defaultDataPath: "customers",
        defaultMapping: {},
        sampleFields: ["customers", "customers[0].name", "customers[0].email", "customers[0].status"],
        samplePayload: {
            customers: [{ _id: "cust-1", name: "Aarav S.", email: "aarav@example.com", status: "active" }],
        },
    },
    {
        id: "custom-webhook",
        aliases: ["forms.inquiry"],
        name: "Lead & Contact Form Handler",
        category: "Forms",
        method: "POST",
        endpoint: "storefront:inquiry",
        authRequired: "none",
        liveSupported: false,
        description: "Validates inquiry/newsletter fields locally and records submission feedback (dedicated backend inquiry route not mounted yet).",
        pathParams: [],
        queryParams: [],
        requestBodySchema: { name: "string", email: "string (required)", message: "string" },
        responseSchema: { status: "string", message: "string" },
        capabilities: { pagination: false, filtering: false, sorting: false, search: false },
        defaultDataPath: "",
        defaultMapping: { status: "status", message: "message" },
        sampleFields: ["status", "message"],
        samplePayload: { status: "received", message: "Inquiry submitted" },
    },
    {
        id: "custom.templates",
        name: "Platform Templates Catalog",
        category: "Custom / Other",
        method: "GET",
        endpoint: "/api/templates",
        authRequired: "none",
        liveSupported: true,
        description: "Public Tandavv template marketplace catalog.",
        pathParams: [],
        queryParams: [],
        requestBodySchema: null,
        responseSchema: { templates: "Array<Template>" },
        capabilities: { pagination: false, filtering: true, sorting: false, search: false },
        defaultDataPath: "templates",
        defaultMapping: {},
        sampleFields: ["templates", "templates[0].name", "templates[0].category"],
        samplePayload: {
            templates: [{ name: "Business Pro", category: "Corporate" }],
        },
    },
];

export function getApiSourceById(sourceId) {
    if (!sourceId || typeof sourceId !== "string") return null;
    return (
        STUDIO_API_SOURCES.find(
            (src) => src.id === sourceId || (Array.isArray(src.aliases) && src.aliases.includes(sourceId))
        ) || null
    );
}

const ALLOWED_METHODS = new Set(["GET", "POST", "PATCH", "PUT"]);
const SECRET_PARAM_PATTERN = /(secret|token|password|apikey|api_key|private|authorization|cookie)/i;

/**
 * Validate declarative API dataSource bindings before saving or executing.
 */
export function validateApiBindingConfig(dataSource) {
    const errors = [];
    if (!dataSource) return { valid: true, errors };
    if (typeof dataSource !== "object") {
        return { valid: false, errors: ["Invalid dataSource configuration object."] };
    }

    const srcId = dataSource.sourceId || dataSource.apiId;
    if (!srcId) {
        errors.push("API binding is missing a sourceId.");
        return { valid: false, errors };
    }

    const spec = getApiSourceById(srcId);
    if (!spec) {
        errors.push(`Unknown or unapproved API ID "${srcId}".`);
        return { valid: false, errors };
    }

    if (dataSource.method && String(dataSource.method).toUpperCase() !== spec.method) {
        errors.push(`HTTP method "${dataSource.method}" does not match "${spec.method}" for API "${spec.name}".`);
    }
    if (dataSource.method && !ALLOWED_METHODS.has(String(dataSource.method).toUpperCase())) {
        errors.push(`Unsupported HTTP method "${dataSource.method}".`);
    }

    if (dataSource.dataPath !== undefined && dataSource.dataPath !== "" && !isValidBindingPath(dataSource.dataPath)) {
        errors.push(`Invalid response dataPath "${dataSource.dataPath}".`);
    }

    const params = dataSource.params && typeof dataSource.params === "object" ? dataSource.params : {};
    for (const [k, v] of Object.entries(params)) {
        if (SECRET_PARAM_PATTERN.test(k)) {
            errors.push(`Restricted credential parameter "${k}" is not allowed in template bindings.`);
        }
        if (typeof v === "string" && /(eval\(|javascript:|<script)/i.test(v)) {
            errors.push(`Unsafe parameter value for "${k}".`);
        }
    }

    const bindings = dataSource.bindings || dataSource.mapping || {};
    if (bindings && typeof bindings === "object") {
        for (const [targetKey, pathExpr] of Object.entries(bindings)) {
            if (!pathExpr) continue;
            const rawPath = String(pathExpr).replace(/\{\{|\}\}/g, "").trim();
            if (!isValidBindingPath(rawPath)) {
                errors.push(`Invalid response mapping path "${pathExpr}" for field "${targetKey}".`);
            }
        }
    }

    return { valid: errors.length === 0, errors };
}
