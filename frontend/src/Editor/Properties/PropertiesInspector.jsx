// Editor/Properties/PropertiesInspector.jsx

import { useState } from "react";
import {
    X,
    FileText,
    Palette,
    Layout,
    Code2,
    Type,
    AlignLeft,
    AlignCenter,
    AlignRight,
    RotateCcw,
    Layers,
    Settings2,
    Plus,
    Trash2,
    ArrowLeft,
    Copy,
    Eye,
    EyeOff,
    ChevronRight,
} from "lucide-react";
import { CUSTOM_TYPES } from "../customSectionsConfig";
import {
    ELEMENT_KIND_OPTIONS,
    ELEMENT_LABELS,
    makeContainerChild,
    makeElementData,
} from "../elementCatalog";
import { NAVBAR_PRESETS } from "../navbarConfig";
import { HERO_VARIANTS, switchHeroVariant } from "../heroConfig";
import { CORE_IDS } from "../storeConfig";
import {
    ABOUT_FIELDS,
    BACKGROUND_OPTIONS,
    PRODUCTS_FIELDS,
    SPACING_OPTIONS,
    TESTIMONIALS_FIELDS,
} from "../sectionsConfig";
import { SchemaForm } from "../panelControls";

const tabs = [
    { id: "content", label: "Content", icon: FileText },
    { id: "style", label: "Style", icon: Palette },
    { id: "layout", label: "Layout", icon: Layout },
    { id: "advanced", label: "Advanced", icon: Code2 },
];

const inputClass =
    "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-100";

const labelClass =
    "mb-1.5 block text-[11px] font-medium text-gray-600";

function ElementSpecificFields({ kind, data = {}, onChangeData }) {
    const update = (key, val) => onChangeData({ ...data, [key]: val });

    switch (kind) {
        case "heading":
            return (
                <div className="space-y-3">
                    <div>
                        <label className={labelClass}>Heading Tag</label>
                        <select
                            value={data.tag || "h2"}
                            onChange={(e) => update("tag", e.target.value)}
                            className={inputClass}
                        >
                            <option value="h1">H1 (Hero Display)</option>
                            <option value="h2">H2 (Section Title)</option>
                            <option value="h3">H3 (Subheading)</option>
                        </select>
                    </div>
                    <div>
                        <label className={labelClass}>Eyebrow Label</label>
                        <input
                            value={data.eyebrow || ""}
                            onChange={(e) => update("eyebrow", e.target.value)}
                            placeholder="Optional badge text"
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label className={labelClass}>Heading Text</label>
                        <input
                            value={data.text || ""}
                            onChange={(e) => update("text", e.target.value)}
                            placeholder="Enter heading"
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label className={labelClass}>Subtitle</label>
                        <textarea
                            rows={2}
                            value={data.subtitle || ""}
                            onChange={(e) => update("subtitle", e.target.value)}
                            placeholder="Optional supporting copy"
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label className={labelClass}>Alignment</label>
                        <select
                            value={data.align || "center"}
                            onChange={(e) => update("align", e.target.value)}
                            className={inputClass}
                        >
                            <option value="left">Left</option>
                            <option value="center">Center</option>
                            <option value="right">Right</option>
                        </select>
                    </div>
                </div>
            );

        case "paragraph":
            return (
                <div className="space-y-3">
                    <div>
                        <label className={labelClass}>Paragraph Text</label>
                        <textarea
                            rows={6}
                            value={data.text || ""}
                            onChange={(e) => update("text", e.target.value)}
                            placeholder="Enter paragraph content"
                            className={`${inputClass} resize-y`}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className={labelClass}>Alignment</label>
                            <select
                                value={data.align || "left"}
                                onChange={(e) => update("align", e.target.value)}
                                className={inputClass}
                            >
                                <option value="left">Left</option>
                                <option value="center">Center</option>
                                <option value="right">Right</option>
                            </select>
                        </div>
                        <div>
                            <label className={labelClass}>Max Width</label>
                            <input
                                value={data.maxWidth || ""}
                                onChange={(e) => update("maxWidth", e.target.value)}
                                placeholder="720px"
                                className={inputClass}
                            />
                        </div>
                    </div>
                </div>
            );

        case "badge":
            return (
                <div className="space-y-3">
                    <div>
                        <label className={labelClass}>Badge Text</label>
                        <input
                            value={data.text || ""}
                            onChange={(e) => update("text", e.target.value)}
                            className={inputClass}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className={labelClass}>Color Tone</label>
                            <select
                                value={data.tone || "brand"}
                                onChange={(e) => update("tone", e.target.value)}
                                className={inputClass}
                            >
                                <option value="brand">Brand</option>
                                <option value="dark">Dark</option>
                                <option value="emerald">Emerald</option>
                                <option value="amber">Amber</option>
                                <option value="rose">Rose</option>
                            </select>
                        </div>
                        <div>
                            <label className={labelClass}>Pill Style</label>
                            <select
                                value={data.pillStyle || "soft"}
                                onChange={(e) => update("pillStyle", e.target.value)}
                                className={inputClass}
                            >
                                <option value="soft">Soft Tint</option>
                                <option value="solid">Solid</option>
                                <option value="outline">Outline</option>
                            </select>
                        </div>
                    </div>
                    <div>
                        <label className={labelClass}>Link URL (optional)</label>
                        <input
                            value={data.link || ""}
                            onChange={(e) => update("link", e.target.value)}
                            placeholder="#products"
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label className={labelClass}>Alignment</label>
                        <select
                            value={data.align || "center"}
                            onChange={(e) => update("align", e.target.value)}
                            className={inputClass}
                        >
                            <option value="left">Left</option>
                            <option value="center">Center</option>
                            <option value="right">Right</option>
                        </select>
                    </div>
                </div>
            );

        case "button":
        case "button_group":
            return (
                <div className="space-y-3">
                    <div>
                        <label className={labelClass}>Primary Button Label</label>
                        <input
                            value={data.text || ""}
                            onChange={(e) => update("text", e.target.value)}
                            placeholder="Get Started"
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label className={labelClass}>Primary Button Link</label>
                        <input
                            value={data.link || ""}
                            onChange={(e) => update("link", e.target.value)}
                            placeholder="#products or https://..."
                            className={inputClass}
                        />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                        <div>
                            <label className={labelClass}>Variant</label>
                            <select
                                value={data.variant || "solid"}
                                onChange={(e) => update("variant", e.target.value)}
                                className={inputClass}
                            >
                                <option value="solid">Solid</option>
                                <option value="outline">Outline</option>
                                <option value="ghost">Soft Ghost</option>
                                <option value="dark">Dark</option>
                            </select>
                        </div>
                        <div>
                            <label className={labelClass}>Size</label>
                            <select
                                value={data.size || "md"}
                                onChange={(e) => update("size", e.target.value)}
                                className={inputClass}
                            >
                                <option value="sm">Small</option>
                                <option value="md">Medium</option>
                                <option value="lg">Large</option>
                            </select>
                        </div>
                        <div>
                            <label className={labelClass}>Corners</label>
                            <select
                                value={data.radius || "rounded-full"}
                                onChange={(e) => update("radius", e.target.value)}
                                className={inputClass}
                            >
                                <option value="rounded-full">Pill</option>
                                <option value="rounded-xl">Rounded</option>
                                <option value="rounded-lg">Soft</option>
                                <option value="rounded-none">Square</option>
                            </select>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className={labelClass}>Alignment</label>
                            <select
                                value={data.align || "center"}
                                onChange={(e) => update("align", e.target.value)}
                                className={inputClass}
                            >
                                <option value="left">Left</option>
                                <option value="center">Center</option>
                                <option value="right">Right</option>
                            </select>
                        </div>
                        <label className="mt-5 flex items-center gap-2 text-[11px] font-medium text-gray-700 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={Boolean(data.fullWidth)}
                                onChange={(e) => update("fullWidth", e.target.checked)}
                            />
                            Full Width
                        </label>
                    </div>
                    <div className="border-t border-gray-100 pt-3 space-y-2">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                            Secondary Button (optional)
                        </p>
                        <input
                            value={data.secondaryText || ""}
                            onChange={(e) => update("secondaryText", e.target.value)}
                            placeholder="Secondary label (leave blank to hide)"
                            className={inputClass}
                        />
                        {data.secondaryText && (
                            <div className="grid grid-cols-2 gap-2">
                                <input
                                    value={data.secondaryLink || ""}
                                    onChange={(e) => update("secondaryLink", e.target.value)}
                                    placeholder="#about"
                                    className={inputClass}
                                />
                                <select
                                    value={data.secondaryVariant || "outline"}
                                    onChange={(e) => update("secondaryVariant", e.target.value)}
                                    className={inputClass}
                                >
                                    <option value="outline">Outline</option>
                                    <option value="ghost">Ghost</option>
                                    <option value="solid">Solid</option>
                                    <option value="dark">Dark</option>
                                </select>
                            </div>
                        )}
                    </div>
                </div>
            );

        case "image":
            return (
                <div className="space-y-3">
                    <div>
                        <label className={labelClass}>Image URL</label>
                        <input
                            value={data.src || ""}
                            onChange={(e) => update("src", e.target.value)}
                            placeholder="https://images.unsplash.com/..."
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label className={labelClass}>Alt Text</label>
                        <input
                            value={data.alt || ""}
                            onChange={(e) => update("alt", e.target.value)}
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label className={labelClass}>Caption (optional)</label>
                        <input
                            value={data.caption || ""}
                            onChange={(e) => update("caption", e.target.value)}
                            className={inputClass}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className={labelClass}>Aspect Ratio</label>
                            <select
                                value={data.ratio || "landscape"}
                                onChange={(e) => update("ratio", e.target.value)}
                                className={inputClass}
                            >
                                <option value="auto">Original</option>
                                <option value="landscape">Landscape 16:10</option>
                                <option value="wide">Wide 21:9</option>
                                <option value="square">Square 1:1</option>
                                <option value="portrait">Portrait 3:4</option>
                            </select>
                        </div>
                        <div>
                            <label className={labelClass}>Fit</label>
                            <select
                                value={data.objectFit || "cover"}
                                onChange={(e) => update("objectFit", e.target.value)}
                                className={inputClass}
                            >
                                <option value="cover">Cover</option>
                                <option value="contain">Contain</option>
                            </select>
                        </div>
                    </div>
                    <div>
                        <label className={labelClass}>Link URL (optional)</label>
                        <input
                            value={data.link || ""}
                            onChange={(e) => update("link", e.target.value)}
                            placeholder="https://..."
                            className={inputClass}
                        />
                    </div>
                </div>
            );

        case "video":
            return (
                <div className="space-y-3">
                    <div>
                        <label className={labelClass}>Title (optional)</label>
                        <input
                            value={data.title || ""}
                            onChange={(e) => update("title", e.target.value)}
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label className={labelClass}>Video URL (YouTube, Vimeo, or .mp4)</label>
                        <input
                            value={data.src || ""}
                            onChange={(e) => update("src", e.target.value)}
                            placeholder="https://www.youtube.com/watch?v=..."
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label className={labelClass}>Aspect Ratio</label>
                        <select
                            value={data.aspectRatio || "16:9"}
                            onChange={(e) => update("aspectRatio", e.target.value)}
                            className={inputClass}
                        >
                            <option value="16:9">Widescreen (16:9)</option>
                            <option value="4:3">Classic (4:3)</option>
                            <option value="1:1">Square (1:1)</option>
                        </select>
                    </div>
                    <div>
                        <label className={labelClass}>Caption</label>
                        <input
                            value={data.caption || ""}
                            onChange={(e) => update("caption", e.target.value)}
                            className={inputClass}
                        />
                    </div>
                </div>
            );

        case "card":
            return (
                <div className="space-y-3">
                    <div>
                        <label className={labelClass}>Card Image URL</label>
                        <input
                            value={data.image || ""}
                            onChange={(e) => update("image", e.target.value)}
                            placeholder="https://..."
                            className={inputClass}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className={labelClass}>Badge</label>
                            <input
                                value={data.badge || ""}
                                onChange={(e) => update("badge", e.target.value)}
                                placeholder="Featured"
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Price / Tag</label>
                            <input
                                value={data.price || ""}
                                onChange={(e) => update("price", e.target.value)}
                                placeholder="₹999"
                                className={inputClass}
                            />
                        </div>
                    </div>
                    <div>
                        <label className={labelClass}>Title</label>
                        <input
                            value={data.title || ""}
                            onChange={(e) => update("title", e.target.value)}
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label className={labelClass}>Description</label>
                        <textarea
                            rows={3}
                            value={data.subtitle || ""}
                            onChange={(e) => update("subtitle", e.target.value)}
                            className={inputClass}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className={labelClass}>Button Text</label>
                            <input
                                value={data.buttonText || ""}
                                onChange={(e) => update("buttonText", e.target.value)}
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Button Link</label>
                            <input
                                value={data.buttonLink || ""}
                                onChange={(e) => update("buttonLink", e.target.value)}
                                className={inputClass}
                            />
                        </div>
                    </div>
                    <div>
                        <label className={labelClass}>Card Surface</label>
                        <select
                            value={data.cardStyle || "elevated"}
                            onChange={(e) => update("cardStyle", e.target.value)}
                            className={inputClass}
                        >
                            <option value="elevated">Elevated Shadow</option>
                            <option value="bordered">Bordered</option>
                            <option value="flat">Flat</option>
                        </select>
                    </div>
                </div>
            );

        case "icon_box":
            return (
                <div className="space-y-3">
                    <div>
                        <label className={labelClass}>Icon</label>
                        <select
                            value={data.icon || "sparkles"}
                            onChange={(e) => update("icon", e.target.value)}
                            className={inputClass}
                        >
                            <option value="sparkles">Sparkles</option>
                            <option value="bolt">Bolt / Fast</option>
                            <option value="shield">Shield / Secure</option>
                            <option value="star">Star</option>
                            <option value="heart">Heart</option>
                            <option value="support">Support</option>
                            <option value="truck">Shipping</option>
                            <option value="check">Checkmark</option>
                        </select>
                    </div>
                    <div>
                        <label className={labelClass}>Title</label>
                        <input
                            value={data.title || ""}
                            onChange={(e) => update("title", e.target.value)}
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label className={labelClass}>Description</label>
                        <textarea
                            rows={3}
                            value={data.text || ""}
                            onChange={(e) => update("text", e.target.value)}
                            className={inputClass}
                        />
                    </div>
                </div>
            );

        case "list": {
            const listItems = Array.isArray(data.items) ? data.items : [];
            return (
                <div className="space-y-3">
                    <div>
                        <label className={labelClass}>List Heading</label>
                        <input
                            value={data.title || ""}
                            onChange={(e) => update("title", e.target.value)}
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label className={labelClass}>List Marker</label>
                        <select
                            value={data.styleType || "check"}
                            onChange={(e) => update("styleType", e.target.value)}
                            className={inputClass}
                        >
                            <option value="check">Checkmark</option>
                            <option value="bullet">Bullet Dot</option>
                            <option value="number">Numbered Steps</option>
                        </select>
                    </div>
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <label className="text-[11px] font-medium text-gray-600">
                                Items ({listItems.length})
                            </label>
                            <button
                                type="button"
                                onClick={() =>
                                    update("items", [...listItems, { text: "New point" }])
                                }
                                className="text-[10px] font-bold text-orange-600 hover:underline cursor-pointer"
                            >
                                + Add item
                            </button>
                        </div>
                        {listItems.map((it, idx) => (
                            <div key={idx} className="flex items-center gap-1.5">
                                <input
                                    value={typeof it === "string" ? it : it?.text || ""}
                                    onChange={(e) => {
                                        const next = [...listItems];
                                        next[idx] = { text: e.target.value };
                                        update("items", next);
                                    }}
                                    className={inputClass}
                                />
                                <button
                                    type="button"
                                    onClick={() =>
                                        update(
                                            "items",
                                            listItems.filter((_, i) => i !== idx)
                                        )
                                    }
                                    className="rounded p-1.5 text-red-500 hover:bg-red-50 cursor-pointer"
                                    aria-label="Remove item"
                                >
                                    <Trash2 size={13} />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            );
        }

        case "alert":
            return (
                <div className="space-y-3">
                    <div>
                        <label className={labelClass}>Tone</label>
                        <select
                            value={data.tone || "info"}
                            onChange={(e) => update("tone", e.target.value)}
                            className={inputClass}
                        >
                            <option value="info">Info Blue</option>
                            <option value="success">Success Green</option>
                            <option value="warning">Warning Amber</option>
                            <option value="brand">Brand Tint</option>
                        </select>
                    </div>
                    <div>
                        <label className={labelClass}>Alert Title</label>
                        <input
                            value={data.title || ""}
                            onChange={(e) => update("title", e.target.value)}
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label className={labelClass}>Message</label>
                        <textarea
                            rows={3}
                            value={data.text || ""}
                            onChange={(e) => update("text", e.target.value)}
                            className={inputClass}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <input
                            value={data.buttonText || ""}
                            onChange={(e) => update("buttonText", e.target.value)}
                            placeholder="Button text"
                            className={inputClass}
                        />
                        <input
                            value={data.buttonLink || ""}
                            onChange={(e) => update("buttonLink", e.target.value)}
                            placeholder="#products"
                            className={inputClass}
                        />
                    </div>
                </div>
            );

        case "divider":
            return (
                <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className={labelClass}>Line Style</label>
                            <select
                                value={data.styleType || "solid"}
                                onChange={(e) => update("styleType", e.target.value)}
                                className={inputClass}
                            >
                                <option value="solid">Solid</option>
                                <option value="dashed">Dashed</option>
                                <option value="dotted">Dotted</option>
                                <option value="gradient">Brand Gradient</option>
                            </select>
                        </div>
                        <div>
                            <label className={labelClass}>Thickness</label>
                            <input
                                value={data.thickness || "1px"}
                                onChange={(e) => update("thickness", e.target.value)}
                                placeholder="1px"
                                className={inputClass}
                            />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className={labelClass}>Width</label>
                            <input
                                value={data.width || "100%"}
                                onChange={(e) => update("width", e.target.value)}
                                placeholder="100% or 240px"
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Center Label</label>
                            <input
                                value={data.label || ""}
                                onChange={(e) => update("label", e.target.value)}
                                placeholder="Optional text"
                                className={inputClass}
                            />
                        </div>
                    </div>
                </div>
            );

        case "spacer":
            return (
                <div className="space-y-3">
                    <div>
                        <label className={labelClass}>Spacer Height</label>
                        <select
                            value={data.height || "56px"}
                            onChange={(e) => update("height", e.target.value)}
                            className={inputClass}
                        >
                            <option value="24px">Extra Small (24px)</option>
                            <option value="40px">Small (40px)</option>
                            <option value="56px">Medium (56px)</option>
                            <option value="80px">Large (80px)</option>
                            <option value="120px">Extra Large (120px)</option>
                        </select>
                    </div>
                    <div>
                        <label className={labelClass}>Custom Height</label>
                        <input
                            value={data.height || ""}
                            onChange={(e) => update("height", e.target.value)}
                            placeholder="e.g. 64px"
                            className={inputClass}
                        />
                    </div>
                </div>
            );

        case "socials": {
            const socialItems = Array.isArray(data.items) ? data.items : [];
            return (
                <div className="space-y-3">
                    <div>
                        <label className={labelClass}>Heading</label>
                        <input
                            value={data.heading || ""}
                            onChange={(e) => update("heading", e.target.value)}
                            className={inputClass}
                        />
                    </div>
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <label className="text-[11px] font-medium text-gray-600">
                                Social Profiles
                            </label>
                            <button
                                type="button"
                                onClick={() =>
                                    update("items", [
                                        ...socialItems,
                                        { platform: "instagram", url: "https://", label: "Instagram" },
                                    ])
                                }
                                className="text-[10px] font-bold text-orange-600 hover:underline cursor-pointer"
                            >
                                + Add link
                            </button>
                        </div>
                        {socialItems.map((it, idx) => (
                            <div key={idx} className="space-y-1.5 rounded-lg border border-gray-100 bg-gray-50 p-2">
                                <div className="flex items-center gap-1.5">
                                    <select
                                        value={it.platform || "instagram"}
                                        onChange={(e) => {
                                            const next = [...socialItems];
                                            next[idx] = { ...it, platform: e.target.value };
                                            update("items", next);
                                        }}
                                        className={inputClass}
                                    >
                                        <option value="instagram">Instagram</option>
                                        <option value="twitter">X / Twitter</option>
                                        <option value="facebook">Facebook</option>
                                        <option value="linkedin">LinkedIn</option>
                                        <option value="youtube">YouTube</option>
                                    </select>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            update(
                                                "items",
                                                socialItems.filter((_, i) => i !== idx)
                                            )
                                        }
                                        className="rounded p-1 text-red-500 hover:bg-red-50 cursor-pointer"
                                    >
                                        <Trash2 size={13} />
                                    </button>
                                </div>
                                <input
                                    value={it.label || ""}
                                    onChange={(e) => {
                                        const next = [...socialItems];
                                        next[idx] = { ...it, label: e.target.value };
                                        update("items", next);
                                    }}
                                    placeholder="Label"
                                    className={inputClass}
                                />
                                <input
                                    value={it.url || ""}
                                    onChange={(e) => {
                                        const next = [...socialItems];
                                        next[idx] = { ...it, url: e.target.value };
                                        update("items", next);
                                    }}
                                    placeholder="https://..."
                                    className={inputClass}
                                />
                            </div>
                        ))}
                    </div>
                </div>
            );
        }

        default:
            return null;
    }
}

export default function PropertiesInspector({
    rightWidth,
    selectedElement,
    config,
    setConfig,
    onSelectElement,
    onMutateSection,
    onMutateContainerChild,
    onClose,
}) {
    const [activeTab, setActiveTab] = useState("content");

    const sections = config?.sections || [];
    const isChildSelected =
        selectedElement?.type === "child" &&
        Boolean(selectedElement?.sectionId) &&
        Boolean(selectedElement?.elementId);

    const selectedId = isChildSelected
        ? selectedElement.sectionId
        : selectedElement?.id || selectedElement?.sectionId || selectedElement?._id;

    const sectionMeta = sections.find(
        (s) => s.id === selectedId || s._id === selectedId
    );
    const isCore = Boolean(selectedId && CORE_IDS.has(selectedId));
    const coreObj = isCore ? config?.[selectedId] || {} : null;
    const customObj = !isCore && selectedId ? config?.custom?.[selectedId] || null : null;

    const childObj = isChildSelected
        ? (customObj?.elements || []).find((el) => el.id === selectedElement.elementId) || null
        : null;

    const targetObj = isChildSelected ? childObj : coreObj || customObj;

    // Unified updater for target styles / layout / customCss / root properties
    const updateTarget = (group, property, value) => {
        if (!selectedId || !targetObj) return;

        if (isChildSelected) {
            setConfig((prev) => {
                const container = prev.custom?.[selectedId];
                if (!container) return prev;
                return {
                    ...prev,
                    custom: {
                        ...prev.custom,
                        [selectedId]: {
                            ...container,
                            elements: (container.elements || []).map((el) => {
                                if (el.id !== selectedElement.elementId) return el;
                                if (group === "root") {
                                    if (property === "kind") {
                                        return {
                                            ...el,
                                            kind: value,
                                            label: ELEMENT_LABELS[value] || el.label,
                                            data: makeElementData(value, el.data),
                                        };
                                    }
                                    return { ...el, [property]: value };
                                }
                                return {
                                    ...el,
                                    [group]: {
                                        ...(el[group] || {}),
                                        [property]: value,
                                    },
                                };
                            }),
                        },
                    },
                };
            });
            return;
        }

        if (isCore) {
            setConfig((prev) => {
                const curr = prev[selectedId] || {};
                if (group === "root") {
                    return {
                        ...prev,
                        [selectedId]: {
                            ...curr,
                            [property]: value,
                        },
                    };
                }
                return {
                    ...prev,
                    [selectedId]: {
                        ...curr,
                        [group]: {
                            ...(curr[group] || {}),
                            [property]: value,
                        },
                    },
                };
            });
            return;
        }

        if (customObj) {
            if (group === "root" && property === "label") {
                setConfig((prev) => ({
                    ...prev,
                    sections: (prev.sections || []).map((s) =>
                        s.id === selectedId ? { ...s, label: value } : s
                    ),
                }));
                return;
            }

            setConfig((prev) => {
                const curr = prev.custom?.[selectedId] || {};
                if (group === "root") {
                    if (curr.type === "element" && property === "kind") {
                        return {
                            ...prev,
                            custom: {
                                ...prev.custom,
                                [selectedId]: {
                                    ...curr,
                                    kind: value,
                                    data: makeElementData(value, curr.data),
                                },
                            },
                        };
                    }
                    return {
                        ...prev,
                        custom: {
                            ...prev.custom,
                            [selectedId]: {
                                ...curr,
                                [property]: value,
                            },
                        },
                    };
                }
                return {
                    ...prev,
                    custom: {
                        ...prev.custom,
                        [selectedId]: {
                            ...curr,
                            [group]: {
                                ...(curr[group] || {}),
                                [property]: value,
                            },
                        },
                    },
                };
            });
        }
    };

    const resetStyle = () => {
        if (!selectedId || !targetObj) return;
        if (isChildSelected) {
            setConfig((prev) => ({
                ...prev,
                custom: {
                    ...prev.custom,
                    [selectedId]: {
                        ...prev.custom[selectedId],
                        elements: (prev.custom[selectedId]?.elements || []).map((el) =>
                            el.id === selectedElement.elementId
                                ? { ...el, styles: {}, layout: {}, customCss: "" }
                                : el
                        ),
                    },
                },
            }));
            return;
        }
        if (isCore) {
            setConfig((prev) => ({
                ...prev,
                [selectedId]: {
                    ...prev[selectedId],
                    styles: {},
                    layout: {},
                    customCss: "",
                },
            }));
            return;
        }
        setConfig((prev) => ({
            ...prev,
            custom: {
                ...prev.custom,
                [selectedId]: {
                    ...prev.custom[selectedId],
                    styles: {},
                    layout: {},
                    customCss: "",
                },
            },
        }));
    };

    const styles = targetObj?.styles || {};
    const layout = targetObj?.layout || {};
    const customCss = targetObj?.customCss || "";

    const title = isChildSelected
        ? childObj?.label || ELEMENT_LABELS[childObj?.kind] || "Element"
        : sectionMeta?.label ||
          selectedElement?.label ||
          selectedElement?.name ||
          selectedId ||
          "Element";

    const typeSubtitle = isChildSelected
        ? `${ELEMENT_LABELS[childObj?.kind] || "Child"} inside ${sectionMeta?.label || "Container"}`
        : customObj?.type === "element"
            ? `Element · ${ELEMENT_LABELS[customObj.kind] || customObj.kind}`
            : customObj?.type
                ? `Section · ${CUSTOM_TYPES[customObj.type]?.label || customObj.type}`
                : isCore
                    ? `Built-in Section`
                    : selectedElement?.type || "Element";

    const addChildToActiveContainer = (kind) => {
        if (!selectedId || customObj?.type !== "container") return;
        const child = makeContainerChild(kind);
        setConfig((prev) => {
            const container = prev.custom?.[selectedId];
            if (!container) return prev;
            return {
                ...prev,
                custom: {
                    ...prev.custom,
                    [selectedId]: {
                        ...container,
                        elements: [...(container.elements || []), child],
                    },
                },
            };
        });
        onSelectElement?.({
            type: "child",
            sectionId: selectedId,
            elementId: child.id,
            label: child.label,
        });
    };

    const renderCoreContent = () => {
        if (!coreObj) return null;
        const setCore = (patch) =>
            setConfig((prev) => ({
                ...prev,
                [selectedId]: {
                    ...(prev[selectedId] || {}),
                    ...patch,
                },
            }));

        switch (selectedId) {
            case "navbar":
                return (
                    <div className="space-y-4">
                        <div>
                            <label className={labelClass}>Navbar Design Preset</label>
                            <div className="grid grid-cols-2 gap-1.5">
                                {NAVBAR_PRESETS.map((preset) => (
                                    <button
                                        key={preset.id}
                                        type="button"
                                        onClick={() => setCore(preset.patch)}
                                        className="rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-2 text-left text-[11px] font-semibold text-gray-700 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700 cursor-pointer"
                                    >
                                        {preset.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div>
                            <label className={labelClass}>Brand Logo Name</label>
                            <input
                                value={coreObj.logoName || ""}
                                onChange={(e) => setCore({ logoName: e.target.value })}
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Logo Image URL</label>
                            <input
                                value={coreObj.logoImg || ""}
                                onChange={(e) => setCore({ logoImg: e.target.value })}
                                placeholder="/logo.png or https://..."
                                className={inputClass}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <label className="flex items-center gap-2 rounded-lg border border-gray-200 p-2 text-[11px] font-medium text-gray-700 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={coreObj.isSticky !== false}
                                    onChange={(e) => setCore({ isSticky: e.target.checked })}
                                />
                                Sticky Header
                            </label>
                            <label className="flex items-center gap-2 rounded-lg border border-gray-200 p-2 text-[11px] font-medium text-gray-700 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={Boolean(coreObj.enableSearch)}
                                    onChange={(e) => setCore({ enableSearch: e.target.checked })}
                                />
                                Search Bar
                            </label>
                            <label className="flex items-center gap-2 rounded-lg border border-gray-200 p-2 text-[11px] font-medium text-gray-700 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={Boolean(coreObj.enableCartBadge)}
                                    onChange={(e) => setCore({ enableCartBadge: e.target.checked })}
                                />
                                Cart Badge
                            </label>
                            <label className="flex items-center gap-2 rounded-lg border border-gray-200 p-2 text-[11px] font-medium text-gray-700 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={Boolean(coreObj.enableAnnouncement)}
                                    onChange={(e) => setCore({ enableAnnouncement: e.target.checked })}
                                />
                                Top Banner
                            </label>
                        </div>
                        {coreObj.enableAnnouncement && (
                            <div>
                                <label className={labelClass}>Announcement Banner Text</label>
                                <input
                                    value={coreObj.announcementText || ""}
                                    onChange={(e) => setCore({ announcementText: e.target.value })}
                                    className={inputClass}
                                />
                            </div>
                        )}
                        <div className="grid grid-cols-2 gap-2 border-t border-gray-100 pt-3">
                            <div>
                                <label className={labelClass}>Login Button Text</label>
                                <input
                                    value={coreObj.loginText || ""}
                                    onChange={(e) => setCore({ loginText: e.target.value })}
                                    className={inputClass}
                                />
                            </div>
                            <div>
                                <label className={labelClass}>Sign Up Button Text</label>
                                <input
                                    value={coreObj.signUpText || ""}
                                    onChange={(e) => setCore({ signUpText: e.target.value })}
                                    className={inputClass}
                                />
                            </div>
                        </div>
                        <div className="border-t border-gray-100 pt-3 space-y-2">
                            <div className="flex items-center justify-between">
                                <span className="text-[11px] font-semibold text-gray-700">
                                    Navigation Links
                                </span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setCore({
                                            navLinks: [
                                                ...(coreObj.navLinks || []),
                                                { name: "New Link", href: "#", badge: "", children: [] },
                                            ],
                                        })
                                    }
                                    className="text-[10px] font-bold text-orange-600 hover:underline cursor-pointer"
                                >
                                    + Add link
                                </button>
                            </div>
                            {(coreObj.navLinks || []).map((navItem, idx) => (
                                <div key={idx} className="grid grid-cols-[1fr_1fr_auto] items-center gap-1.5">
                                    <input
                                        value={navItem.name || ""}
                                        onChange={(e) => {
                                            const next = [...(coreObj.navLinks || [])];
                                            next[idx] = { ...navItem, name: e.target.value };
                                            setCore({ navLinks: next });
                                        }}
                                        placeholder="Label"
                                        className={inputClass}
                                    />
                                    <input
                                        value={navItem.href || ""}
                                        onChange={(e) => {
                                            const next = [...(coreObj.navLinks || [])];
                                            next[idx] = { ...navItem, href: e.target.value };
                                            setCore({ navLinks: next });
                                        }}
                                        placeholder="#section"
                                        className={inputClass}
                                    />
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setCore({
                                                navLinks: (coreObj.navLinks || []).filter(
                                                    (_, i) => i !== idx
                                                ),
                                            })
                                        }
                                        className="rounded p-1.5 text-red-500 hover:bg-red-50 cursor-pointer"
                                    >
                                        <Trash2 size={13} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                );

            case "hero":
                return (
                    <div className="space-y-4">
                        <div>
                            <label className={labelClass}>Hero Design Variant</label>
                            <select
                                value={coreObj.variant || "banner"}
                                onChange={(e) =>
                                    setConfig((prev) => ({
                                        ...prev,
                                        hero: switchHeroVariant(prev.hero || {}, e.target.value),
                                    }))
                                }
                                className={inputClass}
                            >
                                {HERO_VARIANTS.map((v) => (
                                    <option key={v.id} value={v.id}>
                                        {v.label} — {v.desc}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className={labelClass}>Eyebrow Badge</label>
                            <input
                                value={coreObj.eyebrow || ""}
                                onChange={(e) => setCore({ eyebrow: e.target.value })}
                                placeholder="Small highlight above headline"
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Headline</label>
                            <textarea
                                rows={2}
                                value={coreObj.title || ""}
                                onChange={(e) => setCore({ title: e.target.value })}
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Subtitle</label>
                            <textarea
                                rows={3}
                                value={coreObj.subtitle || ""}
                                onChange={(e) => setCore({ subtitle: e.target.value })}
                                className={inputClass}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className={labelClass}>Primary CTA</label>
                                <input
                                    value={coreObj.buttonText || ""}
                                    onChange={(e) => setCore({ buttonText: e.target.value })}
                                    className={inputClass}
                                />
                            </div>
                            <div>
                                <label className={labelClass}>Primary Link</label>
                                <input
                                    value={coreObj.buttonLink || ""}
                                    onChange={(e) => setCore({ buttonLink: e.target.value })}
                                    className={inputClass}
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className={labelClass}>Secondary CTA</label>
                                <input
                                    value={coreObj.secondaryButtonText || ""}
                                    onChange={(e) => setCore({ secondaryButtonText: e.target.value })}
                                    className={inputClass}
                                />
                            </div>
                            <div>
                                <label className={labelClass}>Secondary Link</label>
                                <input
                                    value={coreObj.secondaryButtonLink || ""}
                                    onChange={(e) => setCore({ secondaryButtonLink: e.target.value })}
                                    className={inputClass}
                                />
                            </div>
                        </div>
                        <div>
                            <label className={labelClass}>Background Image URL</label>
                            <input
                                value={coreObj.bgImage || ""}
                                onChange={(e) => setCore({ bgImage: e.target.value })}
                                placeholder="https://..."
                                className={inputClass}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className={labelClass}>Height</label>
                                <select
                                    value={coreObj.height || "auto"}
                                    onChange={(e) => setCore({ height: e.target.value })}
                                    className={inputClass}
                                >
                                    <option value="auto">Auto</option>
                                    <option value="sm">Small (320px)</option>
                                    <option value="md">Medium (480px)</option>
                                    <option value="lg">Large (640px)</option>
                                    <option value="screen">Full Screen</option>
                                </select>
                            </div>
                            <div>
                                <label className={labelClass}>Alignment</label>
                                <select
                                    value={coreObj.align || "left"}
                                    onChange={(e) => setCore({ align: e.target.value })}
                                    className={inputClass}
                                >
                                    <option value="left">Left</option>
                                    <option value="center">Center</option>
                                    <option value="right">Right</option>
                                </select>
                            </div>
                        </div>
                    </div>
                );

            case "products":
                return (
                    <SchemaForm
                        fields={PRODUCTS_FIELDS}
                        values={coreObj}
                        onChange={(k, v) => setCore({ [k]: v })}
                    />
                );

            case "about":
                return (
                    <SchemaForm
                        fields={ABOUT_FIELDS}
                        values={coreObj}
                        onChange={(k, v) => setCore({ [k]: v })}
                    />
                );

            case "testimonials":
                return (
                    <SchemaForm
                        fields={TESTIMONIALS_FIELDS}
                        values={coreObj}
                        onChange={(k, v) => setCore({ [k]: v })}
                    />
                );

            case "footer":
                return (
                    <div className="space-y-3">
                        <div>
                            <label className={labelClass}>Footer Logo Name</label>
                            <input
                                value={coreObj.logoName || ""}
                                onChange={(e) => setCore({ logoName: e.target.value })}
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Brand Summary</label>
                            <textarea
                                rows={3}
                                value={coreObj.description || ""}
                                onChange={(e) => setCore({ description: e.target.value })}
                                className={inputClass}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className={labelClass}>Contact Email</label>
                                <input
                                    value={coreObj.email || ""}
                                    onChange={(e) => setCore({ email: e.target.value })}
                                    className={inputClass}
                                />
                            </div>
                            <div>
                                <label className={labelClass}>Phone</label>
                                <input
                                    value={coreObj.phone || ""}
                                    onChange={(e) => setCore({ phone: e.target.value })}
                                    className={inputClass}
                                />
                            </div>
                        </div>
                        <div>
                            <label className={labelClass}>Address</label>
                            <input
                                value={coreObj.address || ""}
                                onChange={(e) => setCore({ address: e.target.value })}
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Footer Surface Theme</label>
                            <select
                                value={coreObj.backgroundColor || "black"}
                                onChange={(e) => setCore({ backgroundColor: e.target.value })}
                                className={inputClass}
                            >
                                <option value="black">Dark Black</option>
                                <option value="slate">Slate Dark</option>
                                <option value="white">White</option>
                                <option value="gray">Soft Gray</option>
                                <option value="orange">Brand Orange</option>
                                <option value="indigo">Indigo</option>
                                <option value="emerald">Emerald</option>
                                <option value="rose">Rose</option>
                            </select>
                        </div>
                        <div>
                            <label className={labelClass}>Copyright Line</label>
                            <input
                                value={coreObj.copyright || ""}
                                onChange={(e) => setCore({ copyright: e.target.value })}
                                className={inputClass}
                            />
                        </div>
                    </div>
                );

            default:
                return null;
        }
    };

    const renderCustomContent = () => {
        if (!customObj) return null;
        const setCustom = (patch) =>
            setConfig((prev) => ({
                ...prev,
                custom: {
                    ...prev.custom,
                    [selectedId]: {
                        ...prev.custom[selectedId],
                        ...patch,
                    },
                },
            }));

        if (customObj.type === "element") {
            return (
                <div className="space-y-4">
                    <div>
                        <label className={labelClass}>Element Type</label>
                        <select
                            value={customObj.kind || "heading"}
                            onChange={(e) => updateTarget("root", "kind", e.target.value)}
                            className={inputClass}
                        >
                            {ELEMENT_KIND_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <ElementSpecificFields
                        kind={customObj.kind || "heading"}
                        data={customObj.data || {}}
                        onChangeData={(nextData) => setCustom({ data: nextData })}
                    />

                    <div className="grid grid-cols-2 gap-2 border-t border-gray-100 pt-3">
                        <div>
                            <label className={labelClass}>Background</label>
                            <select
                                value={customObj.background || "white"}
                                onChange={(e) => setCustom({ background: e.target.value })}
                                className={inputClass}
                            >
                                {BACKGROUND_OPTIONS.map((o) => (
                                    <option key={o.value} value={o.value}>
                                        {o.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className={labelClass}>Section Padding</label>
                            <select
                                value={customObj.spacing || "compact"}
                                onChange={(e) => setCustom({ spacing: e.target.value })}
                                className={inputClass}
                            >
                                {SPACING_OPTIONS.map((o) => (
                                    <option key={o.value} value={o.value}>
                                        {o.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>
            );
        }

        if (customObj.type === "container") {
            const spec = CUSTOM_TYPES.container;
            const childList = Array.isArray(customObj.elements) ? customObj.elements : [];

            return (
                <div className="space-y-4">
                    <SchemaForm
                        fields={spec.fields}
                        values={customObj}
                        onChange={(k, v) => setCustom({ [k]: v })}
                    />

                    <div className="border-t border-gray-100 pt-3 space-y-2.5">
                        <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold text-gray-900">
                                Child Elements ({childList.length})
                            </h4>
                        </div>

                        {childList.length > 0 ? (
                            <div className="space-y-1.5">
                                {childList.map((child) => (
                                    <div
                                        key={child.id}
                                        className="flex items-center justify-between gap-2 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-2"
                                    >
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onSelectElement?.({
                                                    type: "child",
                                                    sectionId: selectedId,
                                                    elementId: child.id,
                                                    label: child.label || child.kind,
                                                })
                                            }
                                            className="flex min-w-0 flex-1 items-center justify-between text-left cursor-pointer"
                                        >
                                            <span className="truncate text-[11px] font-semibold text-gray-800 hover:text-orange-600">
                                                {child.label || ELEMENT_LABELS[child.kind] || child.kind}
                                            </span>
                                            <ChevronRight size={13} className="shrink-0 text-gray-400" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onMutateContainerChild?.(selectedId, child.id, "delete")
                                            }
                                            className="rounded p-1 text-red-500 hover:bg-red-50 cursor-pointer"
                                            title="Delete element"
                                        >
                                            <Trash2 size={12} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-[11px] text-gray-400">
                                No elements inside yet.
                            </p>
                        )}

                        <div className="pt-1">
                            <label className={labelClass}>Add Element Inside Container</label>
                            <div className="flex flex-wrap gap-1.5">
                                {[
                                    ["heading", "+ Heading"],
                                    ["paragraph", "+ Paragraph"],
                                    ["button", "+ Button"],
                                    ["badge", "+ Badge"],
                                    ["image", "+ Image"],
                                    ["card", "+ Card"],
                                    ["icon_box", "+ Icon Box"],
                                    ["divider", "+ Divider"],
                                    ["spacer", "+ Spacer"],
                                ].map(([kindKey, btnLabel]) => (
                                    <button
                                        key={kindKey}
                                        type="button"
                                        onClick={() => addChildToActiveContainer(kindKey)}
                                        className="inline-flex items-center gap-1 rounded-md border border-orange-200 bg-orange-50 px-2 py-1 text-[10px] font-semibold text-orange-700 hover:bg-orange-100 cursor-pointer"
                                    >
                                        <Plus size={10} />
                                        {btnLabel.replace("+ ", "")}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            );
        }

        const spec = CUSTOM_TYPES[customObj.type] || CUSTOM_TYPES.text;
        return (
            <SchemaForm
                fields={spec.fields}
                values={customObj}
                onChange={(k, v) => setCustom({ [k]: v })}
            />
        );
    };

    return (
        <aside
            style={{ width: `${rightWidth}px` }}
            className="z-20 flex h-full min-w-0 shrink-0 flex-col border-l border-gray-200 bg-white"
        >
            {/* HEADER */}
            <div className="flex h-[65px] shrink-0 items-center justify-between border-b border-gray-200 px-4">
                <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                        <Settings2 size={18} />
                    </div>

                    <div className="min-w-0">
                        <h3 className="text-sm font-bold text-gray-900">
                            Properties
                        </h3>

                        <p className="truncate text-[11px] text-gray-400">
                            {targetObj ? `Editing ${title}` : "Select an element"}
                        </p>
                    </div>
                </div>

                <button
                    onClick={onClose}
                    title="Close inspector"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 cursor-pointer"
                >
                    <X size={17} />
                </button>
            </div>

            {!targetObj ? (
                /* EMPTY STATE */
                <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
                        <Layers size={25} />
                    </div>

                    <h3 className="text-sm font-semibold text-gray-800">
                        Nothing selected
                    </h3>

                    <p className="mt-2 max-w-[220px] text-xs leading-5 text-gray-400">
                        Click any section, card, heading, image, or button in the preview to inspect and customize it.
                    </p>
                </div>
            ) : (
                <>
                    {/* SELECTED ELEMENT HEADER */}
                    <div className="shrink-0 border-b border-gray-100 px-4 py-3">
                        {isChildSelected && (
                            <button
                                type="button"
                                onClick={() =>
                                    onSelectElement?.({
                                        type: "section",
                                        id: selectedId,
                                        label: sectionMeta?.label || "Container",
                                    })
                                }
                                className="mb-2 inline-flex items-center gap-1 text-[10px] font-semibold text-orange-600 hover:underline cursor-pointer"
                            >
                                <ArrowLeft size={11} />
                                Back to {sectionMeta?.label || "Container"}
                            </button>
                        )}

                        <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-600">
                                <Type size={16} />
                            </div>

                            <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-semibold text-gray-900">
                                    {title}
                                </p>

                                <p className="mt-0.5 truncate text-[10px] text-gray-400">
                                    {typeSubtitle}
                                </p>
                            </div>

                            {(selectedId !== "navbar" || isChildSelected) && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        updateTarget(
                                            "root",
                                            "visible",
                                            targetObj.visible === false
                                        )
                                    }
                                    title={
                                        targetObj.visible === false
                                            ? "Show element"
                                            : "Hide element"
                                    }
                                    className={`flex h-7 w-7 items-center justify-center rounded-md border text-xs transition cursor-pointer ${
                                        targetObj.visible === false
                                            ? "border-amber-200 bg-amber-50 text-amber-600"
                                            : "border-emerald-200 bg-emerald-50 text-emerald-700"
                                    }`}
                                >
                                    {targetObj.visible === false ? (
                                        <EyeOff size={13} />
                                    ) : (
                                        <Eye size={13} />
                                    )}
                                </button>
                            )}
                        </div>
                    </div>

                    {/* TABS */}
                    <div className="grid shrink-0 grid-cols-4 gap-1 border-b border-gray-200 px-2 pt-2">
                        {tabs.map((tab) => {
                            const Icon = tab.icon;
                            const active = activeTab === tab.id;

                            return (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`flex flex-col items-center gap-1 rounded-t-lg border-b-2 px-1 py-2.5 text-[10px] font-semibold transition cursor-pointer ${
                                        active
                                            ? "border-orange-600 bg-orange-50/50 text-orange-600"
                                            : "border-transparent text-gray-400 hover:bg-gray-50 hover:text-gray-700"
                                    }`}
                                >
                                    <Icon size={16} />
                                    {tab.label}
                                </button>
                            );
                        })}
                    </div>

                    {/* TAB CONTENT */}
                    <div className="flex-1 space-y-5 overflow-y-auto p-4 text-xs [scrollbar-width:thin]">
                        {/* CONTENT TAB */}
                        {activeTab === "content" && (
                            <>
                                {!isCore && (
                                    <div>
                                        <label className={labelClass}>
                                            {isChildSelected ? "Element Label" : "Section Name"}
                                        </label>
                                        <input
                                            value={
                                                isChildSelected
                                                    ? childObj?.label || ""
                                                    : sectionMeta?.label || ""
                                            }
                                            onChange={(e) =>
                                                updateTarget("root", "label", e.target.value)
                                            }
                                            placeholder="Element name"
                                            className={inputClass}
                                        />
                                    </div>
                                )}

                                {isChildSelected ? (
                                    <div className="space-y-4">
                                        <div>
                                            <label className={labelClass}>Element Type</label>
                                            <select
                                                value={childObj?.kind || "heading"}
                                                onChange={(e) =>
                                                    updateTarget("root", "kind", e.target.value)
                                                }
                                                className={inputClass}
                                            >
                                                {ELEMENT_KIND_OPTIONS.map((opt) => (
                                                    <option key={opt.value} value={opt.value}>
                                                        {opt.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <ElementSpecificFields
                                            kind={childObj?.kind || "heading"}
                                            data={childObj?.data || {}}
                                            onChangeData={(nextData) =>
                                                updateTarget("root", "data", nextData)
                                            }
                                        />
                                    </div>
                                ) : isCore ? (
                                    renderCoreContent()
                                ) : (
                                    renderCustomContent()
                                )}
                            </>
                        )}

                        {/* STYLE TAB */}
                        {activeTab === "style" && (
                            <>
                                <div className="space-y-4">
                                    <div>
                                        <h4 className="text-xs font-bold text-gray-900">
                                            Typography
                                        </h4>
                                        <p className="mt-1 text-[11px] text-gray-400">
                                            Overrides apply immediately on the selected {isChildSelected ? "element" : "section"}.
                                        </p>
                                    </div>

                                    <div>
                                        <label className={labelClass}>Font Family</label>
                                        <select
                                            value={styles.fontFamily || ""}
                                            onChange={(e) =>
                                                updateTarget("styles", "fontFamily", e.target.value)
                                            }
                                            className={inputClass}
                                        >
                                            <option value="">Theme Default</option>
                                            <option value="Inter">Inter</option>
                                            <option value="Arial">Arial</option>
                                            <option value="Roboto">Roboto</option>
                                            <option value="Poppins">Poppins</option>
                                            <option value="Georgia">Georgia</option>
                                            <option value="Playfair Display">Playfair Display</option>
                                            <option value="monospace">Monospace</option>
                                        </select>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2">
                                        <div>
                                            <label className={labelClass}>Font Size</label>
                                            <input
                                                type="text"
                                                value={styles.fontSize || ""}
                                                onChange={(e) =>
                                                    updateTarget("styles", "fontSize", e.target.value)
                                                }
                                                placeholder="e.g. 18px"
                                                className={inputClass}
                                            />
                                        </div>
                                        <div>
                                            <label className={labelClass}>Font Weight</label>
                                            <select
                                                value={styles.fontWeight || ""}
                                                onChange={(e) =>
                                                    updateTarget("styles", "fontWeight", e.target.value)
                                                }
                                                className={inputClass}
                                            >
                                                <option value="">Default</option>
                                                <option value="300">Light</option>
                                                <option value="400">Regular</option>
                                                <option value="500">Medium</option>
                                                <option value="600">Semibold</option>
                                                <option value="700">Bold</option>
                                                <option value="800">Extra Bold</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-4 border-t border-gray-100 pt-4">
                                    <h4 className="text-xs font-bold text-gray-900">Colors</h4>

                                    <div>
                                        <label className={labelClass}>Text Color</label>
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="color"
                                                value={styles.color || "#1f2937"}
                                                onChange={(e) =>
                                                    updateTarget("styles", "color", e.target.value)
                                                }
                                                className="h-9 w-10 cursor-pointer rounded-lg border border-gray-200 bg-white p-1"
                                            />
                                            <input
                                                value={styles.color || ""}
                                                onChange={(e) =>
                                                    updateTarget("styles", "color", e.target.value)
                                                }
                                                placeholder="Default"
                                                className={`${inputClass} font-mono`}
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className={labelClass}>Background Color</label>
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="color"
                                                value={styles.backgroundColor || "#ffffff"}
                                                onChange={(e) =>
                                                    updateTarget(
                                                        "styles",
                                                        "backgroundColor",
                                                        e.target.value
                                                    )
                                                }
                                                className="h-9 w-10 cursor-pointer rounded-lg border border-gray-200 bg-white p-1"
                                            />
                                            <input
                                                value={styles.backgroundColor || ""}
                                                onChange={(e) =>
                                                    updateTarget(
                                                        "styles",
                                                        "backgroundColor",
                                                        e.target.value
                                                    )
                                                }
                                                placeholder="Default"
                                                className={`${inputClass} font-mono`}
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-3 border-t border-gray-100 pt-4">
                                    <h4 className="text-xs font-bold text-gray-900">
                                        Borders & Shadow
                                    </h4>

                                    <div className="grid grid-cols-2 gap-2">
                                        <div>
                                            <label className={labelClass}>Border Radius</label>
                                            <input
                                                value={styles.borderRadius || ""}
                                                onChange={(e) =>
                                                    updateTarget(
                                                        "styles",
                                                        "borderRadius",
                                                        e.target.value
                                                    )
                                                }
                                                placeholder="12px"
                                                className={inputClass}
                                            />
                                        </div>
                                        <div>
                                            <label className={labelClass}>Opacity (0–1)</label>
                                            <input
                                                value={styles.opacity || ""}
                                                onChange={(e) =>
                                                    updateTarget("styles", "opacity", e.target.value)
                                                }
                                                placeholder="1"
                                                className={inputClass}
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className={labelClass}>Border</label>
                                        <input
                                            value={styles.border || ""}
                                            onChange={(e) =>
                                                updateTarget("styles", "border", e.target.value)
                                            }
                                            placeholder="1px solid #e5e7eb"
                                            className={inputClass}
                                        />
                                    </div>

                                    <div>
                                        <label className={labelClass}>Box Shadow</label>
                                        <input
                                            value={styles.boxShadow || ""}
                                            onChange={(e) =>
                                                updateTarget("styles", "boxShadow", e.target.value)
                                            }
                                            placeholder="0 10px 25px rgba(0,0,0,0.08)"
                                            className={inputClass}
                                        />
                                    </div>
                                </div>
                            </>
                        )}

                        {/* LAYOUT TAB */}
                        {activeTab === "layout" && (
                            <>
                                <div>
                                    <h4 className="text-xs font-bold text-gray-900">
                                        Spacing & Dimensions
                                    </h4>
                                    <p className="mt-1 text-[11px] text-gray-400">
                                        Customize padding, margin, width, and text alignment.
                                    </p>
                                </div>

                                <div className="space-y-3">
                                    <h4 className="text-[11px] font-semibold text-gray-700">
                                        Padding
                                    </h4>
                                    <div className="grid grid-cols-2 gap-2">
                                        {[
                                            ["paddingTop", "Top"],
                                            ["paddingBottom", "Bottom"],
                                            ["paddingLeft", "Left"],
                                            ["paddingRight", "Right"],
                                        ].map(([key, label]) => (
                                            <div key={key}>
                                                <label className={labelClass}>{label}</label>
                                                <input
                                                    value={layout[key] || ""}
                                                    onChange={(e) =>
                                                        updateTarget("layout", key, e.target.value)
                                                    }
                                                    placeholder="0px"
                                                    className={inputClass}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-3 border-t border-gray-100 pt-4">
                                    <h4 className="text-[11px] font-semibold text-gray-700">
                                        Margin
                                    </h4>
                                    <div className="grid grid-cols-2 gap-2">
                                        {[
                                            ["marginTop", "Top"],
                                            ["marginBottom", "Bottom"],
                                            ["marginLeft", "Left"],
                                            ["marginRight", "Right"],
                                        ].map(([key, label]) => (
                                            <div key={key}>
                                                <label className={labelClass}>{label}</label>
                                                <input
                                                    value={layout[key] || ""}
                                                    onChange={(e) =>
                                                        updateTarget("layout", key, e.target.value)
                                                    }
                                                    placeholder="0px"
                                                    className={inputClass}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-3 border-t border-gray-100 pt-4">
                                    <h4 className="text-[11px] font-semibold text-gray-700">
                                        Dimensions
                                    </h4>
                                    <div className="grid grid-cols-2 gap-2">
                                        {[
                                            ["width", "Width"],
                                            ["height", "Height"],
                                            ["maxWidth", "Max Width"],
                                            ["minHeight", "Min Height"],
                                        ].map(([key, label]) => (
                                            <div key={key}>
                                                <label className={labelClass}>{label}</label>
                                                <input
                                                    value={layout[key] || ""}
                                                    onChange={(e) =>
                                                        updateTarget("layout", key, e.target.value)
                                                    }
                                                    placeholder="auto"
                                                    className={inputClass}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-3 border-t border-gray-100 pt-4">
                                    <h4 className="text-[11px] font-semibold text-gray-700">
                                        Text Alignment
                                    </h4>
                                    <div className="flex rounded-lg border border-gray-200 p-1">
                                        {[
                                            ["left", AlignLeft],
                                            ["center", AlignCenter],
                                            ["right", AlignRight],
                                        ].map(([value, Icon]) => (
                                            <button
                                                key={value}
                                                type="button"
                                                onClick={() =>
                                                    updateTarget("layout", "textAlign", value)
                                                }
                                                className={`flex flex-1 items-center justify-center rounded-md py-2 transition cursor-pointer ${
                                                    (layout.textAlign || "") === value
                                                        ? "bg-orange-50 text-orange-600"
                                                        : "text-gray-500 hover:bg-gray-50"
                                                }`}
                                            >
                                                <Icon size={16} />
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </>
                        )}

                        {/* ADVANCED TAB */}
                        {activeTab === "advanced" && (
                            <>
                                <div>
                                    <h4 className="text-xs font-bold text-gray-900">
                                        Custom Inline CSS
                                    </h4>
                                    <p className="mt-1 text-[11px] text-gray-400">
                                        Standard CSS declarations (e.g. letter-spacing: 0.05em;). Applied live.
                                    </p>
                                </div>

                                <div>
                                    <label className={labelClass}>CSS Declarations</label>
                                    <textarea
                                        rows={9}
                                        value={customCss}
                                        onChange={(e) =>
                                            updateTarget("root", "customCss", e.target.value)
                                        }
                                        placeholder={`border-radius: 16px;\nbox-shadow: 0 8px 24px rgba(0,0,0,0.08);`}
                                        spellCheck={false}
                                        className="w-full resize-y rounded-lg border border-gray-200 bg-gray-50 p-3 font-mono text-[11px] leading-6 text-gray-700 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                                    />
                                </div>

                                <div className="space-y-2 border-t border-gray-100 pt-4">
                                    <h4 className="text-xs font-bold text-gray-900">
                                        Quick Actions
                                    </h4>

                                    <div className="flex flex-wrap gap-2">
                                        {isChildSelected ? (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onMutateContainerChild?.(
                                                            selectedId,
                                                            selectedElement.elementId,
                                                            "duplicate"
                                                        )
                                                    }
                                                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-[11px] font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                                                >
                                                    <Copy size={12} /> Duplicate
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onMutateContainerChild?.(
                                                            selectedId,
                                                            selectedElement.elementId,
                                                            "delete"
                                                        )
                                                    }
                                                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-[11px] font-semibold text-red-600 hover:bg-red-100 cursor-pointer"
                                                >
                                                    <Trash2 size={12} /> Delete Element
                                                </button>
                                            </>
                                        ) : !isCore ? (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onMutateSection?.(selectedId, "duplicate")
                                                    }
                                                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-[11px] font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                                                >
                                                    <Copy size={12} /> Duplicate Section
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onMutateSection?.(selectedId, "delete")
                                                    }
                                                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-[11px] font-semibold text-red-600 hover:bg-red-100 cursor-pointer"
                                                >
                                                    <Trash2 size={12} /> Delete Section
                                                </button>
                                            </>
                                        ) : null}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    {/* FOOTER */}
                    <div className="flex shrink-0 items-center justify-between border-t border-gray-200 bg-white px-4 py-3">
                        <button
                            type="button"
                            onClick={resetStyle}
                            className="flex items-center gap-1.5 rounded-lg px-2 py-2 text-[11px] font-medium text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 cursor-pointer"
                        >
                            <RotateCcw size={13} />
                            Reset styles
                        </button>

                        <span className="text-[10px] text-gray-400">
                            Auto-save enabled
                        </span>
                    </div>
                </>
            )}
        </aside>
    );
}
