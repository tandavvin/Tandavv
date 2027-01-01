// src/features/admin-template-studio/registry/elementRegistry.js
//
// Admin Studio Elements Registry.
// All registered elements map directly to runtime-renderable kinds in
// features/templates/runtime/registries/componentRegistry.js.

import { isRenderableElementKind } from "../../templates/runtime/registries/componentRegistry";

const RAW_STUDIO_ELEMENTS = [
    {
        id: "heading",
        label: "Heading",
        description: "Editable H1, H2, or H3 display title",
        category: "Text",
        iconName: "Heading1",
        elementKind: "heading",
        defaultData: {
            tag: "h2",
            eyebrow: "",
            text: "Section Heading",
            subtitle: "",
            align: "left",
        },
        defaultStyles: { color: "#0f172a" },
        defaultLayout: { paddingTop: "8px", paddingBottom: "8px" },
    },
    {
        id: "paragraph",
        label: "Description",
        description: "Formatted paragraph text block",
        category: "Text",
        iconName: "AlignLeft",
        elementKind: "paragraph",
        defaultData: {
            text: "Write clear supporting copy describing your product, service, or value proposition.",
            align: "left",
            maxWidth: "680px",
        },
        defaultStyles: { color: "#475569" },
        defaultLayout: { paddingTop: "4px", paddingBottom: "8px" },
    },
    {
        id: "button",
        label: "Button",
        description: "Primary action button with link or scroll action",
        category: "Actions",
        iconName: "MousePointer2",
        elementKind: "button",
        defaultData: {
            text: "Get Started",
            link: "#products",
            variant: "solid",
            size: "md",
            radius: "rounded-xl",
            align: "left",
        },
        defaultStyles: {},
        defaultLayout: { paddingTop: "8px", paddingBottom: "8px" },
    },
    {
        id: "image",
        label: "Image",
        description: "Responsive photo or visual showcase",
        category: "Media",
        iconName: "Image",
        elementKind: "image",
        defaultData: {
            src: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=80",
            alt: "Featured visual",
            caption: "",
            ratio: "landscape",
            radius: "rounded-2xl",
        },
        defaultStyles: {},
        defaultLayout: { paddingTop: "8px", paddingBottom: "8px" },
    },
    {
        id: "icon",
        label: "Icon",
        description: "Scalable vector icon badge",
        category: "Media",
        iconName: "Sparkles",
        elementKind: "icon",
        defaultData: {
            icon: "sparkles",
            label: "",
            size: "lg",
            shape: "soft",
            align: "left",
        },
        defaultStyles: {},
        defaultLayout: {},
    },
    {
        id: "video",
        label: "Video",
        description: "Embedded YouTube, Vimeo, or MP4 player",
        category: "Media",
        iconName: "Video",
        elementKind: "video",
        defaultData: {
            url: "",
            title: "Product Walkthrough",
            caption: "",
            ratio: "16:9",
        },
        defaultStyles: {},
        defaultLayout: {},
    },
    {
        id: "badge",
        label: "Badge",
        description: "Compact eyebrow tag or highlight pill",
        category: "Text",
        iconName: "Tag",
        elementKind: "badge",
        defaultData: {
            text: "New Release",
            tone: "brand",
            pillStyle: "soft",
            align: "left",
        },
        defaultStyles: {},
        defaultLayout: {},
    },
    {
        id: "list",
        label: "Checklist",
        description: "Structured bullet or check list",
        category: "Text",
        iconName: "ListChecks",
        elementKind: "list",
        defaultData: {
            heading: "Key Highlights",
            items: [
                { text: "Fast setup and custom branding" },
                { text: "Responsive desktop and mobile layout" },
                { text: "Ready for custom domain publishing" },
            ],
        },
        defaultStyles: {},
        defaultLayout: {},
    },
    {
        id: "divider",
        label: "Divider",
        description: "Horizontal line separator",
        category: "Structure",
        iconName: "Minus",
        elementKind: "divider",
        defaultData: { styleType: "solid", thickness: "1px", label: "" },
        defaultStyles: {},
        defaultLayout: { paddingTop: "8px", paddingBottom: "8px" },
    },
    {
        id: "spacer",
        label: "Spacer",
        description: "Adjustable vertical spacing block",
        category: "Structure",
        iconName: "MoveVertical",
        elementKind: "spacer",
        defaultData: { height: "48px" },
        defaultStyles: {},
        defaultLayout: {},
    },
    {
        id: "form",
        label: "Lead Form",
        description: "Interactive inquiry / newsletter form widget",
        category: "Forms",
        iconName: "Mail",
        elementKind: "interactive_widget",
        defaultData: {
            widgetType: "newsletter-form",
            title: "Stay in the loop",
            subtitle: "Receive product launches and insights.",
            placeholder: "you@company.com",
            buttonText: "Subscribe",
        },
        defaultStyles: {},
        defaultLayout: {},
    },
];

export const STUDIO_ELEMENTS = RAW_STUDIO_ELEMENTS.filter((item) =>
    isRenderableElementKind(item.elementKind)
);

export const STUDIO_ELEMENT_BY_ID = new Map(
    STUDIO_ELEMENTS.map((item) => [item.id, item])
);
