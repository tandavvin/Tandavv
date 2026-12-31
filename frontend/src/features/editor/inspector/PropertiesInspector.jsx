// Editor/Properties/PropertiesInspector.jsx

import { useState } from "react";
import {
    X,
    FileText,
    Palette,
    Layout,
    Type,
    AlignLeft,
    AlignCenter,
    AlignRight,
    RotateCcw,
    Layers,
    Settings2,
    Plus,
    Minus,
    ArrowLeft,
    Trash2,
    Eye,
    EyeOff,
    Image as ImageIcon,
    ChevronRight,
} from "lucide-react";
import { CUSTOM_TYPES } from "../config/customSectionsConfig";
import {
    ELEMENT_KIND_OPTIONS,
    ELEMENT_LABELS,
    makeContainerChild,
    makeElementData,
} from "../config/elementCatalog";
import { CORE_IDS } from "../config/storeConfig";
import { ImageField, SchemaForm } from "../panels/panelControls";
import { BACKGROUND_OPTIONS, SPACING_OPTIONS } from "../config/sectionsConfig";

const TABS = [
    { id: "content", label: "Content", icon: FileText },
    { id: "style", label: "Style", icon: Palette },
    { id: "layout", label: "Layout", icon: Layout },
];

const inputClass =
    "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-100";

const labelClass = "mb-1.5 block text-[11px] font-medium text-gray-600";

function stepPxValue(raw, delta) {
    const num = Number.parseFloat(String(raw || "0").replace(/[^0-9.-]/g, ""));
    const base = Number.isFinite(num) ? num : 0;
    return `${Math.max(0, Math.round(base + delta))}px`;
}

function ImagePreviewEditor({ label, value, onChange, hint }) {
    return (
        <div className="space-y-3">
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
                {value ? (
                    <div className="relative aspect-[16/10] w-full bg-white">
                        <img
                            src={value}
                            alt={label || "Selected"}
                            className="h-full w-full object-cover"
                        />
                    </div>
                ) : (
                    <div className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-1.5 text-gray-400">
                        <ImageIcon size={24} />
                        <span className="text-[11px] font-medium">No image selected</span>
                    </div>
                )}
            </div>

            <ImageField
                label={label || "Image source"}
                hint={hint}
                value={value || ""}
                onChange={onChange}
            />
        </div>
    );
}

function DirectionalBoxControl({ layout = {}, onChangeKey }) {
    const [activeSide, setActiveSide] = useState("Top");

    const sides = [
        { key: "paddingTop", label: "Top" },
        { key: "paddingRight", label: "Right" },
        { key: "paddingBottom", label: "Bottom" },
        { key: "paddingLeft", label: "Left" },
    ];

    const activeSpec = sides.find((s) => s.label === activeSide) || sides[0];
    const activeVal = layout[activeSpec.key] || "0px";

    const handleSidePlusClick = (side) => {
        setActiveSide(side.label);
        onChangeKey(side.key, stepPxValue(layout[side.key], 8));
    };

    const renderEdgeButton = (side) => {
        const current = layout[side.key] || "0px";
        const isActive = activeSide === side.label;

        return (
            <button
                type="button"
                onClick={() => handleSidePlusClick(side)}
                title={`Click + to increase ${side.label} dimension`}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                    isActive
                        ? "border-orange-500 bg-orange-50 text-orange-700 shadow-2xs"
                        : "border-gray-200 bg-white text-gray-700 hover:border-orange-300 hover:bg-orange-50/40"
                }`}
            >
                <span>{side.label}</span>
                <span className="font-mono text-[10px] text-gray-500">{current}</span>
                <span className="flex h-4 w-4 items-center justify-center rounded bg-orange-600 text-white">
                    <Plus size={11} />
                </span>
            </button>
        );
    };

    return (
        <div className="space-y-4">
            <div>
                <h4 className="text-xs font-bold text-gray-900">Directional Dimension</h4>
                <p className="mt-1 text-[11px] text-gray-400">
                    Click <span className="font-bold text-orange-600">+</span> on Top, Right, Bottom, or Left to adjust spacing & dimension.
                </p>
            </div>

            {/* Interactive Top / Right / Bottom / Left Cross Control */}
            <div className="flex flex-col items-center gap-3 rounded-xl border border-gray-200 bg-gray-50/70 p-4">
                <div>{renderEdgeButton(sides[0])}</div>

                <div className="flex w-full items-center justify-between gap-2">
                    <div>{renderEdgeButton(sides[3])}</div>

                    <div className="flex h-12 min-w-[68px] flex-col items-center justify-center rounded-lg border border-dashed border-gray-300 bg-white px-2 text-center">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-gray-400">
                            {activeSpec.label}
                        </span>
                        <span className="font-mono text-[11px] font-bold text-orange-600">
                            {activeVal}
                        </span>
                    </div>

                    <div>{renderEdgeButton(sides[1])}</div>
                </div>

                <div>{renderEdgeButton(sides[2])}</div>
            </div>

            {/* Selected Edge Fine Adjuster */}
            <div className="rounded-xl border border-orange-100 bg-orange-50/40 p-3 space-y-2">
                <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-gray-800">
                        Adjust {activeSpec.label}
                    </span>
                    <button
                        type="button"
                        onClick={() => onChangeKey(activeSpec.key, "")}
                        className="text-[10px] font-semibold text-gray-500 hover:text-orange-600 cursor-pointer"
                    >
                        Reset {activeSpec.label}
                    </button>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() =>
                            onChangeKey(activeSpec.key, stepPxValue(layout[activeSpec.key], -8))
                        }
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-100 cursor-pointer"
                        aria-label={`Decrease ${activeSpec.label}`}
                    >
                        <Minus size={13} />
                    </button>

                    <input
                        value={layout[activeSpec.key] || ""}
                        onChange={(e) => onChangeKey(activeSpec.key, e.target.value)}
                        placeholder="0px"
                        className={`${inputClass} text-center font-mono`}
                    />

                    <button
                        type="button"
                        onClick={() =>
                            onChangeKey(activeSpec.key, stepPxValue(layout[activeSpec.key], 8))
                        }
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-600 text-white hover:bg-orange-700 cursor-pointer"
                        aria-label={`Increase ${activeSpec.label}`}
                    >
                        <Plus size={13} />
                    </button>
                </div>
            </div>
        </div>
    );
}

function renderElementDataFields({ kind, data = {}, setData }) {
    if (kind === "image") {
        return (
            <ImagePreviewEditor
                label="Image Source"
                value={data.src}
                onChange={(val) => setData({ ...data, src: val })}
            />
        );
    }

    if (kind === "button" || kind === "button_group" || kind === "text_link") {
        return (
            <div className="space-y-3">
                <div>
                    <label className={labelClass}>
                        {kind === "text_link" ? "Link Label" : "Button Text"}
                    </label>
                    <input
                        value={data.text || ""}
                        onChange={(e) => setData({ ...data, text: e.target.value })}
                        className={inputClass}
                    />
                </div>
                <div>
                    <label className={labelClass}>Link URL</label>
                    <input
                        value={data.link || "#"}
                        onChange={(e) => setData({ ...data, link: e.target.value })}
                        className={inputClass}
                    />
                </div>
                {kind === "button_group" && (
                    <div>
                        <label className={labelClass}>Secondary Button Text</label>
                        <input
                            value={data.secondaryText || ""}
                            onChange={(e) =>
                                setData({ ...data, secondaryText: e.target.value })
                            }
                            className={inputClass}
                        />
                    </div>
                )}
            </div>
        );
    }

    if (kind === "custom_html") {
        return (
            <div className="space-y-3">
                <div>
                    <label className={labelClass}>Widget Title</label>
                    <input
                        value={data.title || ""}
                        onChange={(e) => setData({ ...data, title: e.target.value })}
                        className={inputClass}
                    />
                </div>
                <div>
                    <label className={labelClass}>Custom HTML / Embed Code</label>
                    <textarea
                        rows={6}
                        value={data.html || ""}
                        onChange={(e) => setData({ ...data, html: e.target.value })}
                        className={`${inputClass} font-mono`}
                    />
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {"text" in data && (
                <div>
                    <label className={labelClass}>Text</label>
                    <textarea
                        rows={3}
                        value={data.text || ""}
                        onChange={(e) => setData({ ...data, text: e.target.value })}
                        className={inputClass}
                    />
                </div>
            )}
            {"title" in data && (
                <div>
                    <label className={labelClass}>Title</label>
                    <input
                        value={data.title || ""}
                        onChange={(e) => setData({ ...data, title: e.target.value })}
                        className={inputClass}
                    />
                </div>
            )}
            {"subtitle" in data && (
                <div>
                    <label className={labelClass}>Subtitle</label>
                    <textarea
                        rows={2}
                        value={data.subtitle || ""}
                        onChange={(e) => setData({ ...data, subtitle: e.target.value })}
                        className={inputClass}
                    />
                </div>
            )}
            {"buttonText" in data && (
                <div>
                    <label className={labelClass}>Button Text</label>
                    <input
                        value={data.buttonText || ""}
                        onChange={(e) => setData({ ...data, buttonText: e.target.value })}
                        className={inputClass}
                    />
                </div>
            )}
            {"buttonLink" in data && (
                <div>
                    <label className={labelClass}>Button Link</label>
                    <input
                        value={data.buttonLink || ""}
                        onChange={(e) => setData({ ...data, buttonLink: e.target.value })}
                        className={inputClass}
                    />
                </div>
            )}
        </div>
    );
}

export default function PropertiesInspector({
    rightWidth,
    selectedElement,
    config,
    setConfig,
    onSelectElement,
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

    const targetSectionObj = coreObj || customObj;
    const subKey = selectedElement?.subKey || "section";
    const itemIndex =
        typeof selectedElement?.itemIndex === "number" ? selectedElement.itemIndex : 0;
    const isSubElement = !isChildSelected && subKey !== "section";

    const updateSectionField = (patch) => {
        if (!selectedId) return;
        setConfig((prev) => {
            if (isCore) {
                return {
                    ...prev,
                    [selectedId]: {
                        ...(prev[selectedId] || {}),
                        ...patch,
                    },
                };
            }
            return {
                ...prev,
                custom: {
                    ...(prev.custom || {}),
                    [selectedId]: {
                        ...(prev.custom?.[selectedId] || {}),
                        ...patch,
                    },
                },
            };
        });
    };

    const updateChildField = (patch) => {
        if (!selectedId || !isChildSelected) return;
        setConfig((prev) => {
            const container = prev.custom?.[selectedId];
            if (!container) return prev;
            return {
                ...prev,
                custom: {
                    ...prev.custom,
                    [selectedId]: {
                        ...container,
                        elements: (container.elements || []).map((el) =>
                            el.id === selectedElement.elementId ? { ...el, ...patch } : el
                        ),
                    },
                },
            };
        });
    };

    const updateStyleOrLayout = (group, prop, value) => {
        if (!selectedId || !targetSectionObj) return;

        if (isChildSelected && childObj) {
            updateChildField({
                [group]: {
                    ...(childObj[group] || {}),
                    [prop]: value,
                },
            });
            return;
        }

        if (isSubElement) {
            const mapKey = group === "styles" ? "elementStyles" : "elementLayouts";
            const currentMap = targetSectionObj[mapKey] || {};
            updateSectionField({
                [mapKey]: {
                    ...currentMap,
                    [subKey]: {
                        ...(currentMap[subKey] || {}),
                        [prop]: value,
                    },
                },
            });
            return;
        }

        updateSectionField({
            [group]: {
                ...(targetSectionObj[group] || {}),
                [prop]: value,
            },
        });
    };

    const resetStyles = () => {
        if (!selectedId || !targetSectionObj) return;
        if (isChildSelected && childObj) {
            updateChildField({ styles: {}, layout: {} });
            return;
        }
        if (isSubElement) {
            updateSectionField({
                elementStyles: {
                    ...(targetSectionObj.elementStyles || {}),
                    [subKey]: {},
                },
                elementLayouts: {
                    ...(targetSectionObj.elementLayouts || {}),
                    [subKey]: {},
                },
            });
            return;
        }
        updateSectionField({ styles: {}, layout: {} });
    };

    const activeStyles = isChildSelected
        ? childObj?.styles || {}
        : isSubElement
          ? targetSectionObj?.elementStyles?.[subKey] || {}
          : targetSectionObj?.styles || {};

    const activeLayout = isChildSelected
        ? childObj?.layout || {}
        : isSubElement
          ? targetSectionObj?.elementLayouts?.[subKey] || {}
          : targetSectionObj?.layout || {};

    const renderSubElementContent = () => {
        if (!targetSectionObj) return null;

        // ---- NAVBAR SPECIFIC ELEMENTS ----
        if (selectedId === "navbar") {
            if (subKey === "logo") {
                return (
                    <div className="space-y-4">
                        <ImagePreviewEditor
                            label="Logo Image"
                            value={coreObj.logoImg}
                            onChange={(val) => updateSectionField({ logoImg: val })}
                        />
                        <div>
                            <label className={labelClass}>Brand Logo Name</label>
                            <input
                                value={coreObj.logoName || ""}
                                onChange={(e) => updateSectionField({ logoName: e.target.value })}
                                className={inputClass}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className={labelClass}>Logo Size</label>
                                <select
                                    value={coreObj.logoSize || "md"}
                                    onChange={(e) => updateSectionField({ logoSize: e.target.value })}
                                    className={inputClass}
                                >
                                    <option value="sm">Small</option>
                                    <option value="md">Medium</option>
                                    <option value="lg">Large</option>
                                </select>
                            </div>
                            <div>
                                <label className={labelClass}>Logo Link</label>
                                <input
                                    value={coreObj.logoLink || "#top"}
                                    onChange={(e) => updateSectionField({ logoLink: e.target.value })}
                                    className={inputClass}
                                />
                            </div>
                        </div>
                    </div>
                );
            }

            if (subKey === "navLink") {
                const links = Array.isArray(coreObj.navLinks) ? coreObj.navLinks : [];
                const item = links[itemIndex] || { name: "", href: "#", badge: "" };
                const patchLink = (patch) => {
                    const next = [...links];
                    next[itemIndex] = { ...item, ...patch };
                    updateSectionField({ navLinks: next });
                };
                return (
                    <div className="space-y-3">
                        <div>
                            <label className={labelClass}>Link Label</label>
                            <input
                                value={item.name || ""}
                                onChange={(e) => patchLink({ name: e.target.value })}
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Destination URL</label>
                            <input
                                value={item.href || ""}
                                onChange={(e) => patchLink({ href: e.target.value })}
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Badge (optional)</label>
                            <input
                                value={item.badge || ""}
                                onChange={(e) => patchLink({ badge: e.target.value })}
                                placeholder="Hot, New..."
                                className={inputClass}
                            />
                        </div>
                    </div>
                );
            }

            if (subKey === "loginButton") {
                return (
                    <div className="space-y-3">
                        <label className="flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={coreObj.showLoginButton !== false}
                                onChange={(e) =>
                                    updateSectionField({ showLoginButton: e.target.checked })
                                }
                            />
                            Show Login Button
                        </label>
                        <div>
                            <label className={labelClass}>Button Text</label>
                            <input
                                value={coreObj.loginText || ""}
                                onChange={(e) => updateSectionField({ loginText: e.target.value })}
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Button Link</label>
                            <input
                                value={coreObj.loginLink || "#"}
                                onChange={(e) => updateSectionField({ loginLink: e.target.value })}
                                className={inputClass}
                            />
                        </div>
                    </div>
                );
            }

            if (subKey === "signUpButton") {
                return (
                    <div className="space-y-3">
                        <label className="flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={coreObj.showSignUpButton !== false}
                                onChange={(e) =>
                                    updateSectionField({ showSignUpButton: e.target.checked })
                                }
                            />
                            Show Sign Up Button
                        </label>
                        <div>
                            <label className={labelClass}>Button Text</label>
                            <input
                                value={coreObj.signUpText || ""}
                                onChange={(e) => updateSectionField({ signUpText: e.target.value })}
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Button Link</label>
                            <input
                                value={coreObj.signUpLink || "#"}
                                onChange={(e) => updateSectionField({ signUpLink: e.target.value })}
                                className={inputClass}
                            />
                        </div>
                    </div>
                );
            }

            if (subKey === "announcement") {
                return (
                    <div className="space-y-3">
                        <label className="flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={Boolean(coreObj.enableAnnouncement)}
                                onChange={(e) =>
                                    updateSectionField({ enableAnnouncement: e.target.checked })
                                }
                            />
                            Show Announcement Bar
                        </label>
                        <div>
                            <label className={labelClass}>Announcement Text</label>
                            <input
                                value={coreObj.announcementText || ""}
                                onChange={(e) =>
                                    updateSectionField({ announcementText: e.target.value })
                                }
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Link URL</label>
                            <input
                                value={coreObj.announcementLink || ""}
                                onChange={(e) =>
                                    updateSectionField({ announcementLink: e.target.value })
                                }
                                className={inputClass}
                            />
                        </div>
                    </div>
                );
            }
        }

        // ---- HERO SPECIFIC ELEMENTS ----
        if (selectedId === "hero") {
            if (subKey === "title" || subKey === "subtitle" || subKey === "eyebrow") {
                const labelMap = {
                    title: "Hero Headline",
                    subtitle: "Hero Subtitle",
                    eyebrow: "Eyebrow Label",
                };
                return (
                    <div>
                        <label className={labelClass}>{labelMap[subKey]}</label>
                        <textarea
                            rows={subKey === "subtitle" ? 4 : 3}
                            value={coreObj[subKey] || ""}
                            onChange={(e) => updateSectionField({ [subKey]: e.target.value })}
                            className={inputClass}
                        />
                    </div>
                );
            }

            if (subKey === "primaryButton") {
                return (
                    <div className="space-y-3">
                        <div>
                            <label className={labelClass}>Button Text</label>
                            <input
                                value={coreObj.buttonText || ""}
                                onChange={(e) => updateSectionField({ buttonText: e.target.value })}
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Button Link</label>
                            <input
                                value={coreObj.buttonLink || ""}
                                onChange={(e) => updateSectionField({ buttonLink: e.target.value })}
                                className={inputClass}
                            />
                        </div>
                    </div>
                );
            }

            if (subKey === "secondaryButton") {
                return (
                    <div className="space-y-3">
                        <div>
                            <label className={labelClass}>Secondary Button Text</label>
                            <input
                                value={coreObj.secondaryButtonText || ""}
                                onChange={(e) =>
                                    updateSectionField({ secondaryButtonText: e.target.value })
                                }
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Secondary Button Link</label>
                            <input
                                value={coreObj.secondaryButtonLink || ""}
                                onChange={(e) =>
                                    updateSectionField({ secondaryButtonLink: e.target.value })
                                }
                                className={inputClass}
                            />
                        </div>
                    </div>
                );
            }

            if (subKey === "tertiaryButton") {
                return (
                    <div className="space-y-3">
                        <div>
                            <label className={labelClass}>Tertiary Button Text</label>
                            <input
                                value={coreObj.tertiaryButtonText || ""}
                                onChange={(e) =>
                                    updateSectionField({ tertiaryButtonText: e.target.value })
                                }
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Tertiary Button Link</label>
                            <input
                                value={coreObj.tertiaryButtonLink || ""}
                                onChange={(e) =>
                                    updateSectionField({ tertiaryButtonLink: e.target.value })
                                }
                                className={inputClass}
                            />
                        </div>
                    </div>
                );
            }

            if (["bgImage", "productImg", "avatarSrc", "image"].includes(subKey)) {
                const labelMap = {
                    bgImage: "Hero Background Image",
                    productImg: "Hero Product Image",
                    avatarSrc: "Profile Avatar Image",
                    image: "Hero Feature Image",
                };
                return (
                    <ImagePreviewEditor
                        label={labelMap[subKey]}
                        value={coreObj[subKey]}
                        onChange={(val) => updateSectionField({ [subKey]: val })}
                    />
                );
            }

            if (subKey === "tileImage") {
                const tiles = Array.isArray(coreObj.tiles) ? coreObj.tiles : [];
                const tile = tiles[itemIndex] || {};
                const patchTile = (patch) => {
                    const next = [...tiles];
                    next[itemIndex] = { ...tile, ...patch };
                    updateSectionField({ tiles: next });
                };
                return (
                    <div className="space-y-3">
                        <ImagePreviewEditor
                            label="Tile Image"
                            value={tile.image}
                            onChange={(val) => patchTile({ image: val })}
                        />
                        <input
                            value={tile.name || ""}
                            onChange={(e) => patchTile({ name: e.target.value })}
                            placeholder="Tile name"
                            className={inputClass}
                        />
                        <input
                            value={tile.price || ""}
                            onChange={(e) => patchTile({ price: e.target.value })}
                            placeholder="Price"
                            className={inputClass}
                        />
                    </div>
                );
            }

            if (subKey === "placeImage") {
                const places = Array.isArray(coreObj.places) ? coreObj.places : [];
                const place = places[itemIndex] || {};
                const patchPlace = (patch) => {
                    const next = [...places];
                    next[itemIndex] = { ...place, ...patch };
                    updateSectionField({ places: next });
                };
                return (
                    <div className="space-y-3">
                        <ImagePreviewEditor
                            label="Slide Card Image"
                            value={place.image}
                            onChange={(val) => patchPlace({ image: val })}
                        />
                        <input
                            value={place.title || ""}
                            onChange={(e) => patchPlace({ title: e.target.value })}
                            placeholder="Card title"
                            className={inputClass}
                        />
                    </div>
                );
            }
        }

        // ---- PRODUCTS SPECIFIC ELEMENTS ----
        if (selectedId === "products") {
            if (subKey === "sectionTitle" || subKey === "subtitle") {
                return (
                    <div>
                        <label className={labelClass}>
                            {subKey === "sectionTitle" ? "Products Heading" : "Products Subtitle"}
                        </label>
                        <textarea
                            rows={subKey === "subtitle" ? 3 : 2}
                            value={coreObj[subKey] || ""}
                            onChange={(e) => updateSectionField({ [subKey]: e.target.value })}
                            className={inputClass}
                        />
                    </div>
                );
            }

            if (subKey === "productButton") {
                const items = Array.isArray(coreObj.items) ? coreObj.items : [];
                const prod = items[itemIndex] || {};
                const patchProd = (patch) => {
                    const next = [...items];
                    next[itemIndex] = { ...prod, ...patch };
                    updateSectionField({ items: next });
                };
                return (
                    <div className="space-y-3">
                        <label className="flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={coreObj.showButton !== false}
                                onChange={(e) =>
                                    updateSectionField({ showButton: e.target.checked })
                                }
                            />
                            Show Product Card Buttons
                        </label>
                        <div>
                            <label className={labelClass}>Button Label</label>
                            <input
                                value={coreObj.buttonText || ""}
                                onChange={(e) => updateSectionField({ buttonText: e.target.value })}
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>This Product Link</label>
                            <input
                                value={prod.link || "#"}
                                onChange={(e) => patchProd({ link: e.target.value })}
                                className={inputClass}
                            />
                        </div>
                    </div>
                );
            }

            if (subKey === "productImage" || subKey === "productItem") {
                const items = Array.isArray(coreObj.items) ? coreObj.items : [];
                const prod = items[itemIndex] || {};
                const patchProd = (patch) => {
                    const next = [...items];
                    next[itemIndex] = { ...prod, ...patch };
                    updateSectionField({ items: next });
                };
                return (
                    <div className="space-y-3">
                        <ImagePreviewEditor
                            label="Product Image"
                            value={prod.image}
                            onChange={(val) => patchProd({ image: val })}
                        />
                        <div>
                            <label className={labelClass}>Product Name</label>
                            <input
                                value={prod.name || ""}
                                onChange={(e) => patchProd({ name: e.target.value })}
                                className={inputClass}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className={labelClass}>Price</label>
                                <input
                                    value={prod.price || ""}
                                    onChange={(e) => patchProd({ price: e.target.value })}
                                    className={inputClass}
                                />
                            </div>
                            <div>
                                <label className={labelClass}>Category</label>
                                <input
                                    value={prod.category || ""}
                                    onChange={(e) => patchProd({ category: e.target.value })}
                                    className={inputClass}
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className={labelClass}>Badge</label>
                                <input
                                    value={prod.badge || ""}
                                    onChange={(e) => patchProd({ badge: e.target.value })}
                                    className={inputClass}
                                />
                            </div>
                            <div>
                                <label className={labelClass}>Link URL</label>
                                <input
                                    value={prod.link || ""}
                                    onChange={(e) => patchProd({ link: e.target.value })}
                                    className={inputClass}
                                />
                            </div>
                        </div>
                    </div>
                );
            }
        }

        // ---- ABOUT SPECIFIC ELEMENTS ----
        if (selectedId === "about") {
            if (subKey === "image") {
                return (
                    <div className="space-y-3">
                        <ImagePreviewEditor
                            label="About Section Image"
                            value={coreObj.image}
                            onChange={(val) => updateSectionField({ image: val })}
                        />
                        <div>
                            <label className={labelClass}>Image Position</label>
                            <select
                                value={coreObj.layout || "image-left"}
                                onChange={(e) => updateSectionField({ layout: e.target.value })}
                                className={inputClass}
                            >
                                <option value="image-left">Image Left</option>
                                <option value="image-right">Image Right</option>
                                <option value="centered">Centered Top</option>
                            </select>
                        </div>
                    </div>
                );
            }

            if (subKey === "button") {
                return (
                    <div className="space-y-3">
                        <div>
                            <label className={labelClass}>Button Text</label>
                            <input
                                value={coreObj.buttonText || ""}
                                onChange={(e) => updateSectionField({ buttonText: e.target.value })}
                                placeholder="Learn more"
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Button Link</label>
                            <input
                                value={coreObj.buttonLink || "#"}
                                onChange={(e) => updateSectionField({ buttonLink: e.target.value })}
                                className={inputClass}
                            />
                        </div>
                    </div>
                );
            }

            if (["heading", "description", "eyebrow"].includes(subKey)) {
                return (
                    <div>
                        <label className={labelClass}>
                            {subKey === "heading"
                                ? "About Heading"
                                : subKey === "eyebrow"
                                  ? "Eyebrow Label"
                                  : "Story Description"}
                        </label>
                        <textarea
                            rows={subKey === "description" ? 6 : 2}
                            value={coreObj[subKey] || ""}
                            onChange={(e) => updateSectionField({ [subKey]: e.target.value })}
                            className={inputClass}
                        />
                    </div>
                );
            }
        }

        // ---- TESTIMONIALS SPECIFIC ELEMENTS ----
        if (selectedId === "testimonials") {
            if (subKey === "heading" || subKey === "subtitle") {
                return (
                    <div>
                        <label className={labelClass}>
                            {subKey === "heading" ? "Reviews Heading" : "Reviews Subtitle"}
                        </label>
                        <textarea
                            rows={2}
                            value={coreObj[subKey] || ""}
                            onChange={(e) => updateSectionField({ [subKey]: e.target.value })}
                            className={inputClass}
                        />
                    </div>
                );
            }

            if (subKey === "reviewItem") {
                const items = Array.isArray(coreObj.items) ? coreObj.items : [];
                const rev = items[itemIndex] || {};
                const patchRev = (patch) => {
                    const next = [...items];
                    next[itemIndex] = { ...rev, ...patch };
                    updateSectionField({ items: next });
                };
                return (
                    <div className="space-y-3">
                        <ImagePreviewEditor
                            label="Reviewer Avatar"
                            value={rev.avatar}
                            onChange={(val) => patchRev({ avatar: val })}
                        />
                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className={labelClass}>Name</label>
                                <input
                                    value={rev.name || ""}
                                    onChange={(e) => patchRev({ name: e.target.value })}
                                    className={inputClass}
                                />
                            </div>
                            <div>
                                <label className={labelClass}>Role</label>
                                <input
                                    value={rev.role || ""}
                                    onChange={(e) => patchRev({ role: e.target.value })}
                                    className={inputClass}
                                />
                            </div>
                        </div>
                        <div>
                            <label className={labelClass}>Review Quote</label>
                            <textarea
                                rows={3}
                                value={rev.review || ""}
                                onChange={(e) => patchRev({ review: e.target.value })}
                                className={inputClass}
                            />
                        </div>
                    </div>
                );
            }
        }

        // ---- FOOTER SPECIFIC ELEMENTS ----
        if (selectedId === "footer") {
            if (subKey === "logo") {
                return (
                    <div className="space-y-3">
                        <label className="flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={coreObj.useNavbarLogo !== false}
                                onChange={(e) =>
                                    updateSectionField({ useNavbarLogo: e.target.checked })
                                }
                            />
                            Sync with Navbar Logo
                        </label>
                        {coreObj.useNavbarLogo === false && (
                            <>
                                <ImagePreviewEditor
                                    label="Footer Logo Image"
                                    value={coreObj.logoImg}
                                    onChange={(val) => updateSectionField({ logoImg: val })}
                                />
                                <div>
                                    <label className={labelClass}>Footer Logo Name</label>
                                    <input
                                        value={coreObj.logoName || ""}
                                        onChange={(e) =>
                                            updateSectionField({ logoName: e.target.value })
                                        }
                                        className={inputClass}
                                    />
                                </div>
                            </>
                        )}
                    </div>
                );
            }
            if (subKey === "description") {
                return (
                    <div>
                        <label className={labelClass}>Footer Description</label>
                        <textarea
                            rows={3}
                            value={coreObj.description || ""}
                            onChange={(e) => updateSectionField({ description: e.target.value })}
                            className={inputClass}
                        />
                    </div>
                );
            }
        }

        // ---- CUSTOM SECTIONS SPECIFIC ELEMENTS ----
        if (!isCore && customObj) {
            if (subKey === "bgImage" || subKey === "image") {
                return (
                    <ImagePreviewEditor
                        label="Section Image"
                        value={customObj[subKey]}
                        onChange={(val) => updateSectionField({ [subKey]: val })}
                    />
                );
            }
            if (subKey === "itemImage" && Array.isArray(customObj.items)) {
                const item = customObj.items[itemIndex] || {};
                const imgKey = "avatar" in item ? "avatar" : "image";
                const patchItem = (val) => {
                    const next = [...customObj.items];
                    next[itemIndex] = { ...item, [imgKey]: val };
                    updateSectionField({ items: next });
                };
                return (
                    <ImagePreviewEditor
                        label={`Item ${itemIndex + 1} Image`}
                        value={item[imgKey]}
                        onChange={patchItem}
                    />
                );
            }
            if (subKey === "button") {
                return (
                    <div className="space-y-3">
                        <div>
                            <label className={labelClass}>Button Text</label>
                            <input
                                value={customObj.buttonText || ""}
                                onChange={(e) => updateSectionField({ buttonText: e.target.value })}
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Button Link</label>
                            <input
                                value={customObj.buttonLink || "#"}
                                onChange={(e) => updateSectionField({ buttonLink: e.target.value })}
                                className={inputClass}
                            />
                        </div>
                    </div>
                );
            }
            if (subKey === "secondaryButton") {
                return (
                    <div className="space-y-3">
                        <div>
                            <label className={labelClass}>Secondary Button Text</label>
                            <input
                                value={customObj.secondaryButtonText || ""}
                                onChange={(e) =>
                                    updateSectionField({ secondaryButtonText: e.target.value })
                                }
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Secondary Button Link</label>
                            <input
                                value={customObj.secondaryButtonLink || "#"}
                                onChange={(e) =>
                                    updateSectionField({ secondaryButtonLink: e.target.value })
                                }
                                className={inputClass}
                            />
                        </div>
                    </div>
                );
            }
            if (subKey === "heading") {
                return (
                    <div>
                        <label className={labelClass}>Heading Text</label>
                        <input
                            value={customObj.heading || ""}
                            onChange={(e) => updateSectionField({ heading: e.target.value })}
                            className={inputClass}
                        />
                    </div>
                );
            }
            if (subKey === "subtitle") {
                const textKey = "body" in customObj ? "body" : "subtitle";
                return (
                    <div>
                        <label className={labelClass}>Text Content</label>
                        <textarea
                            rows={4}
                            value={customObj[textKey] || ""}
                            onChange={(e) => updateSectionField({ [textKey]: e.target.value })}
                            className={inputClass}
                        />
                    </div>
                );
            }
        }

        return null;
    };

    const renderSectionContent = () => {
        if (!targetSectionObj) return null;

        if (isChildSelected && childObj) {
            const data = childObj.data || {};
            const setData = (nextData) => updateChildField({ data: nextData });

            return (
                <div className="space-y-4">
                    <div>
                        <label className={labelClass}>Element Type</label>
                        <select
                            value={childObj.kind || "heading"}
                            onChange={(e) => {
                                const nextKind = e.target.value;
                                updateChildField({
                                    kind: nextKind,
                                    label: ELEMENT_LABELS[nextKind] || childObj.label,
                                    data: makeElementData(nextKind, data),
                                });
                            }}
                            className={inputClass}
                        >
                            {ELEMENT_KIND_OPTIONS.map((o) => (
                                <option key={o.value} value={o.value}>
                                    {o.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    {renderElementDataFields({
                        kind: childObj.kind,
                        data,
                        setData,
                    })}
                </div>
            );
        }

        if (isSubElement) {
            const subEditor = renderSubElementContent();
            if (subEditor) return subEditor;
        }

        if (selectedId === "navbar") {
            return (
                <div className="space-y-3">
                    <ImagePreviewEditor
                        label="Navbar Logo Image"
                        value={coreObj.logoImg}
                        onChange={(val) => updateSectionField({ logoImg: val })}
                    />
                    <div>
                        <label className={labelClass}>Logo Text</label>
                        <input
                            value={coreObj.logoName || ""}
                            onChange={(e) => updateSectionField({ logoName: e.target.value })}
                            className={inputClass}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className={labelClass}>Login Text</label>
                            <input
                                value={coreObj.loginText || ""}
                                onChange={(e) => updateSectionField({ loginText: e.target.value })}
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Sign Up Text</label>
                            <input
                                value={coreObj.signUpText || ""}
                                onChange={(e) => updateSectionField({ signUpText: e.target.value })}
                                className={inputClass}
                            />
                        </div>
                    </div>
                </div>
            );
        }

        if (selectedId === "hero") {
            return (
                <div className="space-y-3">
                    <div>
                        <label className={labelClass}>Headline</label>
                        <textarea
                            rows={2}
                            value={coreObj.title || ""}
                            onChange={(e) => updateSectionField({ title: e.target.value })}
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label className={labelClass}>Subtitle</label>
                        <textarea
                            rows={3}
                            value={coreObj.subtitle || ""}
                            onChange={(e) => updateSectionField({ subtitle: e.target.value })}
                            className={inputClass}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className={labelClass}>Primary Button</label>
                            <input
                                value={coreObj.buttonText || ""}
                                onChange={(e) => updateSectionField({ buttonText: e.target.value })}
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Button Link</label>
                            <input
                                value={coreObj.buttonLink || ""}
                                onChange={(e) => updateSectionField({ buttonLink: e.target.value })}
                                className={inputClass}
                            />
                        </div>
                    </div>
                    <ImagePreviewEditor
                        label="Background Image"
                        value={coreObj.bgImage}
                        onChange={(val) => updateSectionField({ bgImage: val })}
                    />
                </div>
            );
        }

        if (selectedId === "products") {
            return (
                <SchemaForm
                    fields={[
                        { key: "sectionTitle", label: "Heading", type: "text" },
                        { key: "subtitle", label: "Subtitle", type: "textarea", rows: 2 },
                        { key: "buttonText", label: "Card Button Text", type: "text" },
                        { key: "background", label: "Background", type: "select", options: BACKGROUND_OPTIONS },
                        { key: "spacing", label: "Spacing", type: "select", options: SPACING_OPTIONS },
                    ]}
                    values={coreObj}
                    onChange={(k, v) => updateSectionField({ [k]: v })}
                />
            );
        }

        if (selectedId === "about") {
            return (
                <div className="space-y-3">
                    <div>
                        <label className={labelClass}>Heading</label>
                        <input
                            value={coreObj.heading || ""}
                            onChange={(e) => updateSectionField({ heading: e.target.value })}
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label className={labelClass}>Description</label>
                        <textarea
                            rows={4}
                            value={coreObj.description || ""}
                            onChange={(e) => updateSectionField({ description: e.target.value })}
                            className={inputClass}
                        />
                    </div>
                    <ImagePreviewEditor
                        label="About Image"
                        value={coreObj.image}
                        onChange={(val) => updateSectionField({ image: val })}
                    />
                </div>
            );
        }

        if (selectedId === "testimonials") {
            return (
                <div className="space-y-3">
                    <div>
                        <label className={labelClass}>Heading</label>
                        <input
                            value={coreObj.heading || ""}
                            onChange={(e) => updateSectionField({ heading: e.target.value })}
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label className={labelClass}>Subtitle</label>
                        <textarea
                            rows={2}
                            value={coreObj.subtitle || ""}
                            onChange={(e) => updateSectionField({ subtitle: e.target.value })}
                            className={inputClass}
                        />
                    </div>
                </div>
            );
        }

        if (selectedId === "footer") {
            return (
                <div className="space-y-3">
                    <div>
                        <label className={labelClass}>Brand Description</label>
                        <textarea
                            rows={3}
                            value={coreObj.description || ""}
                            onChange={(e) => updateSectionField({ description: e.target.value })}
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label className={labelClass}>Copyright</label>
                        <input
                            value={coreObj.copyright || ""}
                            onChange={(e) => updateSectionField({ copyright: e.target.value })}
                            className={inputClass}
                        />
                    </div>
                </div>
            );
        }

        // Container section
        if (customObj?.type === "container") {
            const elements = Array.isArray(customObj.elements) ? customObj.elements : [];
            return (
                <div className="space-y-3">
                    <div className="space-y-1.5">
                        {elements.map((child) => (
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
                                    className="flex flex-1 items-center justify-between text-left text-[11px] font-semibold text-gray-800 hover:text-orange-600 cursor-pointer"
                                >
                                    <span className="truncate">{child.label || child.kind}</span>
                                    <ChevronRight size={13} className="text-gray-400" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        onMutateContainerChild?.(selectedId, child.id, "delete")
                                    }
                                    className="rounded p-1 text-red-500 hover:bg-red-50 cursor-pointer"
                                >
                                    <Trash2 size={12} />
                                </button>
                            </div>
                        ))}
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            const child = makeContainerChild("button");
                            updateSectionField({ elements: [...elements, child] });
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-1.5 text-[11px] font-semibold text-orange-700 hover:bg-orange-100 cursor-pointer"
                    >
                        <Plus size={12} /> Add Button
                    </button>
                </div>
            );
        }

        if (customObj?.type === "element") {
            const elemKind = customObj.kind || "heading";
            const elemData = customObj.data || {};
            return (
                <div className="space-y-4">
                    <div>
                        <label className={labelClass}>Element Type</label>
                        <select
                            value={elemKind}
                            onChange={(e) => {
                                const nextKind = e.target.value;
                                updateSectionField({
                                    kind: nextKind,
                                    data: makeElementData(nextKind, elemData),
                                });
                            }}
                            className={inputClass}
                        >
                            {ELEMENT_KIND_OPTIONS.map((o) => (
                                <option key={o.value} value={o.value}>
                                    {o.label}
                                </option>
                            ))}
                        </select>
                    </div>
                    {renderElementDataFields({
                        kind: elemKind,
                        data: elemData,
                        setData: (nextData) => updateSectionField({ data: nextData }),
                    })}
                </div>
            );
        }

        if (customObj?.type) {
            const spec = CUSTOM_TYPES[customObj.type] || CUSTOM_TYPES.text;
            return (
                <SchemaForm
                    fields={spec.fields}
                    values={customObj}
                    onChange={(k, v) => updateSectionField({ [k]: v })}
                />
            );
        }

        return null;
    };

    const title = isChildSelected
        ? childObj?.label || ELEMENT_LABELS[childObj?.kind] || "Element"
        : isSubElement
          ? selectedElement?.elementLabel || subKey
          : sectionMeta?.label || selectedId || "Element";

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
                        <h3 className="text-sm font-bold text-gray-900">Properties</h3>
                        <p className="truncate text-[11px] text-gray-400">
                            {targetSectionObj ? `Editing ${title}` : "Select any element"}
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

            {!targetSectionObj ? (
                <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
                        <Layers size={25} />
                    </div>

                    <h3 className="text-sm font-semibold text-gray-800">
                        Click an element
                    </h3>

                    <p className="mt-2 max-w-[220px] text-xs leading-5 text-gray-400">
                        Click any heading, button, image, card, or section on the storefront to modify its properties.
                    </p>
                </div>
            ) : (
                <>
                    {/* SELECTED ELEMENT SUMMARY */}
                    <div className="shrink-0 border-b border-gray-100 px-4 py-3">
                        {(isSubElement || isChildSelected) && (
                            <button
                                type="button"
                                onClick={() =>
                                    onSelectElement?.({
                                        type: "section",
                                        id: selectedId,
                                        label: sectionMeta?.label || selectedId,
                                        subKey: "section",
                                        elementKind: "section",
                                        elementLabel: sectionMeta?.label || selectedId,
                                    })
                                }
                                className="mb-2 inline-flex items-center gap-1 text-[10px] font-semibold text-orange-600 hover:underline cursor-pointer"
                            >
                                <ArrowLeft size={11} />
                                Back to {sectionMeta?.label || selectedId} section
                            </button>
                        )}

                        <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-600">
                                {selectedElement?.elementKind === "image" ? (
                                    <ImageIcon size={16} />
                                ) : (
                                    <Type size={16} />
                                )}
                            </div>

                            <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-semibold text-gray-900">
                                    {title}
                                </p>
                                <p className="mt-0.5 truncate text-[10px] capitalize text-gray-400">
                                    {selectedElement?.elementKind || "Section"} · {sectionMeta?.label || selectedId}
                                </p>
                            </div>

                            {selectedId !== "navbar" && !isSubElement && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        updateSectionField({
                                            visible: targetSectionObj.visible === false,
                                        })
                                    }
                                    title={
                                        targetSectionObj.visible === false
                                            ? "Show section"
                                            : "Hide section"
                                    }
                                    className={`flex h-7 w-7 items-center justify-center rounded-md border text-xs transition cursor-pointer ${
                                        targetSectionObj.visible === false
                                            ? "border-amber-200 bg-amber-50 text-amber-600"
                                            : "border-emerald-200 bg-emerald-50 text-emerald-700"
                                    }`}
                                >
                                    {targetSectionObj.visible === false ? (
                                        <EyeOff size={13} />
                                    ) : (
                                        <Eye size={13} />
                                    )}
                                </button>
                            )}
                        </div>
                    </div>

                    {/* TABS: Content / Style / Layout (Advanced removed) */}
                    <div className="grid shrink-0 grid-cols-3 gap-1 border-b border-gray-200 px-2 pt-2">
                        {TABS.map((tab) => {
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

                    {/* TAB BODY */}
                    <div className="flex-1 space-y-5 overflow-y-auto p-4 text-xs [scrollbar-width:thin]">
                        {activeTab === "content" && renderSectionContent()}

                        {activeTab === "style" && (
                            <>
                                <div className="space-y-3">
                                    <h4 className="text-xs font-bold text-gray-900">
                                        Typography
                                    </h4>
                                    <div>
                                        <label className={labelClass}>Font Family</label>
                                        <select
                                            value={activeStyles.fontFamily || ""}
                                            onChange={(e) =>
                                                updateStyleOrLayout(
                                                    "styles",
                                                    "fontFamily",
                                                    e.target.value
                                                )
                                            }
                                            className={inputClass}
                                        >
                                            <option value="">Theme Default</option>
                                            <option value="Inter">Inter</option>
                                            <option value="Roboto">Roboto</option>
                                            <option value="Poppins">Poppins</option>
                                            <option value="Georgia">Georgia</option>
                                            <option value="Playfair Display">Playfair Display</option>
                                        </select>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                        <div>
                                            <label className={labelClass}>Font Size</label>
                                            <input
                                                value={activeStyles.fontSize || ""}
                                                onChange={(e) =>
                                                    updateStyleOrLayout(
                                                        "styles",
                                                        "fontSize",
                                                        e.target.value
                                                    )
                                                }
                                                placeholder="16px"
                                                className={inputClass}
                                            />
                                        </div>
                                        <div>
                                            <label className={labelClass}>Font Weight</label>
                                            <select
                                                value={activeStyles.fontWeight || ""}
                                                onChange={(e) =>
                                                    updateStyleOrLayout(
                                                        "styles",
                                                        "fontWeight",
                                                        e.target.value
                                                    )
                                                }
                                                className={inputClass}
                                            >
                                                <option value="">Default</option>
                                                <option value="400">Regular</option>
                                                <option value="500">Medium</option>
                                                <option value="600">Semibold</option>
                                                <option value="700">Bold</option>
                                                <option value="800">Extra Bold</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-3 border-t border-gray-100 pt-4">
                                    <h4 className="text-xs font-bold text-gray-900">Colors</h4>
                                    <div>
                                        <label className={labelClass}>Text Color</label>
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="color"
                                                value={activeStyles.color || "#1f2937"}
                                                onChange={(e) =>
                                                    updateStyleOrLayout(
                                                        "styles",
                                                        "color",
                                                        e.target.value
                                                    )
                                                }
                                                className="h-9 w-10 cursor-pointer rounded-lg border border-gray-200 bg-white p-1"
                                            />
                                            <input
                                                value={activeStyles.color || ""}
                                                onChange={(e) =>
                                                    updateStyleOrLayout(
                                                        "styles",
                                                        "color",
                                                        e.target.value
                                                    )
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
                                                value={activeStyles.backgroundColor || "#ffffff"}
                                                onChange={(e) =>
                                                    updateStyleOrLayout(
                                                        "styles",
                                                        "backgroundColor",
                                                        e.target.value
                                                    )
                                                }
                                                className="h-9 w-10 cursor-pointer rounded-lg border border-gray-200 bg-white p-1"
                                            />
                                            <input
                                                value={activeStyles.backgroundColor || ""}
                                                onChange={(e) =>
                                                    updateStyleOrLayout(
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
                                    <h4 className="text-xs font-bold text-gray-900">Borders</h4>
                                    <div className="grid grid-cols-2 gap-2">
                                        <div>
                                            <label className={labelClass}>Border Radius</label>
                                            <input
                                                value={activeStyles.borderRadius || ""}
                                                onChange={(e) =>
                                                    updateStyleOrLayout(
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
                                            <label className={labelClass}>Border</label>
                                            <input
                                                value={activeStyles.border || ""}
                                                onChange={(e) =>
                                                    updateStyleOrLayout(
                                                        "styles",
                                                        "border",
                                                        e.target.value
                                                    )
                                                }
                                                placeholder="1px solid #e5e7eb"
                                                className={inputClass}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}

                        {activeTab === "layout" && (
                            <>
                                <DirectionalBoxControl
                                    layout={activeLayout}
                                    onChangeKey={(key, val) =>
                                        updateStyleOrLayout("layout", key, val)
                                    }
                                />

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
                                                    updateStyleOrLayout(
                                                        "layout",
                                                        "textAlign",
                                                        value
                                                    )
                                                }
                                                className={`flex flex-1 items-center justify-center rounded-md py-2 transition cursor-pointer ${
                                                    (activeLayout.textAlign || "") === value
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
                    </div>

                    {/* FOOTER */}
                    <div className="flex shrink-0 items-center justify-between border-t border-gray-200 bg-white px-4 py-3">
                        <button
                            type="button"
                            onClick={resetStyles}
                            className="flex items-center gap-1.5 rounded-lg px-2 py-2 text-[11px] font-medium text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 cursor-pointer"
                        >
                            <RotateCcw size={13} />
                            Reset styles
                        </button>

                        <span className="text-[10px] text-gray-400">Auto-save enabled</span>
                    </div>
                </>
            )}
        </aside>
    );
}
