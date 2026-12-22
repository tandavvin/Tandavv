// frontend/src/Editor/elementCatalog.js
// Central library of website elements, section designs, safe inline CSS parser,
// and builder defaults shared across AddComponentTab, Storefront, and PropertiesInspector.

export const DEFAULT_ELEMENT_DATA = {
    heading: {
        tag: "h2",
        eyebrow: "",
        text: "Crafted for modern businesses",
        subtitle: "Add a supporting subheading to clarify your message.",
        align: "center",
    },
    paragraph: {
        text: "Share your brand story, describe key benefits, or write helpful details for your visitors. Double-click or use Properties to style typography, colors, and spacing.",
        align: "left",
        maxWidth: "720px",
    },
    badge: {
        text: "New Arrival · Limited Offer",
        tone: "brand",
        pillStyle: "soft",
        align: "center",
        link: "",
    },
    button: {
        text: "Get Started Now",
        link: "#products",
        variant: "solid",
        size: "md",
        radius: "rounded-full",
        align: "center",
        fullWidth: false,
        secondaryText: "",
        secondaryLink: "#about",
        secondaryVariant: "outline",
    },
    button_group: {
        text: "Shop Collection",
        link: "#products",
        variant: "solid",
        size: "md",
        radius: "rounded-full",
        align: "center",
        fullWidth: false,
        secondaryText: "Learn More",
        secondaryLink: "#about",
        secondaryVariant: "outline",
    },
    text_link: {
        text: "Explore collection ->",
        link: "#products",
        underline: true,
        align: "left",
    },
    icon: {
        icon: "sparkles",
        label: "",
        size: "lg",
        shape: "soft",
        align: "center",
    },
    commerce_widget: {
        widgetType: "product-grid",
        title: "Featured Products",
        subtitle: "Curated storefront collection synced with your catalog.",
        price: "₹1,499",
        placeholder: "Search products...",
        buttonText: "Add to Cart",
        buttonLink: "#products",
        align: "left",
    },
    interactive_widget: {
        widgetType: "interactive-tabs",
        title: "Interactive Showcase",
        subtitle: "Engage shoppers with dynamic sections.",
        placeholder: "Enter your email address",
        buttonText: "Get Started",
        buttonLink: "#products",
        align: "left",
    },
    custom_html: {
        title: "Custom Embed Widget",
        html: "<div class=\"p-6 rounded-xl border border-gray-200 bg-gray-50\">Custom Widget Area</div>",
        caption: "Sandboxed custom markup block",
    },
    image: {
        src: "",
        alt: "Showcase visual",
        caption: "",
        link: "",
        ratio: "landscape",
        radius: "rounded-2xl",
        objectFit: "cover",
        align: "center",
    },
    video: {
        src: "",
        poster: "",
        title: "Product Walkthrough",
        caption: "Embed a YouTube link, Vimeo URL, or direct .mp4 video.",
        aspectRatio: "16:9",
        controls: true,
        autoplay: false,
        muted: true,
    },
    card: {
        badge: "Featured",
        image: "",
        title: "Showcase Content Card",
        subtitle: "Highlight a flagship service, collection, or story with customizable media and action button.",
        price: "",
        buttonText: "Explore More",
        buttonLink: "#products",
        cardStyle: "elevated",
        align: "left",
    },
    icon_box: {
        icon: "sparkles",
        title: "Built for Conversion",
        text: "Modular layouts, clean typography, and mobile-ready spacing out of the box.",
        align: "left",
        cardStyle: "bordered",
    },
    list: {
        title: "What's Included",
        styleType: "check",
        align: "left",
        items: [
            { text: "Fast-loading responsive design" },
            { text: "Editable fonts, colors, and spacing" },
            { text: "One-click live publishing" },
        ],
    },
    alert: {
        tone: "info",
        title: "Limited Time Launch Offer",
        text: "Enjoy complimentary express delivery on orders over ₹999 this week.",
        buttonText: "Shop Now",
        buttonLink: "#products",
    },
    divider: {
        styleType: "solid",
        label: "",
        thickness: "1px",
        width: "100%",
        color: "",
    },
    spacer: {
        height: "56px",
    },
    socials: {
        heading: "Connect With Us",
        align: "center",
        pillStyle: "circle",
        items: [
            { platform: "instagram", url: "https://instagram.com", label: "Instagram" },
            { platform: "twitter", url: "https://x.com", label: "X" },
            { platform: "linkedin", url: "https://linkedin.com", label: "LinkedIn" },
            { platform: "youtube", url: "https://youtube.com", label: "YouTube" },
        ],
    },
};

export const ELEMENT_KIND_OPTIONS = [
    { value: "heading", label: "Heading" },
    { value: "paragraph", label: "Paragraph" },
    { value: "badge", label: "Badge / Pill" },
    { value: "button", label: "Button" },
    { value: "button_group", label: "Button Group" },
    { value: "text_link", label: "Text Link" },
    { value: "image", label: "Image" },
    { value: "icon", label: "Icon" },
    { value: "video", label: "Video Embed" },
    { value: "card", label: "Showcase Card" },
    { value: "icon_box", label: "Icon Box" },
    { value: "list", label: "Bullet / Check List" },
    { value: "alert", label: "Alert / Notice Banner" },
    { value: "divider", label: "Divider" },
    { value: "spacer", label: "Spacer" },
    { value: "socials", label: "Social Links" },
    { value: "commerce_widget", label: "Commerce Widget" },
    { value: "interactive_widget", label: "Interactive Widget" },
    { value: "custom_html", label: "Custom HTML / Embed" },
];

export const ELEMENT_LABELS = Object.fromEntries(
    ELEMENT_KIND_OPTIONS.map((o) => [o.value, o.label])
);

const clone = (val) => JSON.parse(JSON.stringify(val));

export function makeElementData(kind = "heading", overrides = {}) {
    const safeKind = DEFAULT_ELEMENT_DATA[kind] ? kind : "heading";
    return {
        ...clone(DEFAULT_ELEMENT_DATA[safeKind]),
        ...clone(overrides),
    };
}

export function makeContainerChild(kind = "heading", overrides = {}) {
    const safeKind = DEFAULT_ELEMENT_DATA[kind] ? kind : "heading";
    const {
        id,
        label,
        libraryElementId,
        visible = true,
        styles = {},
        layout = {},
        customCss = "",
        ...dataOverrides
    } = overrides || {};

    return {
        id:
            id ||
            `el-${safeKind}-${Date.now().toString(36)}-${Math.random()
                .toString(36)
                .slice(2, 6)}`,
        kind: safeKind,
        label: label || ELEMENT_LABELS[safeKind] || "Element",
        ...(libraryElementId ? { libraryElementId } : {}),
        visible: visible !== false,
        data: makeElementData(safeKind, dataOverrides),
        styles: { ...styles },
        layout: { ...layout },
        customCss: typeof customCss === "string" ? customCss : "",
    };
}

const UNSAFE_CSS_VALUE = /(javascript:|vbscript:|expression\s*\(|@import)/i;
const CAMEL_CASE_PROP = /-([a-z])/g;

/**
 * Safely parse inline CSS declarations entered in the Advanced Custom CSS box
 * into a React `style` object without dangerouslySetInnerHTML.
 */
export function parseCustomCss(cssString) {
    if (typeof cssString !== "string" || !cssString.trim()) return {};
    const out = {};
    const declarations = cssString.split(";");
    for (const rawDecl of declarations) {
        const idx = rawDecl.indexOf(":");
        if (idx <= 0) continue;
        const prop = rawDecl.slice(0, idx).trim().toLowerCase();
        const val = rawDecl.slice(idx + 1).trim();
        if (!prop || !val) continue;
        if (!/^[a-z-]+$/.test(prop)) continue;
        if (UNSAFE_CSS_VALUE.test(val)) continue;
        const camelProp = prop.replace(CAMEL_CASE_PROP, (_, ch) => ch.toUpperCase());
        out[camelProp] = val;
    }
    return out;
}

const VALID_STYLE_KEYS = [
    "fontFamily",
    "fontSize",
    "fontWeight",
    "color",
    "backgroundColor",
    "borderRadius",
    "border",
    "boxShadow",
    "opacity",
];

const VALID_LAYOUT_KEYS = [
    "paddingTop",
    "paddingBottom",
    "paddingLeft",
    "paddingRight",
    "marginTop",
    "marginBottom",
    "marginLeft",
    "marginRight",
    "width",
    "height",
    "maxWidth",
    "minHeight",
    "textAlign",
    "gap",
];

export function buildInlineStyle(node = {}) {
    const out = {};
    const styles = node?.styles && typeof node.styles === "object" ? node.styles : {};
    const layout = node?.layout && typeof node.layout === "object" ? node.layout : {};

    for (const key of VALID_STYLE_KEYS) {
        const val = styles[key];
        if (val !== undefined && val !== null && String(val).trim() !== "") {
            out[key] = val;
        }
    }

    for (const key of VALID_LAYOUT_KEYS) {
        const val = layout[key];
        if (val !== undefined && val !== null && String(val).trim() !== "") {
            out[key] = val;
        }
    }

    const custom = parseCustomCss(node?.customCss);
    return { ...out, ...custom };
}

export const ADD_ELEMENT_CATEGORIES = [
    "All",
    "Basic Elements",
    "Buttons & Links",
    "Navbar Designs",
    "Hero Designs",
    "Cards",
    "Media",
    "Layout & Containers",
    "Forms & Proof",
    "Commerce & Footer",
];

/**
 * actionType:
 *  - "element": creates an `element` section (or appends into an active `container`)
 *  - "section": creates a new custom section of `sectionType` with `sectionOverrides`
 *  - "navbar_preset": applies a NAVBAR_PRESETS item and focuses Navbar properties
 *  - "hero_variant": applies a HERO_VARIANTS layout and focuses Hero properties
 *  - "core_focus": reveals & focuses a built-in core section (products, about, testimonials, footer)
 */
export const ADD_ELEMENT_LIBRARY = [];
