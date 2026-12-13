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
    { value: "image", label: "Image" },
    { value: "video", label: "Video Embed" },
    { value: "card", label: "Showcase Card" },
    { value: "icon_box", label: "Icon Box" },
    { value: "list", label: "Bullet / Check List" },
    { value: "alert", label: "Alert / Notice Banner" },
    { value: "divider", label: "Divider" },
    { value: "spacer", label: "Spacer" },
    { value: "socials", label: "Social Links" },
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
export const ADD_ELEMENT_LIBRARY = [
    // ---- Basic Elements ----
    {
        key: "el-heading",
        name: "Heading",
        category: "Basic Elements",
        desc: "Display title, eyebrow & subtitle",
        iconName: "Heading1",
        actionType: "element",
        elementKind: "heading",
    },
    {
        key: "el-paragraph",
        name: "Paragraph",
        category: "Basic Elements",
        desc: "Rich readable body copy block",
        iconName: "AlignLeft",
        actionType: "element",
        elementKind: "paragraph",
    },
    {
        key: "el-badge",
        name: "Badge / Pill",
        category: "Basic Elements",
        desc: "Highlight tag, promo or status chip",
        iconName: "Tag",
        actionType: "element",
        elementKind: "badge",
    },
    {
        key: "el-icon-box",
        name: "Icon Box",
        category: "Basic Elements",
        desc: "Icon paired with headline and text",
        iconName: "Sparkles",
        actionType: "element",
        elementKind: "icon_box",
    },
    {
        key: "el-list",
        name: "Bullet Checklist",
        category: "Basic Elements",
        desc: "Checklist or numbered feature points",
        iconName: "ListChecks",
        actionType: "element",
        elementKind: "list",
    },
    {
        key: "el-alert",
        name: "Alert Banner",
        category: "Basic Elements",
        desc: "Notice, promo, or announcement bar",
        iconName: "BellRing",
        actionType: "element",
        elementKind: "alert",
    },
    {
        key: "el-divider",
        name: "Divider",
        category: "Basic Elements",
        desc: "Clean horizontal or labeled separator",
        iconName: "Minus",
        actionType: "element",
        elementKind: "divider",
    },
    {
        key: "el-spacer",
        name: "Spacer",
        category: "Basic Elements",
        desc: "Adjustable vertical breathing room",
        iconName: "MoveVertical",
        actionType: "element",
        elementKind: "spacer",
    },

    // ---- Buttons & Links ----
    {
        key: "btn-primary",
        name: "Primary Button",
        category: "Buttons & Links",
        desc: "Solid, outline, or pill CTA button",
        iconName: "MousePointer2",
        actionType: "element",
        elementKind: "button",
    },
    {
        key: "btn-outline",
        name: "Outline Button",
        category: "Buttons & Links",
        desc: "Minimal bordered action button",
        iconName: "RectangleHorizontal",
        actionType: "element",
        elementKind: "button",
        elementOverrides: {
            text: "Explore Catalog",
            variant: "outline",
            radius: "rounded-xl",
        },
    },
    {
        key: "btn-group",
        name: "Button Group",
        category: "Buttons & Links",
        desc: "Primary & secondary side-by-side CTAs",
        iconName: "Columns2",
        actionType: "element",
        elementKind: "button_group",
    },
    {
        key: "sec-cta",
        name: "CTA Banner",
        category: "Buttons & Links",
        desc: "Full-width call-to-action with buttons",
        iconName: "Megaphone",
        actionType: "section",
        sectionType: "cta",
    },
    {
        key: "el-socials",
        name: "Social Links Bar",
        category: "Buttons & Links",
        desc: "Social media profile buttons strip",
        iconName: "Share2",
        actionType: "element",
        elementKind: "socials",
    },

    // ---- Navbar Designs ----
    {
        key: "nav-classic",
        name: "Classic Bar Navbar",
        category: "Navbar Designs",
        desc: "Full-width crisp white navigation bar",
        iconName: "Navigation",
        actionType: "navbar_preset",
        presetId: "classic",
        previewKind: "navbar-classic",
    },
    {
        key: "nav-capsule",
        name: "Floating Capsule Navbar",
        category: "Navbar Designs",
        desc: "Modern rounded pill floating header",
        iconName: "PanelTop",
        actionType: "navbar_preset",
        presetId: "capsule",
        previewKind: "navbar-capsule",
    },
    {
        key: "nav-glass",
        name: "Frosted Glass Navbar",
        category: "Navbar Designs",
        desc: "Translucent blurred glassmorphism bar",
        iconName: "Layers",
        actionType: "navbar_preset",
        presetId: "glass",
        previewKind: "navbar-glass",
    },
    {
        key: "nav-dark",
        name: "Dark Mode Navbar",
        category: "Navbar Designs",
        desc: "High-contrast black header bar",
        iconName: "Moon",
        actionType: "navbar_preset",
        presetId: "dark",
        previewKind: "navbar-dark",
    },
    {
        key: "nav-minimal",
        name: "Minimal Navbar",
        category: "Navbar Designs",
        desc: "Clean borderless transparent header",
        iconName: "Minimize2",
        actionType: "navbar_preset",
        presetId: "minimal",
        previewKind: "navbar-minimal",
    },

    // ---- Hero Designs ----
    {
        key: "hero-banner",
        name: "Banner Hero",
        category: "Hero Designs",
        desc: "Bold headline, stats & primary CTA",
        iconName: "PanelsTopLeft",
        actionType: "hero_variant",
        variantId: "banner",
    },
    {
        key: "hero-centered",
        name: "Centered Hero",
        category: "Hero Designs",
        desc: "Minimal centered headline & trust points",
        iconName: "AlignCenter",
        actionType: "hero_variant",
        variantId: "centered",
    },
    {
        key: "hero-split",
        name: "Split Screen Hero",
        category: "Hero Designs",
        desc: "Two-column hero with visual card",
        iconName: "Columns2",
        actionType: "hero_variant",
        variantId: "split",
    },
    {
        key: "hero-gradient",
        name: "Gradient Hero",
        category: "Hero Designs",
        desc: "Vibrant gradient hero showcase",
        iconName: "Palette",
        actionType: "hero_variant",
        variantId: "gradient",
    },
    {
        key: "hero-video",
        name: "Video Hero",
        category: "Hero Designs",
        desc: "Immersive background video header",
        iconName: "Clapperboard",
        actionType: "hero_variant",
        variantId: "video",
    },
    {
        key: "hero-product",
        name: "Product Spotlight Hero",
        category: "Hero Designs",
        desc: "Feature a signature product front-center",
        iconName: "ShoppingBag",
        actionType: "hero_variant",
        variantId: "product",
    },
    {
        key: "hero-portfolio",
        name: "Portfolio Hero",
        category: "Hero Designs",
        desc: "Personal or studio intro with skills",
        iconName: "UserCheck",
        actionType: "hero_variant",
        variantId: "portfolio",
    },
    {
        key: "hero-ecommerce",
        name: "E-Commerce Hero",
        category: "Hero Designs",
        desc: "Retail promo hero with product tiles",
        iconName: "Store",
        actionType: "hero_variant",
        variantId: "ecommerce",
    },
    {
        key: "hero-slider",
        name: "Carousel Slider Hero",
        category: "Hero Designs",
        desc: "Full-bleed backdrop + card slider",
        iconName: "Images",
        actionType: "hero_variant",
        variantId: "slider",
    },

    // ---- Cards ----
    {
        key: "card-single",
        name: "Showcase Card",
        category: "Cards",
        desc: "Single editable image + CTA card",
        iconName: "CreditCard",
        actionType: "element",
        elementKind: "card",
    },
    {
        key: "sec-cards",
        name: "Cards Grid Section",
        category: "Cards",
        desc: "Multi-column showcase cards grid",
        iconName: "LayoutGrid",
        actionType: "section",
        sectionType: "cards",
    },
    {
        key: "sec-features",
        name: "Feature Cards",
        category: "Cards",
        desc: "Grid of icon feature highlight cards",
        iconName: "Sparkles",
        actionType: "section",
        sectionType: "features",
    },
    {
        key: "sec-pricing",
        name: "Pricing Cards",
        category: "Cards",
        desc: "Compare plans & tiers with badges",
        iconName: "BadgeIndianRupee",
        actionType: "section",
        sectionType: "pricing",
    },
    {
        key: "sec-stats",
        name: "Stats / KPI Cards",
        category: "Cards",
        desc: "Highlight key business metrics",
        iconName: "BarChart3",
        actionType: "section",
        sectionType: "stats",
    },
    {
        key: "sec-team",
        name: "Team Member Cards",
        category: "Cards",
        desc: "Showcase founders, staff & creators",
        iconName: "Users",
        actionType: "section",
        sectionType: "team",
    },

    // ---- Media ----
    {
        key: "el-image",
        name: "Image Block",
        category: "Media",
        desc: "Responsive photo with ratio & caption",
        iconName: "Image",
        actionType: "element",
        elementKind: "image",
    },
    {
        key: "sec-gallery",
        name: "Image Gallery",
        category: "Media",
        desc: "2 to 4 column photo showcase grid",
        iconName: "Images",
        actionType: "section",
        sectionType: "gallery",
    },
    {
        key: "el-video",
        name: "Video Embed",
        category: "Media",
        desc: "YouTube, Vimeo or MP4 video player",
        iconName: "Video",
        actionType: "element",
        elementKind: "video",
    },
    {
        key: "sec-logos",
        name: "Partner Logo Strip",
        category: "Media",
        desc: "Client & trusted brand logos bar",
        iconName: "Award",
        actionType: "section",
        sectionType: "logos",
    },

    // ---- Layout & Containers ----
    {
        key: "layout-stack",
        name: "Section Container",
        category: "Layout & Containers",
        desc: "Drop & arrange multiple elements inside",
        iconName: "Layout",
        actionType: "section",
        sectionType: "container",
        sectionLabel: "Container Block",
        sectionOverrides: {
            layoutMode: "stack",
            heading: "",
            subtitle: "",
        },
    },
    {
        key: "layout-flex",
        name: "Flex Row",
        category: "Layout & Containers",
        desc: "Horizontal flex row for buttons & items",
        iconName: "Rows3",
        actionType: "section",
        sectionType: "container",
        sectionLabel: "Flex Row",
        sectionOverrides: {
            layoutMode: "flex",
            heading: "",
            subtitle: "",
            elements: [
                makeContainerChild("heading", { text: "Flexible Row Item", align: "left", subtitle: "" }),
                makeContainerChild("button", { text: "Take Action", align: "left" }),
            ],
        },
    },
    {
        key: "layout-grid-2",
        name: "2-Column Grid",
        category: "Layout & Containers",
        desc: "Two side-by-side editable columns",
        iconName: "Columns2",
        actionType: "section",
        sectionType: "container",
        sectionLabel: "2-Column Grid",
        sectionOverrides: {
            layoutMode: "grid-2",
            heading: "Two Column Showcase",
            subtitle: "Click any card or element inside to edit.",
            elements: [
                makeContainerChild("icon_box", { icon: "bolt", title: "Fast Setup", text: "Launch quickly with ready-made blocks." }),
                makeContainerChild("icon_box", { icon: "shield", title: "Reliable Hosting", text: "Built-in SSL and custom domain support." }),
            ],
        },
    },
    {
        key: "layout-grid-3",
        name: "3-Column Grid",
        category: "Layout & Containers",
        desc: "Three-column responsive block grid",
        iconName: "Grid2X2",
        actionType: "section",
        sectionType: "container",
        sectionLabel: "3-Column Grid",
        sectionOverrides: {
            layoutMode: "grid-3",
            heading: "Three Column Grid",
            subtitle: "Add headings, cards, images, or buttons.",
            elements: [
                makeContainerChild("card", { badge: "01", title: "Design", subtitle: "Pick styles that fit your brand." }),
                makeContainerChild("card", { badge: "02", title: "Customize", subtitle: "Edit every text, button, and image." }),
                makeContainerChild("card", { badge: "03", title: "Publish", subtitle: "Go live on your own domain." }),
            ],
        },
    },

    // ---- Forms & Proof ----
    {
        key: "sec-contact-form",
        name: "Contact Form",
        category: "Forms & Proof",
        desc: "Lead capture & customer inquiry form",
        iconName: "Mail",
        actionType: "section",
        sectionType: "form",
        sectionLabel: "Contact Us",
        sectionOverrides: {
            variant: "contact",
            heading: "Get in Touch",
            subtitle: "Have a question or custom request? Send us a message.",
            buttonText: "Send Message",
        },
    },
    {
        key: "sec-newsletter",
        name: "Newsletter Signup",
        category: "Forms & Proof",
        desc: "Email subscription box & CTA",
        iconName: "Send",
        actionType: "section",
        sectionType: "form",
        sectionLabel: "Newsletter",
        sectionOverrides: {
            variant: "newsletter",
            heading: "Stay in the Loop",
            subtitle: "Subscribe for new product drops, offers, and updates.",
            buttonText: "Subscribe",
        },
    },
    {
        key: "sec-faq",
        name: "FAQ Accordion",
        category: "Forms & Proof",
        desc: "Expandable questions & answers",
        iconName: "CircleHelp",
        actionType: "section",
        sectionType: "faq",
    },
    {
        key: "sec-countdown",
        name: "Countdown Timer",
        category: "Forms & Proof",
        desc: "Live sale or launch countdown block",
        iconName: "Timer",
        actionType: "section",
        sectionType: "countdown",
    },

    // ---- Commerce & Footer ----
    {
        key: "core-products",
        name: "Product Grid",
        category: "Commerce & Footer",
        desc: "Show & customize store products section",
        iconName: "ShoppingBag",
        actionType: "core_focus",
        sectionId: "products",
    },
    {
        key: "core-about",
        name: "About Section",
        category: "Commerce & Footer",
        desc: "Show & edit business story section",
        iconName: "BookOpen",
        actionType: "core_focus",
        sectionId: "about",
    },
    {
        key: "core-testimonials",
        name: "Testimonials",
        category: "Commerce & Footer",
        desc: "Show & edit customer reviews section",
        iconName: "MessageSquareQuote",
        actionType: "core_focus",
        sectionId: "testimonials",
    },
    {
        key: "sec-text",
        name: "Text Block",
        category: "Commerce & Footer",
        desc: "Clean editorial heading & paragraphs",
        iconName: "FileText",
        actionType: "section",
        sectionType: "text",
    },
    {
        key: "core-footer",
        name: "Footer",
        category: "Commerce & Footer",
        desc: "Show & edit website footer links & info",
        iconName: "PanelBottom",
        actionType: "core_focus",
        sectionId: "footer",
    },
];
