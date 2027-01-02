// src/Templates/shared/sectionStyles.js
//
// Shared look-and-feel tokens used by every section so "Background", "Spacing", "Height" and
// "Alignment" behave the same everywhere. (All class names are written out in full so Tailwind finds them.)

export const SECTION_BACKGROUNDS = {
    white: { wrap: "bg-white", heading: "text-gray-900", text: "text-gray-600", muted: "text-gray-500", card: "bg-gray-50 border-gray-200", cardBg: "bg-white", cardHover: "hover:shadow-lg", line: "border-gray-200", dark: false },
    gray: { wrap: "bg-gray-50", heading: "text-gray-900", text: "text-gray-600", muted: "text-gray-500", card: "bg-white border-gray-200", cardBg: "bg-white", cardHover: "hover:shadow-lg", line: "border-gray-200", dark: false },
    brand: { wrap: "bg-brand-50", heading: "text-gray-900", text: "text-gray-700", muted: "text-gray-500", card: "bg-white border-brand-100", cardBg: "bg-white", cardHover: "hover:shadow-lg", line: "border-brand-200", dark: false },
    dark: { wrap: "bg-neutral-900", heading: "text-white", text: "text-white/70", muted: "text-white/50", card: "bg-white/5 border-white/10", cardBg: "bg-white/5", cardHover: "hover:bg-white/10", line: "border-white/15", dark: true },
};

export const sectionTheme = (background) => SECTION_BACKGROUNDS[background] || SECTION_BACKGROUNDS.white;

export const SECTION_SPACING = {
    compact: "py-8 @xl:py-12",
    normal: "py-14 @xl:py-20",
    spacious: "py-20 @xl:py-28",
};
export const spacingClass = (spacing) => SECTION_SPACING[spacing] || SECTION_SPACING.normal;

export const HERO_HEIGHTS = {
    auto: "",
    sm: "min-h-[320px]",
    md: "min-h-[480px]",
    lg: "min-h-[640px]",
    screen: "min-h-screen",
};
export const heroHeightClass = (height) => HERO_HEIGHTS[height] ?? "";

export const TEXT_ALIGN = { left: "text-left", center: "text-center", right: "text-right" };
export const ITEMS_ALIGN = { left: "items-start", center: "items-center", right: "items-end" };
export const JUSTIFY_ALIGN = { left: "justify-start", center: "justify-center", right: "justify-end" };
export const MAX_W_ALIGN = { left: "", center: "mx-auto", right: "ml-auto" };

// grid columns that respond to the preview width (container queries)
export const GRID_COLS = {
    1: "grid-cols-1",
    2: "grid-cols-1 @md:grid-cols-2",
    3: "grid-cols-1 @md:grid-cols-2 @2xl:grid-cols-3",
    4: "grid-cols-1 @md:grid-cols-2 @2xl:grid-cols-3 @4xl:grid-cols-4",
};
export const gridCols = (n) => GRID_COLS[Number(n)] || GRID_COLS[3];

const UNSAFE_CSS_VALUE = /(javascript:|vbscript:|expression\s*\(|@import)/i;
const CAMEL_CASE_PROP = /-([a-z])/g;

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
    "position",
    "top",
    "right",
    "bottom",
    "left",
    "padding",
    "paddingTop",
    "paddingBottom",
    "paddingLeft",
    "paddingRight",
    "margin",
    "marginTop",
    "marginBottom",
    "marginLeft",
    "marginRight",
    "width",
    "height",
    "minWidth",
    "maxWidth",
    "minHeight",
    "maxHeight",
    "aspectRatio",
    "overflow",
    "textAlign",
    "gap",
    "rowGap",
    "columnGap",
    "justifyContent",
    "justifyItems",
    "justifySelf",
    "alignItems",
    "alignContent",
    "alignSelf",
    "flexDirection",
    "flexWrap",
    "flexGrow",
    "flexShrink",
    "flexBasis",
    "order",
    "gridTemplateColumns",
    "gridTemplateRows",
    "gridAutoColumns",
    "gridAutoRows",
    "gridAutoFlow",
    "gridColumn",
    "gridRow",
    "transform",
    "transformOrigin",
    "zIndex",
];

/**
 * Safely parse custom inline CSS declarations into a React `style` object.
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

/**
 * Build a sanitized inline style object from a node's `styles`, `layout`, and `customCss`.
 */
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
