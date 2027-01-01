// src/features/admin-template-studio/registry/propertyRegistry.js
//
// Defines Inspector property tabs and schema hints per Studio node type.

export const PROPERTY_TABS = [
    { id: "content", label: "Content" },
    { id: "style", label: "Style" },
    { id: "layout", label: "Layout" },
    { id: "responsive", label: "Responsive" },
    { id: "data", label: "Data" },
    { id: "action", label: "Action" },
    { id: "advanced", label: "Advanced" },
];

export const TABS_BY_NODE_TYPE = {
    website: ["style", "advanced"],
    page: ["content", "advanced"],
    section: ["content", "style", "layout", "responsive", "data", "action", "advanced"],
    container: ["content", "style", "layout", "responsive", "data", "advanced"],
    element: ["content", "style", "layout", "responsive", "data", "action", "advanced"],
};

export const BACKGROUND_OPTIONS = [
    { value: "white", label: "White" },
    { value: "gray", label: "Soft Gray" },
    { value: "brand", label: "Brand Tint" },
    { value: "dark", label: "Dark" },
];

export const SPACING_OPTIONS = [
    { value: "compact", label: "Compact" },
    { value: "normal", label: "Normal" },
    { value: "spacious", label: "Spacious" },
];

export const LAYOUT_MODE_OPTIONS = [
    { value: "stack", label: "Vertical Stack" },
    { value: "grid-2", label: "Row (2 Columns)" },
    { value: "grid-3", label: "3 Columns" },
    { value: "grid-4", label: "4-Column Grid" },
    { value: "flex-wrap", label: "Flexbox Wrap" },
];

export const HERO_VARIANT_OPTIONS = [
    { value: "split", label: "Split Executive" },
    { value: "banner", label: "Full Banner" },
    { value: "centered", label: "Centered Focus" },
    { value: "gradient", label: "Gradient" },
    { value: "ecommerce", label: "Product Mosaic" },
    { value: "slider", label: "Slider" },
];
