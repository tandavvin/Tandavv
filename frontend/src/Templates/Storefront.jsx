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
import { themeStyle, useGoogleFont } from "../utils/theme";
import { buildInlineStyle } from "../Editor/elementCatalog";
import { CORE_IDS } from "../Editor/storeConfig";

function detectClickedSubTarget(target) {
    if (!target || typeof target.closest !== "function") return "section";
    if (target.closest("[data-el='button'], [data-el='secondary-button'], a, button")) {
        return "buttons";
    }
    if (target.closest("[data-el='image'], img, video, iframe")) {
        return "media";
    }
    if (target.closest("[data-el='heading'], [data-el='eyebrow'], h1, h2, h3")) {
        return "heading";
    }
    if (target.closest("[data-el='description'], [data-el='subtitle'], p")) {
        return "description";
    }
    if (target.closest("nav")) {
        return "navigation";
    }
    return "section";
}

function Frame({
    id,
    label,
    isCustom = false,
    isFirst = false,
    isLast = false,
    editor,
    active,
    onSelect,
    onMutateSection,
    onDropComponent,
    sectionStyle,
    className = "",
    children,
}) {
    const [dropEdge, setDropEdge] = useState(null);

    if (!editor) {
        return (
            <div id={id} style={sectionStyle} className={className}>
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
            onClick={(e) => {
                const subTarget = detectClickedSubTarget(e.target);
                onSelect?.(id, subTarget);
            }}
            className={`group/section relative scroll-mt-24 ${className} ${
                active
                    ? "outline-2 -outline-offset-2 outline-orange-500"
                    : "hover:outline-2 hover:-outline-offset-2 hover:outline-orange-300"
            }`}
        >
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
                {label}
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
    storeSlug = null,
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
            className="relative isolate min-h-full"
        >
            {visibleSections.map((section, idx) => {
                const isNavbar = section.id === "navbar";
                const isCustom = !CORE_IDS.has(section.id);
                const sectionCfg = getSectionConfig(config, section.id);
                const sectionStyle = isCustom && sectionCfg?.type === "element"
                    ? undefined
                    : buildInlineStyle(sectionCfg);

                // the navbar's frame is what sticks to the top while scrolling
                const frameClass = isNavbar ? `${navbar.isSticky ? "sticky top-0" : "relative"} z-50` : "";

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
                        onSelect={onSelectSection}
                        onMutateSection={onMutateSection}
                        onDropComponent={onDropComponent}
                        sectionStyle={sectionStyle}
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
