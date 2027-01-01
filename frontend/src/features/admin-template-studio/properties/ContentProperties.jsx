// src/features/admin-template-studio/properties/ContentProperties.jsx

import { HERO_VARIANT_OPTIONS, LAYOUT_MODE_OPTIONS } from "../registry/propertyRegistry";

const inputCls =
    "w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-[#EA580C]";
const labelCls = "mb-1 block text-[11px] font-semibold text-slate-600";

export default function ContentProperties({
    nodeInfo,
    nodeData,
    onUpdate,
}) {
    if (!nodeInfo) return null;

    if (nodeInfo.nodeType === "page") {
        return (
            <div className="space-y-3">
                <div>
                    <label className={labelCls}>Page Name</label>
                    <input
                        type="text"
                        value={nodeData?.name || ""}
                        onChange={(e) => onUpdate((d) => { d.name = e.target.value; })}
                        className={inputCls}
                    />
                </div>
                <div>
                    <label className={labelCls}>Page URL Slug</label>
                    <input
                        type="text"
                        disabled={Boolean(nodeData?.isHomePage)}
                        value={nodeData?.slug || "/"}
                        onChange={(e) => onUpdate((d) => { d.slug = e.target.value; })}
                        className={`${inputCls} disabled:bg-slate-100 disabled:text-slate-400`}
                    />
                </div>
                <div>
                    <label className={labelCls}>SEO Meta Title</label>
                    <input
                        type="text"
                        value={nodeData?.seo?.title || ""}
                        onChange={(e) =>
                            onUpdate((d) => {
                                d.seo = d.seo || {};
                                d.seo.title = e.target.value;
                            })
                        }
                        className={inputCls}
                    />
                </div>
                <div>
                    <label className={labelCls}>SEO Description</label>
                    <textarea
                        rows={3}
                        value={nodeData?.seo?.description || ""}
                        onChange={(e) =>
                            onUpdate((d) => {
                                d.seo = d.seo || {};
                                d.seo.description = e.target.value;
                            })
                        }
                        className={inputCls}
                    />
                </div>
            </div>
        );
    }

    if (nodeInfo.nodeType === "container") {
        return (
            <div className="space-y-3">
                <div>
                    <label className={labelCls}>Container Heading</label>
                    <input
                        type="text"
                        value={nodeData?.heading || ""}
                        onChange={(e) => onUpdate((d) => { d.heading = e.target.value; })}
                        placeholder="Optional section title"
                        className={inputCls}
                    />
                </div>
                <div>
                    <label className={labelCls}>Container Subtitle</label>
                    <textarea
                        rows={2}
                        value={nodeData?.subtitle || ""}
                        onChange={(e) => onUpdate((d) => { d.subtitle = e.target.value; })}
                        className={inputCls}
                    />
                </div>
                <div>
                    <label className={labelCls}>Layout Mode</label>
                    <select
                        value={nodeData?.layoutMode || "stack"}
                        onChange={(e) => onUpdate((d) => { d.layoutMode = e.target.value; })}
                        className={inputCls}
                    >
                        {LAYOUT_MODE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </div>
            </div>
        );
    }

    if (nodeInfo.nodeType === "element") {
        const data = nodeData?.data || {};
        const kind = nodeData?.kind || "heading";
        const updateData = (key, val) =>
            onUpdate((d) => {
                d.data = d.data || {};
                d.data[key] = val;
            });

        return (
            <div className="space-y-3">
                <div>
                    <label className={labelCls}>Element Label</label>
                    <input
                        type="text"
                        value={nodeData?.label || ""}
                        onChange={(e) => onUpdate((d) => { d.label = e.target.value; })}
                        className={inputCls}
                    />
                </div>

                {(kind === "heading" || kind === "button" || kind === "badge" || kind === "paragraph" || kind === "text_link") && (
                    <div>
                        <label className={labelCls}>Text Content</label>
                        <textarea
                            rows={kind === "paragraph" ? 4 : 2}
                            value={data.text || ""}
                            onChange={(e) => updateData("text", e.target.value)}
                            className={inputCls}
                        />
                    </div>
                )}

                {kind === "heading" && (
                    <div>
                        <label className={labelCls}>Heading Tag</label>
                        <select
                            value={data.tag || "h2"}
                            onChange={(e) => updateData("tag", e.target.value)}
                            className={inputCls}
                        >
                            <option value="h1">H1 (Display)</option>
                            <option value="h2">H2 (Section)</option>
                            <option value="h3">H3 (Subsection)</option>
                        </select>
                    </div>
                )}

                {(kind === "image" || kind === "video") && (
                    <>
                        <div>
                            <label className={labelCls}>
                                {kind === "video" ? "Video URL (YouTube/MP4)" : "Image URL"}
                            </label>
                            <input
                                type="url"
                                value={kind === "video" ? data.url || "" : data.src || ""}
                                onChange={(e) =>
                                    updateData(kind === "video" ? "url" : "src", e.target.value)
                                }
                                placeholder="https://..."
                                className={inputCls}
                            />
                        </div>
                        {kind === "image" && data.src && (
                            <img
                                src={data.src}
                                alt={data.alt || "Preview"}
                                className="h-28 w-full rounded-lg border border-slate-200 object-cover"
                            />
                        )}
                    </>
                )}

                {kind === "interactive_widget" && (
                    <>
                        <div>
                            <label className={labelCls}>Form Title</label>
                            <input
                                type="text"
                                value={data.title || ""}
                                onChange={(e) => updateData("title", e.target.value)}
                                className={inputCls}
                            />
                        </div>
                        <div>
                            <label className={labelCls}>Submit Button Text</label>
                            <input
                                type="text"
                                value={data.buttonText || ""}
                                onChange={(e) => updateData("buttonText", e.target.value)}
                                className={inputCls}
                            />
                        </div>
                    </>
                )}
            </div>
        );
    }

    // Section content fields (Navbar / Hero / Products / Footer / Custom)
    const secId = nodeInfo.sectionId;
    if (secId === "navbar") {
        return (
            <div className="space-y-3">
                <div>
                    <label className={labelCls}>Brand / Logo Name</label>
                    <input
                        type="text"
                        value={nodeData?.logoName || ""}
                        onChange={(e) => onUpdate((d) => { d.logoName = e.target.value; })}
                        className={inputCls}
                    />
                </div>
                <div>
                    <label className={labelCls}>Primary CTA Text</label>
                    <input
                        type="text"
                        value={nodeData?.signUpText || ""}
                        onChange={(e) => onUpdate((d) => { d.signUpText = e.target.value; })}
                        className={inputCls}
                    />
                </div>
            </div>
        );
    }

    if (secId === "hero") {
        return (
            <div className="space-y-3">
                <div>
                    <label className={labelCls}>Hero Layout Variant</label>
                    <select
                        value={nodeData?.variant || "split"}
                        onChange={(e) => onUpdate((d) => { d.variant = e.target.value; })}
                        className={inputCls}
                    >
                        {HERO_VARIANT_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className={labelCls}>Eyebrow</label>
                    <input
                        type="text"
                        value={nodeData?.eyebrow || ""}
                        onChange={(e) => onUpdate((d) => { d.eyebrow = e.target.value; })}
                        className={inputCls}
                    />
                </div>
                <div>
                    <label className={labelCls}>Headline</label>
                    <textarea
                        rows={2}
                        value={nodeData?.title || ""}
                        onChange={(e) => onUpdate((d) => { d.title = e.target.value; })}
                        className={inputCls}
                    />
                </div>
                <div>
                    <label className={labelCls}>Description</label>
                    <textarea
                        rows={3}
                        value={nodeData?.subtitle || ""}
                        onChange={(e) => onUpdate((d) => { d.subtitle = e.target.value; })}
                        className={inputCls}
                    />
                </div>
                <div>
                    <label className={labelCls}>Primary Button Text</label>
                    <input
                        type="text"
                        value={nodeData?.buttonText || ""}
                        onChange={(e) => onUpdate((d) => { d.buttonText = e.target.value; })}
                        className={inputCls}
                    />
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            <div>
                <label className={labelCls}>Heading</label>
                <input
                    type="text"
                    value={nodeData?.heading ?? nodeData?.sectionTitle ?? ""}
                    onChange={(e) =>
                        onUpdate((d) => {
                            if ("sectionTitle" in d && !("heading" in d)) {
                                d.sectionTitle = e.target.value;
                            } else {
                                d.heading = e.target.value;
                            }
                        })
                    }
                    className={inputCls}
                />
            </div>
            <div>
                <label className={labelCls}>Subtitle / Description</label>
                <textarea
                    rows={3}
                    value={nodeData?.subtitle ?? nodeData?.description ?? ""}
                    onChange={(e) =>
                        onUpdate((d) => {
                            if ("description" in d && !("subtitle" in d)) {
                                d.description = e.target.value;
                            } else {
                                d.subtitle = e.target.value;
                            }
                        })
                    }
                    className={inputCls}
                />
            </div>
        </div>
    );
}
