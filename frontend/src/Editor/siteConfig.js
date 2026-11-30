//Editor/siteConfig.js



export const SEO_DEFAULTS = {
    title: "",
    description: "",
    favicon: "",
    shareImage: "",

    // Social sharing
    ogTitle: "",
    ogDescription: "",

    // Search engine settings
    allowIndexing: true,

    // Advanced
    canonicalUrl: "",
};

export const mergeSeo = (saved) => ({
    ...SEO_DEFAULTS,
    ...(saved || {}),
});

export const SEO_FIELDS = [
    // Search engine
    {
        key: "title",
        label: "Browser tab title",
        type: "text",
        group: "Search Engine",
        hint: "Leave empty to use the store name.",
        placeholder: "My Store | Official Website",
    },
    {
        key: "description",
        label: "Meta description",
        type: "textarea",
        rows: 3,
        group: "Search Engine",
        hint: "Write a concise description of this page (around 150–160 characters).",
        placeholder: "Describe what visitors will find on this page...",
    },
    {
        key: "favicon",
        label: "Favicon",
        type: "image",
        group: "Search Engine",
        hint: "A small square image works best.",
    },
    {
        key: "allowIndexing",
        label: "Allow search engine indexing",
        type: "toggle",
        group: "Search Engine",
        hint: "Turn off to add a noindex directive to this page.",
    },

    // Social sharing
    {
        key: "ogTitle",
        label: "Social sharing title",
        type: "text",
        group: "Social Sharing",
        hint: "Leave empty to use the browser tab title.",
        placeholder: "My Store — Discover Our Collection",
    },
    {
        key: "ogDescription",
        label: "Social sharing description",
        type: "textarea",
        rows: 3,
        group: "Social Sharing",
        hint: "Description displayed when your page is shared.",
        placeholder: "Write a description for social media previews...",
    },
    {
        key: "shareImage",
        label: "Social sharing image",
        type: "image",
        group: "Social Sharing",
        hint: "Use a high-quality image suitable for link previews.",
    },

    // Advanced
    {
        key: "canonicalUrl",
        label: "Canonical URL",
        type: "url",
        group: "Advanced SEO",
        hint: "Optional. Use the preferred absolute URL for this page.",
        placeholder: "https://example.com/about",
    },
];
