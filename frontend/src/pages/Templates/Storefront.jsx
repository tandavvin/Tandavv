// src/Templates/Storefront.jsx

import { useState } from "react";
import { ArrowDown, ArrowUp, Copy, EyeOff, Trash2 } from "lucide-react";
import Navbar from "./Common_Templates/Navbar";
import HeroSection from "./Common_Templates/Hero/HeroSection";
import Products from "./Common_Templates/Products";
import About from "./Common_Templates/About";
import Testimonials from "./Common_Templates/Testimonials";
import Footer from "./Common_Templates/Footer";
import CustomSection from "./Common_Templates/CustomSection";
import { themeStyle, useGoogleFont } from "../../utils/theme";
import { buildInlineStyle } from "../../Editor/elementCatalog";
import { CORE_IDS } from "../../Editor/storeConfig";

const SAFE_CSS_PROP_MAP = {
    fontFamily: "font-family",
    fontSize: "font-size",
    fontWeight: "font-weight",
    color: "color",
    backgroundColor: "background-color",
    borderRadius: "border-radius",
    border: "border",
    boxShadow: "box-shadow",
    opacity: "opacity",
    paddingTop: "padding-top",
    paddingRight: "padding-right",
    paddingBottom: "padding-bottom",
    paddingLeft: "padding-left",
    marginTop: "margin-top",
    marginRight: "margin-right",
    marginBottom: "margin-bottom",
    marginLeft: "margin-left",
    textAlign: "text-align",
    width: "width",
    height: "height",
};

const DANGEROUS_CSS_VAL = /(expression\s*\(|javascript:|vbscript:|[{};]|@import)/i;

const SELECTOR_BY_SUBKEY = {
    title: "h1, h2",
    heading: "h1, h2, h3",
    sectionTitle: "h2",
    subtitle: "p",
    description: "p",
    eyebrow: "span:first-child, p:first-child",
    button: "a, button",
    primaryButton: "a:first-of-type, button:first-of-type",
    secondaryButton: "a:nth-of-type(2)",
    tertiaryButton: "a:nth-of-type(3)",
    productButton: ".grid button, .grid a",
    loginButton: "header button, nav ~ div a:first-of-type",
    signUpButton: "nav ~ div a:last-of-type",
    image: "img",
    bgImage: "img:first-of-type",
    productImg: "img",
    avatarSrc: "img",
    productImage: ".grid img",
    itemImage: "img",
    logo: "img, h1, h2, span",
    navLink: "nav a",
    footerLink: "footer a",
};

function buildScopedElementCss(scopeSelector, sectionCfg) {
    if (!sectionCfg || typeof sectionCfg !== "object") return "";
    const stylesMap = sectionCfg.elementStyles || {};
    const layoutMap = sectionCfg.elementLayouts || {};
    const allKeys = new Set([...Object.keys(stylesMap), ...Object.keys(layoutMap)]);
    if (allKeys.size === 0) return "";

    const rules = [];
    for (const subKey of allKeys) {
        if (subKey === "section") continue;
        const targetSel = SELECTOR_BY_SUBKEY[subKey];
        if (!targetSel) continue;

        const merged = {
            ...(stylesMap[subKey] || {}),
            ...(layoutMap[subKey] || {}),
        };
        const decls = [];
        for (const [k, cssProp] of Object.entries(SAFE_CSS_PROP_MAP)) {
            const raw = merged[k];
            if (raw === undefined || raw === null) continue;
            const val = String(raw).trim();
            if (!val || DANGEROUS_CSS_VAL.test(val)) continue;
            decls.push(`${cssProp}: ${val} !important`);
        }
        if (decls.length > 0) {
            const scopedSelectors = targetSel
                .split(",")
                .map((part) => `${scopeSelector} ${part.trim()}`)
                .join(", ");
            rules.push(`${scopedSelectors} { ${decls.join("; ")}; }`);
        }
    }
    return rules.join("\n");
}

function findIndexInList(el, selector, container) {
    const itemNode = el?.closest?.(selector);
    if (!itemNode || !container) return 0;
    const all = Array.from(container.querySelectorAll(selector));
    const idx = all.indexOf(itemNode);
    return idx >= 0 ? idx : 0;
}

function resolveClickedElement(sectionId, target, frameEl, config) {
    if (!target || typeof target.closest !== "function") {
        return { subKey: "section", kind: "section", label: sectionId };
    }

    const imgEl = target.closest("img");
    const btnEl = target.closest("a, button");
    const headingEl = target.closest("h1, h2, h3, h4, dt");
    const paraEl = target.closest("p, blockquote, dd");
    const svgMediaPlaceholder =
        !btnEl &&
        Boolean(target.closest("[class*='aspect-'], .rounded-full, .rounded-\\[2\\.5rem\\]")) &&
        Boolean(target.closest("div")?.querySelector("svg"));

    const isImageClick = Boolean(imgEl) || svgMediaPlaceholder;
    const clickedText = (target.textContent || "").trim();

    if (sectionId === "navbar") {
        const nav = config?.navbar || {};
        if (target.closest("nav") && btnEl) {
            const idx = (nav.navLinks || []).findIndex(
                (l) => String(l.name || "").trim() === btnEl.textContent?.trim()
            );
            if (idx >= 0) {
                return {
                    subKey: "navLink",
                    kind: "link",
                    itemIndex: idx,
                    label: `Nav Link: ${nav.navLinks[idx].name}`,
                };
            }
        }
        if (isImageClick || target.closest("a[href='#top'], [class*='bg-clip-text']")) {
            return { subKey: "logo", kind: "image", label: "Navbar Logo" };
        }
        if (btnEl) {
            const bText = btnEl.textContent?.trim() || "";
            if (nav.loginText && bText === nav.loginText) {
                return { subKey: "loginButton", kind: "button", label: "Login Button" };
            }
            if (nav.signUpText && bText === nav.signUpText) {
                return { subKey: "signUpButton", kind: "button", label: "Sign Up Button" };
            }
            if (nav.announcementText && bText.includes(nav.announcementText)) {
                return { subKey: "announcement", kind: "text", label: "Announcement Banner" };
            }
        }
        if (nav.enableAnnouncement && nav.announcementText && clickedText.includes(nav.announcementText)) {
            return { subKey: "announcement", kind: "text", label: "Announcement Banner" };
        }
        return { subKey: "section", kind: "section", label: "Navbar" };
    }

    if (sectionId === "hero") {
        const hero = config?.hero || {};
        if (isImageClick) {
            if (imgEl && hero.bgImage && imgEl.getAttribute("src") === hero.bgImage) {
                return { subKey: "bgImage", kind: "image", label: "Hero Background Image" };
            }
            if (hero.variant === "product") {
                return { subKey: "productImg", kind: "image", label: "Hero Product Image" };
            }
            if (hero.variant === "portfolio") {
                return { subKey: "avatarSrc", kind: "image", label: "Profile Avatar Image" };
            }
            if (hero.variant === "ecommerce") {
                const idx = findIndexInList(target, ".grid > div", frameEl);
                return {
                    subKey: "tileImage",
                    kind: "image",
                    itemIndex: idx,
                    label: `Hero Tile Image ${idx + 1}`,
                };
            }
            if (hero.variant === "slider") {
                const idx = findIndexInList(target, "img", frameEl);
                return {
                    subKey: "placeImage",
                    kind: "image",
                    itemIndex: idx,
                    label: `Slide Card Image ${idx + 1}`,
                };
            }
            if (hero.variant === "split") {
                return { subKey: "image", kind: "image", label: "Hero Side Image" };
            }
            return { subKey: "bgImage", kind: "image", label: "Hero Background Image" };
        }
        if (btnEl) {
            const bText = btnEl.textContent?.trim() || "";
            if (hero.secondaryButtonText && bText.includes(hero.secondaryButtonText)) {
                return { subKey: "secondaryButton", kind: "button", label: "Secondary Button" };
            }
            if (hero.tertiaryButtonText && bText.includes(hero.tertiaryButtonText)) {
                return { subKey: "tertiaryButton", kind: "button", label: "Tertiary Button" };
            }
            return { subKey: "primaryButton", kind: "button", label: "Primary Button" };
        }
        if (headingEl) {
            return { subKey: "title", kind: "heading", label: "Hero Headline" };
        }
        if (paraEl || (hero.eyebrow && clickedText.includes(hero.eyebrow))) {
            if (hero.eyebrow && clickedText.includes(hero.eyebrow)) {
                return { subKey: "eyebrow", kind: "text", label: "Hero Eyebrow" };
            }
            return { subKey: "subtitle", kind: "paragraph", label: "Hero Subtitle" };
        }
        return { subKey: "section", kind: "section", label: "Hero Section" };
    }

    if (sectionId === "products") {
        const products = config?.products || {};
        const inGrid = Boolean(target.closest(".grid"));
        if (inGrid) {
            const cardIdx = findIndexInList(target, ".grid > *", frameEl);
            const itemName = products.items?.[cardIdx]?.name || `Product ${cardIdx + 1}`;
            if (isImageClick) {
                return {
                    subKey: "productImage",
                    kind: "image",
                    itemIndex: cardIdx,
                    label: `Product Image: ${itemName}`,
                };
            }
            if (btnEl) {
                return {
                    subKey: "productButton",
                    kind: "button",
                    itemIndex: cardIdx,
                    label: "Product Button",
                };
            }
            return {
                subKey: "productItem",
                kind: "card",
                itemIndex: cardIdx,
                label: `Product Card: ${itemName}`,
            };
        }
        if (headingEl) {
            return { subKey: "sectionTitle", kind: "heading", label: "Products Heading" };
        }
        if (paraEl) {
            return { subKey: "subtitle", kind: "paragraph", label: "Products Subtitle" };
        }
        return { subKey: "section", kind: "section", label: "Products Section" };
    }

    if (sectionId === "about") {
        const about = config?.about || {};
        if (isImageClick) {
            return { subKey: "image", kind: "image", label: "About Image" };
        }
        if (btnEl) {
            return { subKey: "button", kind: "button", label: "About Button" };
        }
        if (headingEl) {
            return { subKey: "heading", kind: "heading", label: "About Heading" };
        }
        if (paraEl) {
            if (about.eyebrow && clickedText === about.eyebrow) {
                return { subKey: "eyebrow", kind: "text", label: "About Eyebrow" };
            }
            return { subKey: "description", kind: "paragraph", label: "About Description" };
        }
        return { subKey: "section", kind: "section", label: "About Section" };
    }

    if (sectionId === "testimonials") {
        const reviews = config?.testimonials || {};
        const figure = target.closest("figure");
        if (figure) {
            const cardIdx = findIndexInList(target, "figure", frameEl);
            const reviewer = reviews.items?.[cardIdx]?.name || `Review ${cardIdx + 1}`;
            return {
                subKey: "reviewItem",
                kind: isImageClick ? "image" : "card",
                itemIndex: cardIdx,
                label: `Review: ${reviewer}`,
            };
        }
        if (headingEl) {
            return { subKey: "heading", kind: "heading", label: "Reviews Heading" };
        }
        if (paraEl) {
            return { subKey: "subtitle", kind: "paragraph", label: "Reviews Subtitle" };
        }
        return { subKey: "section", kind: "section", label: "Testimonials Section" };
    }

    if (sectionId === "footer") {
        if (isImageClick || target.closest("span.font-bold, h2, h3")) {
            return { subKey: "logo", kind: "image", label: "Footer Brand & Logo" };
        }
        if (btnEl) {
            return { subKey: "links", kind: "link", label: "Footer Links" };
        }
        if (paraEl) {
            return { subKey: "description", kind: "paragraph", label: "Footer Description" };
        }
        return { subKey: "section", kind: "section", label: "Footer Section" };
    }

    // Custom section
    const customCfg = config?.custom?.[sectionId] || {};
    if (isImageClick) {
        if (Array.isArray(customCfg.items) && customCfg.items.length > 0 && target.closest(".grid, figure")) {
            const itemIndex = findIndexInList(target, ".grid > *, figure", frameEl);
            return {
                subKey: "itemImage",
                kind: "image",
                itemIndex,
                label: `Item Image ${itemIndex + 1}`,
            };
        }
        return {
            subKey: customCfg.type === "cta" ? "bgImage" : "image",
            kind: "image",
            label: "Section Image",
        };
    }
    if (btnEl) {
        const bText = btnEl.textContent?.trim() || "";
        if (customCfg.secondaryButtonText && bText.includes(customCfg.secondaryButtonText)) {
            return { subKey: "secondaryButton", kind: "button", label: "Secondary Button" };
        }
        return { subKey: "button", kind: "button", label: "Button" };
    }
    if (headingEl) {
        return { subKey: "heading", kind: "heading", label: "Heading" };
    }
    if (paraEl) {
        return { subKey: "subtitle", kind: "paragraph", label: "Text / Subtitle" };
    }
    return { subKey: "section", kind: "section", label: sectionId };
}

function Frame({
    id,
    label,
    isCustom = false,
    isFirst = false,
    isLast = false,
    editor,
    active,
    activeSubLabel = "",
    onSelect,
    onMutateSection,
    onDropComponent,
    sectionStyle,
    scopedCss = "",
    className = "",
    children,
}) {
    const [dropEdge, setDropEdge] = useState(null);

    if (!editor) {
        return (
            <div id={id} style={sectionStyle} className={className}>
                {scopedCss && <style>{scopedCss}</style>}
                {children}
            </div>
        );
    }

    const handleDragOver = (e) => {
        if (!e.dataTransfer?.types?.includes("application/tandav-component")) return;
        e.preventDefault();
        const rect = e.currentTarget.getBoundingClientRect();
        const midY = rect.top + rect.height / 2;
        setDropEdge(e.clientY < midY ? "before" : "after");
    };

    const handleDragLeave = () => {
        if (dropEdge) setDropEdge(null);
    };

    const handleDrop = (e) => {
        const raw = e.dataTransfer?.getData("application/tandav-component");
        if (!raw) return;
        e.preventDefault();
        e.stopPropagation();
        const pos = dropEdge || "after";
        setDropEdge(null);
        try {
            const payload = JSON.parse(raw);
            onDropComponent?.(payload, id, pos);
        } catch {
            // ignore invalid payload
        }
    };

    return (
        <div
            id={`sec-${id}`}
            data-section={id}
            style={sectionStyle}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            // keep every link inside the preview from navigating away from the editor
            onClickCapture={(e) => {
                if (e.target.closest?.("a[href]")) e.preventDefault();
            }}
            onClick={(e) => onSelect?.(id, e.target, e.currentTarget)}
            className={`group/section relative scroll-mt-24 ${className} ${
                active
                    ? "outline-2 -outline-offset-2 outline-orange-500"
                    : "hover:outline-2 hover:-outline-offset-2 hover:outline-orange-300"
            }`}
        >
            {scopedCss && <style>{scopedCss}</style>}

            {dropEdge === "before" && (
                <div className="pointer-events-none absolute inset-x-0 top-0 z-[70] h-1 bg-orange-600 shadow">
                    <span className="absolute left-1/2 top-0 -translate-x-1/2 rounded-b bg-orange-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        Insert above {label}
                    </span>
                </div>
            )}

            {dropEdge === "after" && (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[70] h-1 bg-orange-600 shadow">
                    <span className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-t bg-orange-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        Insert below {label}
                    </span>
                </div>
            )}

            <span
                className={`pointer-events-none absolute left-2 top-2 z-[60] rounded bg-orange-600 px-2 py-0.5 text-[10px] font-semibold text-white shadow ${
                    active ? "block" : "hidden group-hover/section:block"
                }`}
            >
                {active && activeSubLabel && activeSubLabel !== label
                    ? `${label} · ${activeSubLabel}`
                    : label}
            </span>

            {active && onMutateSection && (
                <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute right-2 top-2 z-[60] flex items-center gap-1 rounded-lg border border-orange-200 bg-white/95 px-1.5 py-1 text-gray-700 shadow-md backdrop-blur-xs"
                >
                    <button
                        type="button"
                        disabled={isFirst || id === "navbar" || id === "footer"}
                        onClick={() => onMutateSection(id, "up")}
                        title="Move section up"
                        className="rounded p-1 hover:bg-orange-50 hover:text-orange-600 disabled:opacity-30 cursor-pointer"
                    >
                        <ArrowUp size={13} />
                    </button>
                    <button
                        type="button"
                        disabled={isLast || id === "navbar" || id === "footer"}
                        onClick={() => onMutateSection(id, "down")}
                        title="Move section down"
                        className="rounded p-1 hover:bg-orange-50 hover:text-orange-600 disabled:opacity-30 cursor-pointer"
                    >
                        <ArrowDown size={13} />
                    </button>
                    {isCustom && (
                        <button
                            type="button"
                            onClick={() => onMutateSection(id, "duplicate")}
                            title="Duplicate"
                            className="rounded p-1 hover:bg-orange-50 hover:text-orange-600 cursor-pointer"
                        >
                            <Copy size={13} />
                        </button>
                    )}
                    <button
                        type="button"
                        disabled={id === "navbar"}
                        onClick={() => onMutateSection(id, isCustom ? "delete" : "hide")}
                        title={isCustom ? "Delete section" : "Hide section"}
                        className="rounded p-1 text-red-500 hover:bg-red-50 disabled:opacity-30 cursor-pointer"
                    >
                        {isCustom ? <Trash2 size={13} /> : <EyeOff size={13} />}
                    </button>
                </div>
            )}

            {children}
        </div>
    );
}

const getSectionConfig = (config, id) => {
    switch (id) {
        case "navbar": return config.navbar;
        case "hero": return config.hero;
        case "products": return config.products;
        case "about": return config.about;
        case "testimonials": return config.testimonials;
        case "footer": return config.footer;
        default: return config.custom?.[id];
    }
};

const isVisible = (config, id) => {
    if (id === "navbar") return true;
    return getSectionConfig(config, id)?.visible !== false;
};

function Storefront({
    config,
    editor = false,
    activeSection = null,
    selectedElement = null,
    onSelectSection,
    onSelectChildElement,
    onMutateSection,
    onMutateContainerChild,
    onDropComponent,
    onDropComponentInContainer,
    isLoggedIn = false,
    user = null,
    onLogout,
    onOpenAuth,
    storeSlug = null,
    rootClassName = "",
    sectionClassNames = {},
}) {
    const [darkMode, setDarkMode] = useState(false);
    useGoogleFont(config.theme?.font);

    const { navbar, footer } = config;

    const renderSection = (section) => {
        switch (section.id) {
            case "navbar":
                return (
                    <Navbar
                        {...navbar}
                        announcementText={navbar.enableAnnouncement ? navbar.announcementText : ""}
                        isLoggedIn={isLoggedIn}
                        userName={user?.name || "Store Owner"}
                        userEmail={user?.email || ""}
                        onLogout={onLogout}
                        onOpenAuth={onOpenAuth}
                        darkMode={darkMode}
                        onToggleDarkMode={() => setDarkMode((d) => !d)}
                    />
                );
            case "hero":
                return <HeroSection {...config.hero} />;
            case "products":
                return (
                    <Products
                        {...config.products}
                        storeSlug={storeSlug}
                    />
                );
            case "about":
                return <About {...config.about} />;
            case "testimonials":
                return <Testimonials {...config.testimonials} />;
            case "footer":
                return (
                    <Footer
                        {...footer}
                        logoName={footer.useNavbarLogo ? navbar.logoName : footer.logoName}
                        logoImg={footer.useNavbarLogo ? navbar.logoImg : footer.logoImg}
                    />
                );
            default: {
                const custom = config.custom?.[section.id];
                return custom ? (
                    <CustomSection
                        {...custom}
                        sectionId={section.id}
                        editor={editor}
                        selectedElement={selectedElement}
                        onSelectChildElement={onSelectChildElement}
                        onMutateContainerChild={onMutateContainerChild}
                        onDropComponentInContainer={onDropComponentInContainer}
                    />
                ) : null;
            }
        }
    };

    const visibleSections = config.sections.filter((section) => isVisible(config, section.id));

    return (
        <div
            id="top"
            style={themeStyle(config.theme)}
            onDragOver={(e) => {
                if (!editor) return;
                if (e.dataTransfer?.types?.includes("application/tandav-component")) {
                    e.preventDefault();
                }
            }}
            onDrop={(e) => {
                if (!editor) return;
                const raw = e.dataTransfer?.getData("application/tandav-component");
                if (!raw) return;
                e.preventDefault();
                try {
                    const payload = JSON.parse(raw);
                    onDropComponent?.(payload, null, "after");
                } catch {
                    // ignore
                }
            }}
            className={`relative isolate min-h-full ${rootClassName}`.trim()}
        >
            {visibleSections.map((section, idx) => {
                const isNavbar = section.id === "navbar";
                const isCustom = !CORE_IDS.has(section.id);
                const sectionCfg = getSectionConfig(config, section.id);
                const sectionStyle =
                    isCustom && sectionCfg?.type === "element"
                        ? undefined
                        : buildInlineStyle(sectionCfg);
                const scopeSel = editor ? `#sec-${section.id}` : `#${section.id}`;
                const scopedCss = buildScopedElementCss(scopeSel, sectionCfg);

                const templateSectionClass = sectionClassNames?.[section.id] || "";
                const frameClass = [
                    isNavbar ? `${navbar.isSticky ? "sticky top-0" : "relative"} z-50` : "",
                    templateSectionClass,
                ]
                    .filter(Boolean)
                    .join(" ");

                return (
                    <Frame
                        key={section.id}
                        id={section.id}
                        label={section.label}
                        isCustom={isCustom}
                        isFirst={idx === 0}
                        isLast={idx === visibleSections.length - 1}
                        editor={editor}
                        active={activeSection === section.id}
                        activeSubLabel={
                            selectedElement?.id === section.id
                                ? selectedElement?.elementLabel || ""
                                : ""
                        }
                        onSelect={(id, target, currentTarget) => {
                            const resolved = resolveClickedElement(
                                id,
                                target,
                                currentTarget,
                                config
                            );
                            onSelectSection?.(id, resolved);
                        }}
                        onMutateSection={onMutateSection}
                        onDropComponent={onDropComponent}
                        sectionStyle={sectionStyle}
                        scopedCss={scopedCss}
                        className={frameClass}
                    >
                        {renderSection(section)}
                    </Frame>
                );
            })}
        </div>
    );
}

export default Storefront;
