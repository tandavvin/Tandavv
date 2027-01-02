// src/features/admin-template-studio/registry/actionRegistry.js
//
// Allowlisted Action Registry for interactive buttons, links, cards, and forms
// in Admin Template Studio & published storefront runtimes.

import { isValidBindingPath } from "../api-library/responseMapper";

export const STUDIO_ACTIONS = [
    {
        id: "none",
        label: "No Action",
        description: "Static display without click interaction",
        requiresTarget: false,
        configFields: [],
    },
    {
        id: "navigate",
        label: "Navigate to Page",
        description: "Navigate to another page inside this website",
        requiresTarget: true,
        targetPlaceholder: "/services",
        configFields: ["target", "openInNewTab"],
    },
    {
        id: "navigate_product",
        label: "Navigate to Product Details",
        description: "Open a specific product detail page (supports {{item._id}})",
        requiresTarget: true,
        targetPlaceholder: "{{item._id}}",
        configFields: ["productId"],
    },
    {
        id: "add_to_cart",
        label: "Add to Cart",
        description: "Add the referenced product (or {{item._id}}) into the store cart",
        requiresTarget: false,
        configFields: ["productId", "quantity", "feedbackText"],
    },
    {
        id: "remove_from_cart",
        label: "Remove from Cart",
        description: "Remove an item from the storefront visitor cart",
        requiresTarget: false,
        configFields: ["productId"],
    },
    {
        id: "update_cart_qty",
        label: "Update Cart Quantity",
        description: "Increment or set cart item quantity",
        requiresTarget: false,
        configFields: ["productId", "delta"],
    },
    {
        id: "submit_form",
        label: "Submit Form / Inquiry",
        description: "Validate form fields and trigger form submission feedback",
        requiresTarget: false,
        configFields: ["successMessage", "errorMessage"],
    },
    {
        id: "search_products",
        label: "Search Products",
        description: "Filter/search products by keyword or navigate to #products",
        requiresTarget: true,
        targetPlaceholder: "#products",
        configFields: ["target", "query"],
    },
    {
        id: "scroll",
        label: "Scroll to Section",
        description: "Smoothly scroll to a section anchor (#sectionId)",
        requiresTarget: true,
        targetPlaceholder: "#products",
        configFields: ["target"],
    },
    {
        id: "external",
        label: "Open External Link",
        description: "Navigate safely to an external HTTPS/HTTP destination",
        requiresTarget: true,
        targetPlaceholder: "https://example.com",
        configFields: ["target", "openInNewTab"],
    },
    {
        id: "login",
        label: "Customer Login Modal",
        description: "Open storefront customer authentication / sign-in modal",
        requiresTarget: false,
        configFields: [],
    },
    {
        id: "logout",
        label: "Customer Logout",
        description: "Sign out the current storefront customer cleanly",
        requiresTarget: false,
        configFields: [],
    },
    {
        id: "submit_api",
        label: "Trigger Registered API",
        description: "Execute an allowlisted endpoint from the API Library",
        requiresTarget: true,
        targetPlaceholder: "store-products",
        configFields: ["target", "feedbackText"],
    },
];

export const STUDIO_ACTION_BY_ID = new Map(
    STUDIO_ACTIONS.map((a) => [a.id, a])
);

const ACTION_ALIAS_MAP = new Map([
    ["link", "navigate"],
    ["page", "navigate"],
    ["addToCart", "add_to_cart"],
    ["removeFromCart", "remove_from_cart"],
    ["updateCartQty", "update_cart_qty"],
    ["submitForm", "submit_form"],
    ["searchProducts", "search_products"],
    ["navigateProduct", "navigate_product"],
]);

export function normalizeActionType(rawType) {
    if (!rawType) return "none";
    if (STUDIO_ACTION_BY_ID.has(rawType)) return rawType;
    return ACTION_ALIAS_MAP.get(rawType) || rawType;
}

/**
 * Validate declarative action config (no arbitrary URLs, eval, or unknown action types).
 */
export function validateActionConfig(action) {
    const errors = [];
    if (!action) return { valid: true, errors };
    if (typeof action !== "object") {
        return { valid: false, errors: ["Invalid action object."] };
    }

    const type = normalizeActionType(action.type || "none");
    if (!STUDIO_ACTION_BY_ID.has(type)) {
        errors.push(`Unknown action type "${action.type}".`);
        return { valid: false, errors };
    }

    const target = action.target ?? action.config?.target ?? "";
    if (type === "external" && target) {
        if (!/^https?:\/\//i.test(String(target).trim())) {
            errors.push(`External URL action must begin with http:// or https://.`);
        }
    }
    if (typeof target === "string" && /(javascript:|vbscript:|eval\()/i.test(target)) {
        errors.push(`Unsafe action target "${target}".`);
    }

    const cfg = action.config && typeof action.config === "object" ? action.config : {};
    for (const [key, val] of Object.entries(cfg)) {
        if (typeof val === "string" && val.includes("{{")) {
            const innerTokens = Array.from(val.matchAll(/\{\{([^}]+)\}\}/g));
            for (const m of innerTokens) {
                if (!isValidBindingPath(m[1].trim())) {
                    errors.push(`Invalid dynamic expression "{{${m[1]}}}" in action.${key}.`);
                }
            }
        } else if (typeof val === "string" && /(javascript:|eval\()/i.test(val)) {
            errors.push(`Unsafe value in action config "${key}".`);
        }
    }

    return { valid: errors.length === 0, errors };
}
