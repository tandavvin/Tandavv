// src/features/admin-template-studio/registry/elementRegistry.js
//
// Admin Studio Elements Registry.
// Each element defines runtime kind, defaults, AND its dynamic `propertySchema`
// consumed by PropertiesPanel so controls are driven by registry definitions.

import { isRenderableElementKind } from "../../templates/runtime/registries/componentRegistry";
import { ICON_OPTIONS } from "../../templates/shared/utils/iconMap";

const COMMON_TEXT_LAYOUT = [
    { tab: "layout", path: "layout.textAlign", label: "Alignment", type: "select", options: [{ value: "left", label: "Left" }, { value: "center", label: "Center" }, { value: "right", label: "Right" }] },
    { tab: "layout", path: "layout.paddingTop", label: "Padding Top", type: "text", placeholder: "8px" },
    { tab: "layout", path: "layout.paddingBottom", label: "Padding Bottom", type: "text", placeholder: "8px" },
    { tab: "layout", path: "layout.maxWidth", label: "Max Width", type: "text", placeholder: "100%" },
];

const COMMON_TYPOGRAPHY_STYLE = [
    { tab: "style", path: "styles.color", label: "Text Color", type: "color", defaultValue: "#0f172a" },
    { tab: "style", path: "styles.fontSize", label: "Font Size", type: "text", placeholder: "18px" },
    { tab: "style", path: "styles.fontWeight", label: "Font Weight", type: "select", options: [{ value: "", label: "Default" }, { value: "400", label: "Regular (400)" }, { value: "600", label: "Semibold (600)" }, { value: "700", label: "Bold (700)" }, { value: "800", label: "Extra Bold (800)" }] },
    { tab: "style", path: "styles.backgroundColor", label: "Background", type: "color", defaultValue: "#ffffff" },
    { tab: "style", path: "styles.borderRadius", label: "Border Radius", type: "text", placeholder: "12px" },
];

const RAW_STUDIO_ELEMENTS = [
    {
        id: "heading",
        label: "Heading",
        description: "Editable H1, H2, or H3 display title",
        category: "Text",
        iconName: "Heading1",
        elementKind: "heading",
        defaultData: {
            tag: "h2",
            eyebrow: "",
            text: "Section Heading",
            subtitle: "",
            align: "left",
        },
        defaultStyles: { color: "#0f172a" },
        defaultLayout: { paddingTop: "8px", paddingBottom: "8px", textAlign: "left" },
        propertySchema: [
            { tab: "content", path: "label", label: "Navigator Label", type: "text" },
            { tab: "content", path: "data.tag", label: "Heading Tag", type: "select", options: [{ value: "h1", label: "H1 (Display)" }, { value: "h2", label: "H2 (Section)" }, { value: "h3", label: "H3 (Subsection)" }] },
            { tab: "content", path: "data.eyebrow", label: "Eyebrow", type: "text", placeholder: "Optional badge" },
            { tab: "content", path: "data.text", label: "Heading Text", type: "textarea", rows: 2 },
            { tab: "content", path: "data.subtitle", label: "Supporting Subtitle", type: "textarea", rows: 2 },
            { tab: "content", path: "data.align", label: "Text Alignment", type: "select", options: [{ value: "left", label: "Left" }, { value: "center", label: "Center" }, { value: "right", label: "Right" }] },
            ...COMMON_TYPOGRAPHY_STYLE,
            ...COMMON_TEXT_LAYOUT,
        ],
    },
    {
        id: "paragraph",
        label: "Description",
        description: "Formatted paragraph text block",
        category: "Text",
        iconName: "AlignLeft",
        elementKind: "paragraph",
        defaultData: {
            text: "Write clear supporting copy describing your product, service, or value proposition.",
            align: "left",
            maxWidth: "680px",
        },
        defaultStyles: { color: "#475569" },
        defaultLayout: { paddingTop: "4px", paddingBottom: "8px", textAlign: "left" },
        propertySchema: [
            { tab: "content", path: "label", label: "Navigator Label", type: "text" },
            { tab: "content", path: "data.text", label: "Description Text", type: "textarea", rows: 4 },
            { tab: "content", path: "data.align", label: "Alignment", type: "select", options: [{ value: "left", label: "Left" }, { value: "center", label: "Center" }, { value: "right", label: "Right" }] },
            ...COMMON_TYPOGRAPHY_STYLE,
            ...COMMON_TEXT_LAYOUT,
        ],
    },
    {
        id: "button",
        label: "Button",
        description: "Primary action button with link or scroll action",
        category: "Actions",
        iconName: "MousePointer2",
        elementKind: "button",
        defaultData: {
            text: "Get Started",
            link: "#products",
            variant: "solid",
            size: "md",
            radius: "rounded-xl",
            align: "left",
            fullWidth: false,
        },
        defaultStyles: {},
        defaultLayout: { paddingTop: "8px", paddingBottom: "8px", textAlign: "left" },
        propertySchema: [
            { tab: "content", path: "label", label: "Navigator Label", type: "text" },
            { tab: "content", path: "data.text", label: "Button Label", type: "text" },
            { tab: "content", path: "data.variant", label: "Visual Variant", type: "select", options: [{ value: "solid", label: "Solid Brand" }, { value: "outline", label: "Outline" }, { value: "ghost", label: "Soft Ghost" }, { value: "dark", label: "Dark" }] },
            { tab: "content", path: "data.size", label: "Size", type: "select", options: [{ value: "sm", label: "Small" }, { value: "md", label: "Medium" }, { value: "lg", label: "Large" }] },
            { tab: "content", path: "data.icon", label: "Button Icon", type: "select", options: [{ value: "", label: "None" }, ...ICON_OPTIONS] },
            { tab: "content", path: "data.iconPosition", label: "Icon Placement", type: "select", showIf: (d) => Boolean(d?.data?.icon), options: [{ value: "left", label: "Left of Label" }, { value: "right", label: "Right of Label" }] },
            { tab: "content", path: "data.iconSize", label: "Icon Size", type: "text", showIf: (d) => Boolean(d?.data?.icon), placeholder: "14px" },
            { tab: "content", path: "data.iconSpacing", label: "Icon Spacing", type: "text", showIf: (d) => Boolean(d?.data?.icon), placeholder: "8px" },
            { tab: "content", path: "data.openInNewTab", label: "Open in New Tab", type: "toggle" },
            { tab: "content", path: "data.disabled", label: "Disabled State", type: "toggle" },
            { tab: "content", path: "data.align", label: "Alignment", type: "select", options: [{ value: "left", label: "Left" }, { value: "center", label: "Center" }, { value: "right", label: "Right" }] },
            { tab: "content", path: "data.fullWidth", label: "Full Width Button", type: "toggle" },
            ...COMMON_TYPOGRAPHY_STYLE,
            ...COMMON_TEXT_LAYOUT,
        ],
    },
    {
        id: "image",
        label: "Image",
        description: "Responsive photo or visual showcase",
        category: "Media",
        iconName: "Image",
        elementKind: "image",
        defaultData: {
            src: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=80",
            alt: "Featured visual",
            caption: "",
            ratio: "landscape",
            radius: "rounded-2xl",
        },
        defaultStyles: {},
        defaultLayout: { paddingTop: "8px", paddingBottom: "8px" },
        propertySchema: [
            { tab: "content", path: "label", label: "Navigator Label", type: "text" },
            { tab: "content", path: "data.src", label: "Image URL", type: "image", placeholder: "https://..." },
            { tab: "content", path: "data.alt", label: "Alt Text", type: "text" },
            { tab: "content", path: "data.caption", label: "Caption", type: "text" },
            { tab: "content", path: "data.ratio", label: "Aspect Ratio", type: "select", options: [{ value: "auto", label: "Auto" }, { value: "square", label: "Square (1:1)" }, { value: "landscape", label: "Landscape (16:10)" }, { value: "portrait", label: "Portrait (3:4)" }, { value: "wide", label: "Wide (21:9)" }] },
            { tab: "content", path: "data.objectFit", label: "Object Fit", type: "select", options: [{ value: "cover", label: "Cover" }, { value: "contain", label: "Contain" }, { value: "fill", label: "Fill" }, { value: "none", label: "None" }, { value: "scale-down", label: "Scale Down" }] },
            { tab: "content", path: "data.objectPosition", label: "Object Position", type: "select", options: [{ value: "center", label: "Center" }, { value: "top", label: "Top" }, { value: "bottom", label: "Bottom" }, { value: "left", label: "Left" }, { value: "right", label: "Right" }] },
            ...COMMON_TEXT_LAYOUT,
        ],
    },
    {
        id: "product-grid",
        label: "Product Grid",
        description: "Dynamic storefront catalog with pagination, filtering & sorting",
        category: "Commerce",
        iconName: "Store",
        elementKind: "commerce_widget",
        defaultData: {
            widgetType: "product-grid",
            title: "Featured Products",
            subtitle: "Curated items synced with your store catalog API.",
            buttonText: "View All",
            buttonLink: "#products",
            columns: 3,
            price: "₹1,499",
            pagination: { enabled: true, pageSize: 3 },
            filtering: { enabled: true, showCategoryPills: true },
            sorting: { enabled: true, defaultSort: "newest" },
            cardMapping: {
                showCategory: true,
                showPrice: true,
                showBadge: true,
                ctaText: "Add to Cart",
            },
        },
        defaultStyles: {},
        defaultLayout: { paddingTop: "12px", paddingBottom: "12px" },
        propertySchema: [
            { tab: "content", path: "label", label: "Navigator Label", type: "text" },
            { tab: "content", path: "data.title", label: "Grid Heading", type: "text" },
            { tab: "content", path: "data.subtitle", label: "Subtitle", type: "textarea", rows: 2 },
            { tab: "content", path: "data.columns", label: "Columns", type: "select", options: [{ value: 2, label: "2 Columns" }, { value: 3, label: "3 Columns" }, { value: 4, label: "4 Columns" }] },
            { tab: "content", path: "data.pagination.enabled", label: "Enable Pagination", type: "toggle" },
            { tab: "content", path: "data.pagination.pageSize", label: "Items Per Page", type: "number", min: 1, max: 24, showIf: (d) => d?.data?.pagination?.enabled },
            { tab: "content", path: "data.filtering.enabled", label: "Enable Filtering Controls", type: "toggle" },
            { tab: "content", path: "data.sorting.enabled", label: "Enable Sorting Controls", type: "toggle" },
            { tab: "content", path: "data.sorting.defaultSort", label: "Default Sort", type: "select", showIf: (d) => d?.data?.sorting?.enabled, options: [{ value: "newest", label: "Newest First" }, { value: "price_asc", label: "Price: Low to High" }, { value: "price_desc", label: "Price: High to Low" }, { value: "popular", label: "Most Popular" }] },
            { tab: "content", path: "data.cardMapping.showCategory", label: "Card: Show Category", type: "toggle" },
            { tab: "content", path: "data.cardMapping.showPrice", label: "Card: Show Price", type: "toggle" },
            { tab: "content", path: "data.cardMapping.showBadge", label: "Card: Show Badge", type: "toggle" },
            { tab: "content", path: "data.cardMapping.ctaText", label: "Card Button Text", type: "text" },
            ...COMMON_TYPOGRAPHY_STYLE,
            ...COMMON_TEXT_LAYOUT,
        ],
    },
    {
        id: "shopping-cart",
        label: "Shopping Cart",
        description: "Embedded storefront bag, subtotal & promo block",
        category: "Commerce",
        iconName: "ShoppingCart",
        elementKind: "commerce_widget",
        defaultData: {
            widgetType: "shopping-cart",
            title: "Your Shopping Bag",
            subtitle: "Review items before checkout.",
            buttonText: "Checkout Now",
            buttonLink: "/checkout",
            showSubtotal: true,
            showCoupon: true,
        },
        defaultStyles: {},
        defaultLayout: {},
        propertySchema: [
            { tab: "content", path: "label", label: "Navigator Label", type: "text" },
            { tab: "content", path: "data.title", label: "Cart Title", type: "text" },
            { tab: "content", path: "data.subtitle", label: "Subtitle", type: "text" },
            { tab: "content", path: "data.buttonText", label: "Checkout Button Label", type: "text" },
            { tab: "content", path: "data.showSubtotal", label: "Show Subtotal", type: "toggle" },
            { tab: "content", path: "data.showCoupon", label: "Show Promo Input", type: "toggle" },
            ...COMMON_TYPOGRAPHY_STYLE,
            ...COMMON_TEXT_LAYOUT,
        ],
    },
    {
        id: "store-login",
        label: "Customer Login",
        description: "Storefront customer sign-in & auth block",
        category: "Forms",
        iconName: "Lock",
        elementKind: "interactive_widget",
        defaultData: {
            widgetType: "store-login",
            title: "Customer Sign In",
            subtitle: "Access orders, saved addresses & wishlist.",
            buttonText: "Sign In",
            buttonLink: "#account",
            allowSignupToggle: true,
        },
        defaultStyles: {},
        defaultLayout: {},
        propertySchema: [
            { tab: "content", path: "label", label: "Navigator Label", type: "text" },
            { tab: "content", path: "data.title", label: "Card Heading", type: "text" },
            { tab: "content", path: "data.subtitle", label: "Subtitle", type: "textarea", rows: 2 },
            { tab: "content", path: "data.buttonText", label: "Submit Button Label", type: "text" },
            { tab: "content", path: "data.allowSignupToggle", label: "Allow Signup Switch", type: "toggle" },
            ...COMMON_TYPOGRAPHY_STYLE,
            ...COMMON_TEXT_LAYOUT,
        ],
    },
    {
        id: "icon",
        label: "Icon",
        description: "Scalable vector icon badge",
        category: "Media",
        iconName: "Star",
        elementKind: "icon",
        defaultData: {
            icon: "star",
            label: "",
            size: "lg",
            shape: "soft",
            align: "left",
        },
        defaultStyles: {},
        defaultLayout: {},
        propertySchema: [
            { tab: "content", path: "label", label: "Navigator Label", type: "text" },
            { tab: "content", path: "data.icon", label: "Icon Key", type: "select", options: [{ value: "star", label: "Star" }, { value: "bolt", label: "Bolt" }, { value: "shield", label: "Shield" }, { value: "chart", label: "Chart" }, { value: "globe", label: "Globe" }] },
            { tab: "content", path: "data.label", label: "Caption", type: "text" },
            { tab: "content", path: "data.size", label: "Size", type: "select", options: [{ value: "sm", label: "Small" }, { value: "md", label: "Medium" }, { value: "lg", label: "Large" }, { value: "xl", label: "XL" }] },
            ...COMMON_TYPOGRAPHY_STYLE,
            ...COMMON_TEXT_LAYOUT,
        ],
    },
    {
        id: "video",
        label: "Video",
        description: "Embedded YouTube, Vimeo, or MP4 player",
        category: "Media",
        iconName: "Video",
        elementKind: "video",
        defaultData: {
            url: "",
            title: "Product Walkthrough",
            caption: "",
            ratio: "16:9",
        },
        defaultStyles: {},
        defaultLayout: {},
        propertySchema: [
            { tab: "content", path: "label", label: "Navigator Label", type: "text" },
            { tab: "content", path: "data.url", label: "Video URL (YouTube / Vimeo / MP4)", type: "url", placeholder: "https://..." },
            { tab: "content", path: "data.title", label: "Title", type: "text" },
            { tab: "content", path: "data.caption", label: "Caption", type: "text" },
            ...COMMON_TEXT_LAYOUT,
        ],
    },
    {
        id: "badge",
        label: "Badge",
        description: "Compact eyebrow tag or highlight pill",
        category: "Text",
        iconName: "Tag",
        elementKind: "badge",
        defaultData: {
            text: "New Release",
            tone: "brand",
            pillStyle: "soft",
            align: "left",
        },
        defaultStyles: {},
        defaultLayout: {},
        propertySchema: [
            { tab: "content", path: "label", label: "Navigator Label", type: "text" },
            { tab: "content", path: "data.text", label: "Badge Text", type: "text" },
            { tab: "content", path: "data.tone", label: "Tone", type: "select", options: [{ value: "brand", label: "Brand" }, { value: "dark", label: "Dark" }, { value: "emerald", label: "Emerald" }, { value: "amber", label: "Amber" }, { value: "rose", label: "Rose" }] },
            { tab: "content", path: "data.align", label: "Alignment", type: "select", options: [{ value: "left", label: "Left" }, { value: "center", label: "Center" }, { value: "right", label: "Right" }] },
            ...COMMON_TEXT_LAYOUT,
        ],
    },
    {
        id: "list",
        label: "Checklist",
        description: "Structured bullet or check list",
        category: "Text",
        iconName: "ListChecks",
        elementKind: "list",
        defaultData: {
            heading: "Key Highlights",
            items: [
                { text: "Fast setup and custom branding" },
                { text: "Responsive desktop and mobile layout" },
                { text: "Ready for custom domain publishing" },
            ],
        },
        defaultStyles: {},
        defaultLayout: {},
        propertySchema: [
            { tab: "content", path: "label", label: "Navigator Label", type: "text" },
            { tab: "content", path: "data.heading", label: "List Heading", type: "text" },
            ...COMMON_TYPOGRAPHY_STYLE,
            ...COMMON_TEXT_LAYOUT,
        ],
    },
    {
        id: "divider",
        label: "Divider",
        description: "Horizontal line separator",
        category: "Structure",
        iconName: "Minus",
        elementKind: "divider",
        defaultData: { styleType: "solid", thickness: "1px", label: "" },
        defaultStyles: {},
        defaultLayout: { paddingTop: "8px", paddingBottom: "8px" },
        propertySchema: [
            { tab: "content", path: "data.styleType", label: "Line Style", type: "select", options: [{ value: "solid", label: "Solid" }, { value: "dashed", label: "Dashed" }, { value: "gradient", label: "Gradient" }] },
            { tab: "content", path: "data.thickness", label: "Thickness", type: "text", placeholder: "1px" },
            { tab: "content", path: "data.label", label: "Center Label (optional)", type: "text" },
            ...COMMON_TEXT_LAYOUT,
        ],
    },
    {
        id: "spacer",
        label: "Spacer",
        description: "Adjustable vertical spacing block",
        category: "Structure",
        iconName: "MoveVertical",
        elementKind: "spacer",
        defaultData: { height: "48px" },
        defaultStyles: {},
        defaultLayout: {},
        propertySchema: [
            { tab: "content", path: "data.height", label: "Height", type: "text", placeholder: "48px" },
            ...COMMON_TEXT_LAYOUT,
        ],
    },
    {
        id: "form",
        label: "Lead Form",
        description: "Interactive inquiry / newsletter form widget",
        category: "Forms",
        iconName: "Mail",
        elementKind: "interactive_widget",
        defaultData: {
            widgetType: "newsletter-form",
            title: "Stay in the loop",
            subtitle: "Receive product launches and insights.",
            placeholder: "you@company.com",
            buttonText: "Subscribe",
        },
        defaultStyles: {},
        defaultLayout: {},
        propertySchema: [
            { tab: "content", path: "label", label: "Navigator Label", type: "text" },
            { tab: "content", path: "data.title", label: "Form Heading", type: "text" },
            { tab: "content", path: "data.subtitle", label: "Subtitle", type: "textarea", rows: 2 },
            { tab: "content", path: "data.placeholder", label: "Input Placeholder", type: "text" },
            { tab: "content", path: "data.buttonText", label: "Submit Button Text", type: "text" },
            ...COMMON_TYPOGRAPHY_STYLE,
            ...COMMON_TEXT_LAYOUT,
        ],
    },
];

export const STUDIO_ELEMENTS = RAW_STUDIO_ELEMENTS.filter((item) =>
    isRenderableElementKind(item.elementKind)
);

export const STUDIO_ELEMENT_BY_ID = new Map(
    STUDIO_ELEMENTS.map((item) => [item.id, item])
);

export function findElementSchemaSpec(elementNode) {
    if (!elementNode) return null;
    if (elementNode.libraryElementId && STUDIO_ELEMENT_BY_ID.has(elementNode.libraryElementId)) {
        return STUDIO_ELEMENT_BY_ID.get(elementNode.libraryElementId);
    }
    const widgetType = elementNode?.data?.widgetType;
    if (widgetType) {
        const byWidget = STUDIO_ELEMENTS.find(
            (el) => el.defaultData?.widgetType === widgetType
        );
        if (byWidget) return byWidget;
    }
    return STUDIO_ELEMENTS.find((el) => el.elementKind === elementNode.kind) || null;
}
