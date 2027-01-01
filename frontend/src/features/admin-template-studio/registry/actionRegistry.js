// src/features/admin-template-studio/registry/actionRegistry.js
//
// Action handlers configurable on interactive buttons and elements in Admin Studio.

export const STUDIO_ACTIONS = [
    {
        id: "none",
        label: "No Action",
        description: "Static display without click navigation",
        requiresTarget: false,
    },
    {
        id: "navigate",
        label: "Navigate to Page",
        description: "Open another page inside this template",
        requiresTarget: true,
        targetPlaceholder: "/services",
    },
    {
        id: "scroll",
        label: "Scroll to Section",
        description: "Smoothly scroll to a section anchor on the page",
        requiresTarget: true,
        targetPlaceholder: "#products",
    },
    {
        id: "external",
        label: "Open External URL",
        description: "Navigate to an external HTTPS destination",
        requiresTarget: true,
        targetPlaceholder: "https://example.com",
    },
    {
        id: "submit_api",
        label: "Trigger API Action",
        description: "Invoke a bound endpoint from the API Library",
        requiresTarget: true,
        targetPlaceholder: "catalog-products",
    },
];

export const STUDIO_ACTION_BY_ID = new Map(
    STUDIO_ACTIONS.map((a) => [a.id, a])
);
