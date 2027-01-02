// src/Templates/Common_Templates/Custom/ElementRenderer.jsx
import { useEffect, useMemo, useState } from "react";
import { HiCheckCircle, HiPlay, HiPhotograph } from "react-icons/hi";
import SmartLink from "../../components/SmartLink";
import { Icon } from "../../utils/icons";
import { SocialIcon } from "../../utils/socialIcons";
import { buildInlineStyle, ITEMS_ALIGN, JUSTIFY_ALIGN, TEXT_ALIGN } from "../../utils/sectionStyles";
import { getApiSourceById } from "../../../../admin-template-studio/api-library/apiRegistryService";
import {
    mapResponseToBindings,
    resolveBindingTemplate,
} from "../../../../admin-template-studio/api-library/responseMapper";
import {
    executeApiSource,
    executeStudioAction,
} from "../../../runtime/services/storefrontRuntimeService";
import {
    DynamicCommerceWidget,
    DynamicInteractiveWidget,
    DynamicStateView,
} from "./DynamicWidgets";

const HEADING_SIZE = {
    h1: "text-3xl @xl:text-5xl font-extrabold tracking-tight",
    h2: "text-2xl @xl:text-4xl font-extrabold tracking-tight",
    h3: "text-xl @xl:text-2xl font-bold tracking-tight",
};

const BUTTON_SIZE = {
    sm: "px-4 py-2 text-xs",
    md: "px-6 py-2.5 text-sm",
    lg: "px-8 py-3.5 text-base",
};

const BUTTON_VARIANT = {
    solid: "bg-brand-600 text-white shadow-sm hover:bg-brand-700",
    outline: "border border-gray-300 bg-white text-gray-800 hover:border-brand-500 hover:text-brand-600",
    ghost: "bg-brand-50 text-brand-700 hover:bg-brand-100",
    dark: "bg-gray-900 text-white shadow-sm hover:bg-black",
};

const BADGE_TONES = {
    brand: {
        soft: "bg-brand-50 text-brand-700 border border-brand-200",
        solid: "bg-brand-600 text-white",
        outline: "border border-brand-500 text-brand-600 bg-transparent",
    },
    dark: {
        soft: "bg-gray-100 text-gray-800 border border-gray-200",
        solid: "bg-gray-900 text-white",
        outline: "border border-gray-800 text-gray-800 bg-transparent",
    },
    emerald: {
        soft: "bg-emerald-50 text-emerald-700 border border-emerald-200",
        solid: "bg-emerald-600 text-white",
        outline: "border border-emerald-500 text-emerald-700 bg-transparent",
    },
    amber: {
        soft: "bg-amber-50 text-amber-800 border border-amber-200",
        solid: "bg-amber-500 text-white",
        outline: "border border-amber-500 text-amber-700 bg-transparent",
    },
    rose: {
        soft: "bg-rose-50 text-rose-700 border border-rose-200",
        solid: "bg-rose-600 text-white",
        outline: "border border-rose-500 text-rose-600 bg-transparent",
    },
};

const IMAGE_RATIO = {
    auto: "",
    square: "aspect-square",
    portrait: "aspect-[3/4]",
    landscape: "aspect-[16/10]",
    wide: "aspect-[21/9]",
};

const ALERT_TONES = {
    info: "border-sky-200 bg-sky-50 text-sky-900",
    success: "border-emerald-200 bg-emerald-50 text-emerald-900",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
    brand: "border-brand-200 bg-brand-50 text-gray-900",
};

function getVideoEmbedUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== "string") return null;
    const trimmed = rawUrl.trim();
    const ytMatch = trimmed.match(
        /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,})/
    );
    if (ytMatch?.[1]) {
        return `https://www.youtube.com/embed/${ytMatch[1]}`;
    }
    const vimeoMatch = trimmed.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (vimeoMatch?.[1]) {
        return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
    }
    return null;
}

const BINDABLE_DATA_KEYS = [
    "text",
    "eyebrow",
    "subtitle",
    "description",
    "title",
    "price",
    "badge",
    "src",
    "image",
    "alt",
    "link",
    "buttonText",
    "buttonLink",
    "secondaryText",
    "productId",
];

function resolveInitialBoundPayload(dataSource, storeConfig) {
    if (!dataSource?.sourceId) return null;
    if (dataSource.sourceId === "store-config" && storeConfig) return storeConfig;
    if (
        (dataSource.sourceId === "store-products" || dataSource.sourceId === "products.list") &&
        Array.isArray(storeConfig?.products?.items)
    ) {
        return { ...storeConfig, items: storeConfig.products.items };
    }
    return getApiSourceById(dataSource.sourceId)?.samplePayload || null;
}

export default function ElementRenderer({
    kind = "heading",
    data: rawData = {},
    dataSource = null,
    action = null,
    recordContext = null,
    storeConfig = null,
    storeSlug = "",
    storeId = "",
    isLoggedIn = false,
    user = null,
    onOpenAuth = null,
    onLogout = null,
    onNavigate = null,
    styles = {},
    layout = {},
    customCss = "",
    theme,
    editor = false,
    styleNodeKey = null,
}) {
    const [remotePayload, setRemotePayload] = useState(null);
    const [actionNotice, setActionNotice] = useState("");

    const isWidget = kind === "commerce_widget" || kind === "interactive_widget";

    useEffect(() => {
        if (editor || isWidget || recordContext || !dataSource?.sourceId) {
            return undefined;
        }
        let cancelled = false;
        executeApiSource(dataSource.sourceId, {
            slug: storeSlug,
            storeId,
            params: dataSource.params || {},
            mode: storeSlug ? "live" : "mock",
            fallbackStore: storeConfig,
        })
            .then((payload) => {
                if (!cancelled) setRemotePayload(payload);
            })
            .catch(() => {
                // Keep synchronous fallback data cleanly
            });
        return () => {
            cancelled = true;
        };
    }, [editor, isWidget, recordContext, dataSource?.sourceId, dataSource?.params, storeSlug, storeId, storeConfig]);

    const data = useMemo(() => {
        const next = { ...(rawData || {}) };
        if (!isWidget && dataSource?.bindings) {
            const payload =
                recordContext ||
                remotePayload ||
                resolveInitialBoundPayload(dataSource, storeConfig);
            if (payload) {
                const mapped = mapResponseToBindings(
                    recordContext ? { item: recordContext, ...recordContext } : payload,
                    dataSource.bindings
                );
                Object.assign(next, mapped);
            }
        }
        if (recordContext && typeof recordContext === "object") {
            const ctx = { item: recordContext, ...recordContext };
            for (const key of BINDABLE_DATA_KEYS) {
                if (typeof next[key] === "string" && next[key].includes("{{")) {
                    next[key] = resolveBindingTemplate(next[key], ctx);
                }
            }
        }
        return next;
    }, [rawData, isWidget, dataSource, recordContext, remotePayload, storeConfig]);

    const inlineStyle = buildInlineStyle({ styles, layout, customCss });
    const textHeading = theme?.heading || "text-gray-900";
    const textBody = theme?.text || "text-gray-600";
    const textMuted = theme?.muted || "text-gray-500";
    const cardCls = theme?.card || "bg-white border-gray-200";
    const isDarkTheme = Boolean(theme?.dark);

    const align = data?.align || layout?.textAlign || "left";
    const textAlignCls = TEXT_ALIGN[align] || TEXT_ALIGN.left;
    const justifyCls = JUSTIFY_ALIGN[align] || JUSTIFY_ALIGN.left;
    const itemsAlignCls = ITEMS_ALIGN[align] || ITEMS_ALIGN.left;

    const handleActionClick = async (e) => {
        if (editor || !action || !action.type || action.type === "none") return;
        e.preventDefault();
        const res = await executeStudioAction(action, {
            item: recordContext,
            storeSlug,
            onNavigate,
            onOpenAuth,
            onLogout,
        });
        if (res?.message) {
            setActionNotice(res.message);
            setTimeout(() => setActionNotice(""), 1600);
        }
    };

    if (
        editor &&
        !isWidget &&
        dataSource?.previewState &&
        dataSource.previewState !== "auto"
    ) {
        return (
            <DynamicStateView
                status={dataSource.previewState}
                states={dataSource.states}
                title={data.title || data.text}
                cardCls={cardCls}
                textHeading={textHeading}
                textBody={textBody}
            />
        );
    }

    switch (kind) {
        case "heading": {
            const Tag = ["h1", "h2", "h3"].includes(data.tag) ? data.tag : "h2";
            const typoInline = {
                color: inlineStyle.color || undefined,
                fontSize: inlineStyle.fontSize || undefined,
                fontWeight: inlineStyle.fontWeight || undefined,
                fontFamily: inlineStyle.fontFamily || undefined,
                fontStyle: inlineStyle.fontStyle || undefined,
                lineHeight: inlineStyle.lineHeight || undefined,
                letterSpacing: inlineStyle.letterSpacing || undefined,
                wordSpacing: inlineStyle.wordSpacing || undefined,
                textAlign: inlineStyle.textAlign || undefined,
                textDecoration: inlineStyle.textDecoration || undefined,
                textTransform: inlineStyle.textTransform || undefined,
                whiteSpace: inlineStyle.whiteSpace || undefined,
                textOverflow: inlineStyle.textOverflow || undefined,
                overflowWrap: inlineStyle.overflowWrap || undefined,
                textShadow: inlineStyle.textShadow || undefined,
            };
            return (
                <div data-style-node={styleNodeKey || undefined} style={inlineStyle} className={`${textAlignCls}`}>
                    {data.eyebrow && (
                        <p data-el="eyebrow" className="text-xs font-bold uppercase tracking-widest text-brand-600">
                            {data.eyebrow}
                        </p>
                    )}
                    <Tag
                        data-el="heading"
                        className={`${data.eyebrow ? "mt-2" : ""} ${HEADING_SIZE[Tag]} ${textHeading}`}
                        style={typoInline}
                    >
                        {data.text || "Your Heading Here"}
                    </Tag>
                    {data.subtitle && (
                        <p data-el="subtitle" className={`mt-2.5 text-sm @xl:text-base ${textBody}`}>
                            {data.subtitle}
                        </p>
                    )}
                </div>
            );
        }

        case "paragraph":
            return (
                <div
                    data-style-node={styleNodeKey || undefined}
                    style={{
                        maxWidth: data.maxWidth || undefined,
                        ...inlineStyle,
                    }}
                    className={`${align === "center" ? "mx-auto" : ""} ${textAlignCls}`}
                >
                    <p
                        data-el="description"
                        className={`whitespace-pre-line text-sm leading-relaxed @xl:text-base ${textBody}`}
                        style={{
                            color: inlineStyle.color || undefined,
                            fontSize: inlineStyle.fontSize || undefined,
                            fontWeight: inlineStyle.fontWeight || undefined,
                            fontFamily: inlineStyle.fontFamily || undefined,
                            fontStyle: inlineStyle.fontStyle || undefined,
                            lineHeight: inlineStyle.lineHeight || undefined,
                            letterSpacing: inlineStyle.letterSpacing || undefined,
                            wordSpacing: inlineStyle.wordSpacing || undefined,
                            textAlign: inlineStyle.textAlign || undefined,
                            textDecoration: inlineStyle.textDecoration || undefined,
                            textTransform: inlineStyle.textTransform || undefined,
                            whiteSpace: inlineStyle.whiteSpace || undefined,
                            textOverflow: inlineStyle.textOverflow || undefined,
                            overflowWrap: inlineStyle.overflowWrap || undefined,
                            textShadow: inlineStyle.textShadow || undefined,
                        }}
                    >
                        {data.text || ""}
                    </p>
                </div>
            );

        case "badge": {
            const toneSet = BADGE_TONES[data.tone] || BADGE_TONES.brand;
            const badgeCls = toneSet[data.pillStyle] || toneSet.soft;
            const inner = (
                <span
                    data-el="badge"
                    data-style-node={styleNodeKey || undefined}
                    style={inlineStyle}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold tracking-wide ${badgeCls}`}
                >
                    {data.text || "Badge"}
                </span>
            );
            return (
                <div className={`flex ${justifyCls}`}>
                    {data.link ? <SmartLink href={data.link}>{inner}</SmartLink> : inner}
                </div>
            );
        }

        case "button":
        case "button_group": {
            const sizeCls = BUTTON_SIZE[data.size] || BUTTON_SIZE.md;
            const primaryCls = BUTTON_VARIANT[data.variant] || BUTTON_VARIANT.solid;
            const secondaryCls =
                BUTTON_VARIANT[data.secondaryVariant] || BUTTON_VARIANT.outline;
            const radiusCls = data.radius || "rounded-full";
            const showSecondary = Boolean(data.secondaryText);
            const hasExplicitBox = Boolean(inlineStyle.width || inlineStyle.height);
            const isDisabled = Boolean(data.disabled);

            const {
                position,
                top,
                right,
                bottom,
                left,
                zIndex,
                margin,
                marginTop,
                marginRight,
                marginBottom,
                marginLeft,
                ...surfaceStyle
            } = inlineStyle;

            const outerBoxStyle = {
                position,
                top,
                right,
                bottom,
                left,
                zIndex,
                margin,
                marginTop,
                marginRight,
                marginBottom,
                marginLeft,
            };

            const btnInlineStyle = {
                ...surfaceStyle,
                ...(hasExplicitBox && !showSecondary
                    ? {
                          width: inlineStyle.width ? "100%" : undefined,
                          height: inlineStyle.height ? "100%" : undefined,
                      }
                    : {}),
                gap: data.icon && data.iconSpacing ? data.iconSpacing : undefined,
            };

            const iconSizePx = data.iconSize || "14px";
            const iconEl = data.icon ? (
                <Icon
                    name={data.icon}
                    style={{ width: iconSizePx, height: iconSizePx }}
                    className="shrink-0"
                />
            ) : null;

            return (
                <div style={outerBoxStyle} className={`flex flex-wrap gap-3 ${justifyCls}`}>
                    {data.text &&
                        (isDisabled ? (
                            <button
                                type="button"
                                disabled
                                aria-disabled="true"
                                data-el="button"
                                data-style-node={styleNodeKey || undefined}
                                style={btnInlineStyle}
                                className={`inline-flex items-center justify-center gap-2 font-semibold transition ${sizeCls} ${radiusCls} ${primaryCls} ${
                                    data.fullWidth ? "w-full" : ""
                                } opacity-60 cursor-not-allowed`}
                            >
                                {data.iconPosition !== "right" && iconEl}
                                <span>{data.text}</span>
                                {data.iconPosition === "right" && iconEl}
                            </button>
                        ) : (
                            <SmartLink
                                href={data.link || "#"}
                                target={data.openInNewTab ? "_blank" : undefined}
                                rel={data.openInNewTab ? "noopener noreferrer" : undefined}
                                onClick={
                                    !editor && action?.type && action.type !== "none"
                                        ? handleActionClick
                                        : undefined
                                }
                                data-el="button"
                                data-action-type={
                                    action?.type && action.type !== "none" ? action.type : undefined
                                }
                                data-style-node={styleNodeKey || undefined}
                                style={btnInlineStyle}
                                className={`inline-flex items-center justify-center gap-2 font-semibold transition ${sizeCls} ${radiusCls} ${primaryCls} ${
                                    data.fullWidth ? "w-full" : ""
                                }`}
                            >
                                {data.iconPosition !== "right" && iconEl}
                                <span>{actionNotice || data.text}</span>
                                {data.iconPosition === "right" && iconEl}
                            </SmartLink>
                        ))}
                    {showSecondary && (
                        <SmartLink
                            href={data.secondaryLink || "#"}
                            data-el="secondary-button"
                            className={`inline-flex items-center justify-center font-semibold transition ${sizeCls} ${radiusCls} ${secondaryCls} ${
                                data.fullWidth ? "w-full" : ""
                            }`}
                        >
                            {data.secondaryText}
                        </SmartLink>
                    )}
                </div>
            );
        }

        case "image": {
            const hasExplicitHeight = Boolean(inlineStyle.height);
            const ratioCls = hasExplicitHeight ? "" : IMAGE_RATIO[data.ratio] ?? IMAGE_RATIO.landscape;
            const radiusCls = data.radius || "rounded-2xl";
            const imgObjectFit = data.objectFit || inlineStyle.objectFit || "cover";
            const imgObjectPos = data.objectPosition || inlineStyle.objectPosition || "center";

            const frame = (
                <div
                    data-style-node={styleNodeKey || undefined}
                    className={`relative w-full overflow-hidden border border-gray-200/70 bg-gray-100 ${ratioCls} ${radiusCls}`}
                    style={{
                        ...inlineStyle,
                        height: inlineStyle.height || undefined,
                    }}
                >
                    {data.src ? (
                        <img
                            src={data.src}
                            alt={data.alt || ""}
                            data-el="image"
                            style={{
                                objectFit: imgObjectFit,
                                objectPosition: imgObjectPos,
                            }}
                            className="h-full w-full"
                        />
                    ) : (
                        <div className="flex min-h-[120px] h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-gray-100 to-gray-50 p-6 text-gray-400">
                            <HiPhotograph className="h-10 w-10 text-gray-300" />
                            <span className="text-xs font-medium text-gray-500">
                                {editor ? "Select Image in Properties to upload or paste URL" : data.alt || "Image"}
                            </span>
                        </div>
                    )}
                </div>
            );

            return (
                <figure
                    className={`flex flex-col ${itemsAlignCls}`}
                    style={
                        inlineStyle.width || inlineStyle.height
                            ? {
                                  width: inlineStyle.width || undefined,
                                  height: inlineStyle.height || undefined,
                              }
                            : undefined
                    }
                >
                    {data.link ? (
                        <SmartLink href={data.link} className="block w-full">
                            {frame}
                        </SmartLink>
                    ) : (
                        frame
                    )}
                    {data.caption && (
                        <figcaption className={`mt-2.5 text-xs ${textMuted} ${textAlignCls}`}>
                            {data.caption}
                        </figcaption>
                    )}
                </figure>
            );
        }

        case "video": {
            const embedUrl = getVideoEmbedUrl(data.src);
            const aspectCls =
                data.aspectRatio === "4:3"
                    ? "aspect-[4/3]"
                    : data.aspectRatio === "1:1"
                        ? "aspect-square"
                        : "aspect-video";

            return (
                <div style={inlineStyle} className="w-full">
                    {data.title && (
                        <h3 className={`mb-3 text-lg font-bold ${textHeading}`}>
                            {data.title}
                        </h3>
                    )}
                    <div className={`relative w-full overflow-hidden rounded-2xl border border-gray-200 bg-neutral-950 shadow-sm ${aspectCls}`}>
                        {embedUrl ? (
                            <iframe
                                src={embedUrl}
                                title={data.title || "Embedded video"}
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                                className="h-full w-full border-0"
                            />
                        ) : data.src ? (
                            <video
                                src={data.src}
                                poster={data.poster || undefined}
                                controls={data.controls !== false}
                                autoPlay={Boolean(data.autoplay)}
                                muted={Boolean(data.muted)}
                                playsInline
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-white/70">
                                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white">
                                    <HiPlay className="h-6 w-6 translate-x-0.5" />
                                </span>
                                <span className="text-xs font-medium">
                                    {editor
                                        ? "Paste YouTube, Vimeo, or .mp4 URL in Properties"
                                        : "Video"}
                                </span>
                            </div>
                        )}
                    </div>
                    {data.caption && (
                        <p className={`mt-2.5 text-xs ${textMuted}`}>
                            {data.caption}
                        </p>
                    )}
                </div>
            );
        }

        case "card": {
            const surface =
                data.cardStyle === "flat"
                    ? `${isDarkTheme ? "bg-white/5" : "bg-gray-50"}`
                    : data.cardStyle === "bordered"
                        ? `border ${cardCls}`
                        : `border shadow-md ${cardCls}`;

            return (
                <div
                    style={inlineStyle}
                    className={`overflow-hidden rounded-2xl transition ${surface} ${textAlignCls}`}
                >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-gray-100">
                        {data.image ? (
                            <img
                                src={data.image}
                                alt={data.title || ""}
                                data-el="image"
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-50 to-amber-50 text-brand-300">
                                <HiPhotograph className="h-10 w-10" />
                            </div>
                        )}
                        {data.badge && (
                            <span className="absolute left-3 top-3 rounded-full bg-brand-600 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow">
                                {data.badge}
                            </span>
                        )}
                    </div>

                    <div className="p-6">
                        <div className="flex items-start justify-between gap-2">
                            <h3 data-el="heading" className={`text-lg font-bold ${textHeading}`}>
                                {data.title || "Showcase Card"}
                            </h3>
                            {data.price && (
                                <span className="shrink-0 text-sm font-extrabold text-brand-600">
                                    {data.price}
                                </span>
                            )}
                        </div>
                        {data.subtitle && (
                            <p data-el="description" className={`mt-2 text-sm leading-relaxed ${textBody}`}>
                                {data.subtitle}
                            </p>
                        )}
                        {data.buttonText && (
                            <div className={`mt-5 flex ${justifyCls}`}>
                                <SmartLink
                                    href={data.buttonLink || "#"}
                                    data-el="button"
                                    className="inline-flex items-center rounded-full bg-brand-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700"
                                >
                                    {data.buttonText}
                                </SmartLink>
                            </div>
                        )}
                    </div>
                </div>
            );
        }

        case "icon_box": {
            const boxSurface =
                data.cardStyle === "flat"
                    ? ""
                    : `rounded-2xl border p-6 ${cardCls}`;

            return (
                <div style={inlineStyle} className={`${boxSurface} ${textAlignCls}`}>
                    <span
                        className={`inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-100 text-brand-600`}
                    >
                        <Icon name={data.icon || "star"} className="h-5 w-5" />
                    </span>
                    <h3 data-el="heading" className={`mt-4 text-base font-bold ${textHeading}`}>
                        {data.title || "Icon Feature"}
                    </h3>
                    {data.text && (
                        <p data-el="description" className={`mt-2 text-sm leading-relaxed ${textBody}`}>
                            {data.text}
                        </p>
                    )}
                </div>
            );
        }

        case "list": {
            const items = Array.isArray(data.items) ? data.items : [];
            const isNumber = data.styleType === "number";
            const isBullet = data.styleType === "bullet";

            return (
                <div data-style-node={styleNodeKey || undefined} style={inlineStyle} className={`${textAlignCls}`}>
                    {data.title && (
                        <h3 className={`mb-3 text-base font-bold ${textHeading}`}>
                            {data.title}
                        </h3>
                    )}
                    <ul className="space-y-2.5 text-sm">
                        {items.map((item, idx) => (
                            <li
                                key={idx}
                                className={`flex items-start gap-2.5 ${textBody} ${
                                    align === "center" ? "justify-center" : ""
                                }`}
                            >
                                {isNumber ? (
                                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-600 text-[10px] font-bold text-white">
                                        {idx + 1}
                                    </span>
                                ) : isBullet ? (
                                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" />
                                ) : (
                                    <HiCheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-brand-500" />
                                )}
                                <span>{typeof item === "string" ? item : item?.text}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            );
        }

        case "alert": {
            const toneCls = ALERT_TONES[data.tone] || ALERT_TONES.info;
            return (
                <div
                    style={inlineStyle}
                    className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 @md:flex-row @md:items-center ${toneCls}`}
                >
                    <div className="min-w-0">
                        {data.title && (
                            <h4 data-el="heading" className="text-sm font-bold">
                                {data.title}
                            </h4>
                        )}
                        {data.text && (
                            <p data-el="description" className="mt-1 text-xs leading-relaxed opacity-90">
                                {data.text}
                            </p>
                        )}
                    </div>
                    {data.buttonText && (
                        <SmartLink
                            href={data.buttonLink || "#"}
                            data-el="button"
                            className="shrink-0 rounded-full bg-gray-900 px-5 py-2 text-xs font-semibold text-white transition hover:bg-black"
                        >
                            {data.buttonText}
                        </SmartLink>
                    )}
                </div>
            );
        }

        case "divider": {
            const borderStyle =
                data.styleType === "dashed"
                    ? "dashed"
                    : data.styleType === "dotted"
                        ? "dotted"
                        : "solid";
            const lineColor = data.color || (isDarkTheme ? "rgba(255,255,255,0.2)" : "#e5e7eb");

            return (
                <div
                    style={{
                        width: data.width || "100%",
                        ...inlineStyle,
                    }}
                    className="mx-auto flex items-center gap-4 py-2"
                >
                    <span
                        className="flex-1"
                        style={
                            data.styleType === "gradient"
                                ? {
                                      height: data.thickness || "2px",
                                      background:
                                          "linear-gradient(90deg, transparent, var(--color-brand-500, #ea580c), transparent)",
                                  }
                                : {
                                      borderTopWidth: data.thickness || "1px",
                                      borderTopStyle: borderStyle,
                                      borderTopColor: lineColor,
                                  }
                        }
                    />
                    {data.label && (
                        <>
                            <span className={`text-xs font-semibold uppercase tracking-wider ${textMuted}`}>
                                {data.label}
                            </span>
                            <span
                                className="flex-1"
                                style={
                                    data.styleType === "gradient"
                                        ? {
                                              height: data.thickness || "2px",
                                              background:
                                                  "linear-gradient(90deg, transparent, var(--color-brand-500, #ea580c), transparent)",
                                          }
                                        : {
                                              borderTopWidth: data.thickness || "1px",
                                              borderTopStyle: borderStyle,
                                              borderTopColor: lineColor,
                                          }
                                }
                            />
                        </>
                    )}
                </div>
            );
        }

        case "spacer":
            return (
                <div
                    style={{
                        height: data.height || "56px",
                        ...inlineStyle,
                    }}
                    className={
                        editor
                            ? "flex w-full items-center justify-center rounded-lg border border-dashed border-gray-300/70 bg-gray-50/40 text-[10px] font-medium text-gray-400"
                            : "w-full"
                    }
                >
                    {editor ? `Spacer · ${data.height || "56px"}` : null}
                </div>
            );

        case "socials": {
            const items = Array.isArray(data.items) ? data.items : [];
            const pillShape =
                data.pillStyle === "rounded"
                    ? "rounded-xl"
                    : data.pillStyle === "outline"
                        ? "rounded-full border border-gray-300 bg-transparent"
                        : "rounded-full";

            return (
                <div style={inlineStyle} className={`flex flex-col ${itemsAlignCls}`}>
                    {data.heading && (
                        <p className={`mb-3 text-xs font-bold uppercase tracking-wider ${textMuted}`}>
                            {data.heading}
                        </p>
                    )}
                    <div className={`flex flex-wrap gap-3 ${justifyCls}`}>
                        {items.map((item, idx) => (
                            <SmartLink
                                key={idx}
                                href={item.url || "#"}
                                title={item.label || item.platform}
                                className={`inline-flex items-center gap-2 bg-gray-100 px-3.5 py-2.5 text-xs font-semibold text-gray-700 transition hover:bg-brand-600 hover:text-white ${pillShape}`}
                            >
                                <SocialIcon platform={item.platform} className="h-4 w-4" />
                                {item.label && <span>{item.label}</span>}
                            </SmartLink>
                        ))}
                    </div>
                </div>
            );
        }

        case "text_link":
            return (
                <div className={`flex ${justifyCls}`}>
                    <SmartLink
                        href={data.link || "#"}
                        target={data.openInNewTab ? "_blank" : undefined}
                        rel={data.openInNewTab ? "noopener noreferrer" : undefined}
                        onClick={
                            !editor && action?.type && action.type !== "none"
                                ? handleActionClick
                                : undefined
                        }
                        data-el="button"
                        data-action-type={
                            action?.type && action.type !== "none" ? action.type : undefined
                        }
                        data-style-node={styleNodeKey || undefined}
                        style={inlineStyle}
                        className={`inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 transition hover:text-brand-700 ${
                            data.underline !== false ? "underline underline-offset-4" : ""
                        }`}
                    >
                        {actionNotice || data.text || "Learn more ->"}
                    </SmartLink>
                </div>
            );

        case "icon": {
            const shapeCls =
                data.shape === "circle"
                    ? "rounded-full bg-brand-100 text-brand-600"
                    : data.shape === "outline"
                        ? "rounded-xl border border-brand-300 text-brand-600"
                        : "rounded-xl bg-brand-50 text-brand-600";
            const sizeCls =
                data.size === "xl"
                    ? "h-16 w-16"
                    : data.size === "sm"
                        ? "h-9 w-9"
                        : "h-12 w-12";
            return (
                <div style={inlineStyle} className={`flex flex-col ${itemsAlignCls}`}>
                    <span className={`inline-flex items-center justify-center ${sizeCls} ${shapeCls}`}>
                        <Icon name={data.icon || "star"} className="h-6 w-6" />
                    </span>
                    {data.label && <span className={`mt-2 text-xs font-semibold ${textMuted}`}>{data.label}</span>}
                </div>
            );
        }

        case "commerce_widget":
            return (
                <DynamicCommerceWidget
                    data={data}
                    dataSource={dataSource}
                    action={action}
                    inlineStyle={inlineStyle}
                    textHeading={textHeading}
                    textBody={textBody}
                    textMuted={textMuted}
                    cardCls={cardCls}
                    editor={editor}
                    storeConfig={storeConfig}
                    storeSlug={storeSlug}
                    storeId={storeId}
                    isLoggedIn={isLoggedIn}
                    onOpenAuth={onOpenAuth}
                    onLogout={onLogout}
                    onNavigate={onNavigate}
                    recordContext={recordContext}
                />
            );

        case "interactive_widget":
            return (
                <DynamicInteractiveWidget
                    data={data}
                    dataSource={dataSource}
                    action={action}
                    inlineStyle={inlineStyle}
                    textHeading={textHeading}
                    textBody={textBody}
                    cardCls={cardCls}
                    editor={editor}
                    storeSlug={storeSlug}
                    storeId={storeId}
                    isLoggedIn={isLoggedIn}
                    user={user}
                    onLogout={onLogout}
                />
            );

        case "custom_html":
            return (
                <div style={inlineStyle} className={`rounded-2xl border p-5 ${cardCls}`}>
                    {data.title && <p className={`text-xs font-bold uppercase tracking-wider ${textMuted}`}>{data.title}</p>}
                    <pre className="mt-2 overflow-x-auto rounded-xl bg-gray-900 p-4 font-mono text-xs text-gray-100">
                        {data.html || "<!-- Custom HTML Block -->"}
                    </pre>
                    {data.caption && <p className={`mt-2 text-xs ${textMuted}`}>{data.caption}</p>}
                </div>
            );

        default:
            return null;
    }
}
