// src/features/templates/shared/utils/sectionStyles.js
//
// Shared look-and-feel tokens, sanitized CSS style compilers, structured border/shadow/
// gradient/transform builders, and interactive-state CSS generators shared across
// Admin Template Studio and published storefront runtimes.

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

const UNSAFE_CSS_VALUE = /(javascript:|vbscript:|expression\s*\(|@import|[{};<>])/i;
const SAFE_COLOR_PATTERN =
    /^(transparent|currentcolor|inherit|#[0-9a-f]{3,8}|rgba?\(\s*\d{1,3}%?\s*,\s*\d{1,3}%?\s*,\s*\d{1,3}%?(?:\s*,\s*(?:0|1|0?\.\d+|\d+%))?\s*\)|hsla?\(\s*\d{1,3}(?:deg|rad|turn)?\s*,\s*\d{1,3}%\s*,\s*\d{1,3}%(?:\s*,\s*(?:0|1|0?\.\d+|\d+%))?\s*\)|[a-z]{3,20})$/i;
const SAFE_URL_PATTERN = /^url\(\s*['"]?(https?:\/\/[^'")\s]+|\/[^'")\s]+|data:image\/[a-z+]+;base64,[a-z0-9+/=]+)['"]?\s*\)$/i;
const CAMEL_CASE_PROP = /-([a-z])/g;

export function isSafeCssValue(raw) {
    if (raw === undefined || raw === null) return true;
    const str = String(raw).trim();
    if (!str) return true;
    return !UNSAFE_CSS_VALUE.test(str);
}

export function isSafeColorValue(raw) {
    if (raw === undefined || raw === null) return true;
    const str = String(raw).trim();
    if (!str) return true;
    if (UNSAFE_CSS_VALUE.test(str)) return false;
    return SAFE_COLOR_PATTERN.test(str);
}

export function isSafeBackgroundValue(raw) {
    if (raw === undefined || raw === null) return true;
    const str = String(raw).trim();
    if (!str) return true;
    if (UNSAFE_CSS_VALUE.test(str)) return false;
    if (isSafeColorValue(str)) return true;
    if (/^(linear|radial|conic)-gradient\(/i.test(str)) {
        // Balanced parentheses without unsafe tokens
        let depth = 0;
        for (const ch of str) {
            if (ch === "(") depth += 1;
            else if (ch === ")") {
                depth -= 1;
                if (depth < 0) return false;
            }
        }
        return depth === 0 && !/url\(/i.test(str);
    }
    if (/^url\(/i.test(str)) {
        return SAFE_URL_PATTERN.test(str);
    }
    return false;
}

export function isValidFontWeight(val) {
    if (val === undefined || val === null || val === "") return true;
    if (["normal", "bold", "bolder", "lighter", "inherit"].includes(String(val))) {
        return true;
    }
    const n = Number(val);
    return Number.isInteger(n) && n >= 100 && n <= 900 && n % 100 === 0;
}

const VALID_STYLE_KEYS = [
    // Typography
    "fontFamily",
    "fontSize",
    "fontWeight",
    "fontStyle",
    "lineHeight",
    "letterSpacing",
    "wordSpacing",
    "textAlign",
    "textDecoration",
    "textTransform",
    "color",
    "whiteSpace",
    "textOverflow",
    "overflowWrap",
    // Background & Color
    "backgroundColor",
    "background",
    "backgroundImage",
    "backgroundPosition",
    "backgroundSize",
    "backgroundRepeat",
    "backgroundAttachment",
    // Borders & Corner Radius
    "border",
    "borderWidth",
    "borderStyle",
    "borderColor",
    "borderTopWidth",
    "borderRightWidth",
    "borderBottomWidth",
    "borderLeftWidth",
    "borderTopColor",
    "borderRightColor",
    "borderBottomColor",
    "borderLeftColor",
    "borderRadius",
    "borderTopLeftRadius",
    "borderTopRightRadius",
    "borderBottomRightRadius",
    "borderBottomLeftRadius",
    "outline",
    // Shadow, Opacity & Effects
    "boxShadow",
    "textShadow",
    "opacity",
    "transform",
    "transformOrigin",
    "overflow",
    "cursor",
    "pointerEvents",
    "transition",
    // Media appearance
    "objectFit",
    "objectPosition",
    "aspectRatio",
    // Spacing stored inside responsive style overrides or style maps
    "padding",
    "paddingTop",
    "paddingRight",
    "paddingBottom",
    "paddingLeft",
    "margin",
    "marginTop",
    "marginRight",
    "marginBottom",
    "marginLeft",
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

function fmtUnit(val) {
    if (val === undefined || val === null || val === "") return "";
    const str = String(val).trim();
    if (!str) return "";
    return /^-?\d+(\.\d+)?$/.test(str) ? `${str}px` : str;
}

/**
 * Compile structured gradient config into CSS `linear-gradient(...)` / `radial-gradient(...)`.
 */
export function buildGradientCss(gradient) {
    if (!gradient || typeof gradient !== "object" || !gradient.enabled) return "";
    const stops = Array.isArray(gradient.stops) ? gradient.stops : [];
    const safeStops = stops
        .filter((s) => s?.color && isSafeColorValue(s.color))
        .map((s) =>
            s.position !== undefined && s.position !== ""
                ? `${s.color.trim()} ${Number(s.position)}%`
                : s.color.trim()
        );
    if (safeStops.length < 2) return "";
    if (gradient.type === "radial") {
        const shape = gradient.shape === "closest-side" ? "closest-side" : "circle";
        return `radial-gradient(${shape}, ${safeStops.join(", ")})`;
    }
    const angle = Number.isFinite(Number(gradient.angle)) ? Number(gradient.angle) : 135;
    return `linear-gradient(${angle}deg, ${safeStops.join(", ")})`;
}

/**
 * Compile structured shadow `{ x, y, blur, spread, color, inset }` or raw CSS string.
 */
export function buildBoxShadowCss(shadow) {
    if (!shadow) return "";
    if (typeof shadow === "string") return isSafeCssValue(shadow) ? shadow.trim() : "";
    if (typeof shadow === "object" && shadow.enabled === false) return "";
    if (typeof shadow === "object") {
        const x = fmtUnit(shadow.x ?? 0) || "0px";
        const y = fmtUnit(shadow.y ?? 8) || "8px";
        const blur = fmtUnit(shadow.blur ?? 20) || "20px";
        const spread = fmtUnit(shadow.spread ?? 0) || "0px";
        const color = isSafeColorValue(shadow.color) && shadow.color
            ? shadow.color
            : "rgba(15, 23, 42, 0.15)";
        const prefix = shadow.inset ? "inset " : "";
        const val = `${prefix}${x} ${y} ${blur} ${spread} ${color}`;
        return isSafeCssValue(val) ? val : "";
    }
    return "";
}

export function buildTextShadowCss(ts) {
    if (!ts) return "";
    if (typeof ts === "string") return isSafeCssValue(ts) ? ts.trim() : "";
    if (typeof ts === "object" && ts.enabled === false) return "";
    if (typeof ts === "object") {
        const x = fmtUnit(ts.x ?? 0) || "0px";
        const y = fmtUnit(ts.y ?? 2) || "2px";
        const blur = fmtUnit(ts.blur ?? 4) || "4px";
        const color = isSafeColorValue(ts.color) && ts.color
            ? ts.color
            : "rgba(0, 0, 0, 0.25)";
        const val = `${x} ${y} ${blur} ${color}`;
        return isSafeCssValue(val) ? val : "";
    }
    return "";
}

export function buildTransformCss(styles = {}, layout = {}) {
    const parts = [];
    const rot = styles.rotate ?? layout.rotate;
    const scaleVal = styles.scale;
    const scaleX = styles.scaleX;
    const scaleY = styles.scaleY;
    const tx = styles.translateX;
    const ty = styles.translateY;
    const skewX = styles.skewX;
    const skewY = styles.skewY;

    if (tx !== undefined && tx !== "" || ty !== undefined && ty !== "") {
        parts.push(`translate(${fmtUnit(tx || 0)}, ${fmtUnit(ty || 0)})`);
    }
    if (rot !== undefined && rot !== "" && Number(rot) !== 0) {
        parts.push(`rotate(${Number(rot)}deg)`);
    }
    if (scaleX !== undefined && scaleX !== "" || scaleY !== undefined && scaleY !== "") {
        parts.push(`scale(${Number(scaleX || 1)}, ${Number(scaleY || 1)})`);
    } else if (scaleVal !== undefined && scaleVal !== "" && Number(scaleVal) !== 1) {
        parts.push(`scale(${Number(scaleVal)})`);
    }
    if (skewX !== undefined && skewX !== "" && Number(skewX) !== 0) {
        parts.push(`skewX(${Number(skewX)}deg)`);
    }
    if (skewY !== undefined && skewY !== "" && Number(skewY) !== 0) {
        parts.push(`skewY(${Number(skewY)}deg)`);
    }

    if (parts.length > 0) return parts.join(" ");
    const fallback = styles.transform || layout.transform;
    return fallback && isSafeCssValue(fallback) ? fallback : "";
}

function applyStructuredSpacing(out, target = {}) {
    if (!target || typeof target !== "object") return;
    for (const boxKey of ["padding", "margin"]) {
        const boxVal = target[boxKey];
        if (boxVal && typeof boxVal === "object") {
            if (boxVal.top !== undefined && boxVal.top !== "" && isSafeCssValue(boxVal.top)) {
                out[`${boxKey}Top`] = fmtUnit(boxVal.top);
            }
            if (boxVal.right !== undefined && boxVal.right !== "" && isSafeCssValue(boxVal.right)) {
                out[`${boxKey}Right`] = fmtUnit(boxVal.right);
            }
            if (boxVal.bottom !== undefined && boxVal.bottom !== "" && isSafeCssValue(boxVal.bottom)) {
                out[`${boxKey}Bottom`] = fmtUnit(boxVal.bottom);
            }
            if (boxVal.left !== undefined && boxVal.left !== "" && isSafeCssValue(boxVal.left)) {
                out[`${boxKey}Left`] = fmtUnit(boxVal.left);
            }
        }
    }
}

function applyStructuredBorders(out, styles = {}) {
    if (styles.borderWidth && typeof styles.borderWidth === "object") {
        const bw = styles.borderWidth;
        if (bw.top !== undefined && bw.top !== "") out.borderTopWidth = fmtUnit(bw.top);
        if (bw.right !== undefined && bw.right !== "") out.borderRightWidth = fmtUnit(bw.right);
        if (bw.bottom !== undefined && bw.bottom !== "") out.borderBottomWidth = fmtUnit(bw.bottom);
        if (bw.left !== undefined && bw.left !== "") out.borderLeftWidth = fmtUnit(bw.left);
    }
    if (styles.borderColor && typeof styles.borderColor === "object") {
        const bc = styles.borderColor;
        if (bc.top && isSafeColorValue(bc.top)) out.borderTopColor = bc.top;
        if (bc.right && isSafeColorValue(bc.right)) out.borderRightColor = bc.right;
        if (bc.bottom && isSafeColorValue(bc.bottom)) out.borderBottomColor = bc.bottom;
        if (bc.left && isSafeColorValue(bc.left)) out.borderLeftColor = bc.left;
    }
    if (styles.borderRadius && typeof styles.borderRadius === "object") {
        const br = styles.borderRadius;
        if (br.topLeft !== undefined && br.topLeft !== "") {
            out.borderTopLeftRadius = fmtUnit(br.topLeft);
        }
        if (br.topRight !== undefined && br.topRight !== "") {
            out.borderTopRightRadius = fmtUnit(br.topRight);
        }
        if (br.bottomRight !== undefined && br.bottomRight !== "") {
            out.borderBottomRightRadius = fmtUnit(br.bottomRight);
        }
        if (br.bottomLeft !== undefined && br.bottomLeft !== "") {
            out.borderBottomLeftRadius = fmtUnit(br.bottomLeft);
        }
    }
}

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
 * Build a sanitized React inline `style` object from `styles`, `layout`, and `customCss`.
 */
export function buildInlineStyle(node = {}) {
    const out = {};
    const styles = node?.styles && typeof node.styles === "object" ? node.styles : {};
    const layout = node?.layout && typeof node.layout === "object" ? node.layout : {};

    for (const key of VALID_STYLE_KEYS) {
        const val = styles[key];
        if (val === undefined || val === null || typeof val === "object") continue;
        const str = String(val).trim();
        if (!str || UNSAFE_CSS_VALUE.test(str)) continue;
        if ((key === "color" || key === "backgroundColor" || key.endsWith("Color")) && !isSafeColorValue(str)) {
            continue;
        }
        if ((key === "background" || key === "backgroundImage") && !isSafeBackgroundValue(str)) {
            continue;
        }
        if (key === "fontWeight" && !isValidFontWeight(str)) {
            continue;
        }
        out[key] = val;
    }

    for (const key of VALID_LAYOUT_KEYS) {
        const val = layout[key];
        if (val === undefined || val === null || typeof val === "object") continue;
        const str = String(val).trim();
        if (!str || UNSAFE_CSS_VALUE.test(str)) continue;
        out[key] = val;
    }

    // Structured Spacing, Borders, Radius, Gradients, Shadows & Transforms
    applyStructuredSpacing(out, layout);
    applyStructuredSpacing(out, styles);
    applyStructuredBorders(out, styles);

    const gradCss = buildGradientCss(styles.gradient);
    if (gradCss) {
        out.backgroundImage = gradCss;
    }
    const boxShadowCss = buildBoxShadowCss(styles.boxShadow);
    if (boxShadowCss) {
        out.boxShadow = boxShadowCss;
    }
    const textShadowCss = buildTextShadowCss(styles.textShadow);
    if (textShadowCss) {
        out.textShadow = textShadowCss;
    }
    const transformCss = buildTransformCss(styles, layout);
    if (transformCss) {
        out.transform = transformCss;
    }

    if (styles.backgroundImageUrl && isSafeBackgroundValue(`url(${styles.backgroundImageUrl})`)) {
        out.backgroundImage = gradCss
            ? `${gradCss}, url("${styles.backgroundImageUrl.replace(/"/g, "")}")`
            : `url("${styles.backgroundImageUrl.replace(/"/g, "")}")`;
    }

    // Ensure border style & width default sensibly if borderColor/width set individually
    if (
        (out.borderWidth || out.borderTopWidth || out.borderRightWidth || out.borderBottomWidth || out.borderLeftWidth) &&
        !out.borderStyle
    ) {
        out.borderStyle = "solid";
    }

    const custom = parseCustomCss(node?.customCss);
    return { ...out, ...custom };
}

const STATE_PSEUDO_MAP = {
    hover: ":hover",
    focus: ":focus",
    active: ":active",
    disabled: ":disabled",
};

/**
 * Compile scoped CSS rules for interaction states (`hover`, `focus`, `active`, `disabled`)
 * + `hoverColor` / `hoverBg` shortcuts, safely usable in both Studio Canvas and Published sites.
 */
export function buildNodeInteractionCss(selector, styles = {}) {
    if (!selector || !styles || typeof styles !== "object") return "";
    const rules = [];
    const states = styles.states && typeof styles.states === "object" ? styles.states : {};

    const emitState = (pseudo, stateObj) => {
        if (!stateObj || typeof stateObj !== "object") return;
        const decls = [];
        if (stateObj.color && isSafeColorValue(stateObj.color)) {
            decls.push(`color: ${stateObj.color.trim()} !important`);
        }
        if (stateObj.backgroundColor && isSafeColorValue(stateObj.backgroundColor)) {
            decls.push(`background-color: ${stateObj.backgroundColor.trim()} !important`);
            if (!stateObj.background && !stateObj.gradient?.enabled) {
                decls.push("background-image: none !important");
            }
        }
        const gradCss = buildGradientCss(stateObj.gradient);
        if (gradCss) {
            decls.push(`background-image: ${gradCss} !important`);
        } else if (stateObj.background && isSafeBackgroundValue(stateObj.background)) {
            decls.push(`background: ${stateObj.background.trim()} !important`);
        }
        if (stateObj.borderColor && isSafeColorValue(stateObj.borderColor)) {
            decls.push(`border-color: ${stateObj.borderColor.trim()} !important`);
        }
        const shadow = buildBoxShadowCss(stateObj.boxShadow);
        if (shadow) {
            decls.push(`box-shadow: ${shadow} !important`);
        }
        if (stateObj.opacity !== undefined && stateObj.opacity !== "" && isSafeCssValue(stateObj.opacity)) {
            decls.push(`opacity: ${stateObj.opacity} !important`);
        }
        if (stateObj.scale !== undefined && stateObj.scale !== "" && Number(stateObj.scale) !== 1) {
            decls.push(`transform: scale(${Number(stateObj.scale)}) !important`);
        } else if (stateObj.transform && isSafeCssValue(stateObj.transform)) {
            decls.push(`transform: ${stateObj.transform.trim()} !important`);
        }
        if (stateObj.outline && isSafeCssValue(stateObj.outline)) {
            decls.push(`outline: ${stateObj.outline.trim()} !important`);
        }
        if (stateObj.textDecoration && /^[a-z-\s]+$/i.test(stateObj.textDecoration)) {
            decls.push(`text-decoration: ${stateObj.textDecoration} !important`);
        }
        if (stateObj.cursor && /^[a-z-]+$/i.test(stateObj.cursor)) {
            decls.push(`cursor: ${stateObj.cursor} !important`);
        }

        if (decls.length > 0) {
            if (pseudo === ":disabled") {
                rules.push(
                    `${selector}:disabled, ${selector}[aria-disabled="true"], ${selector} :disabled, ${selector} [aria-disabled="true"] { ${decls.join("; ")}; }`
                );
            } else if (pseudo === ":focus") {
                rules.push(`${selector}:focus, ${selector}:focus-visible { ${decls.join("; ")}; }`);
            } else {
                rules.push(`${selector}${pseudo} { ${decls.join("; ")}; }`);
            }
        }
    };

    for (const [stateKey, pseudo] of Object.entries(STATE_PSEUDO_MAP)) {
        emitState(pseudo, states[stateKey]);
    }

    // Legacy / NavLink hover shortcuts (`styles.hoverColor`, `styles.hoverBg`)
    if ((styles.hoverColor || styles.hoverBg) && !states.hover) {
        emitState(":hover", {
            color: styles.hoverColor,
            backgroundColor: styles.hoverBg,
        });
    }

    return rules.join("\n");
}
