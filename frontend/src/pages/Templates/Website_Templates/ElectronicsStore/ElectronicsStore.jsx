// src/pages/Templates/Website_Templates/ElectronicsStore/ElectronicsStore.jsx

import { createWebsiteTemplate } from "../templateFactory";

const ElectronicsStore = createWebsiteTemplate({
    slug: "electronics-store",
    name: "Electronics Store",
    category: "Electronics",
    defaultTheme: { brand: "indigo", font: "inter", pageBackground: "white" },
    rootClassName: "bg-white text-slate-950 antialiased selection:bg-indigo-600 selection:text-white",
    sectionClassNames: {
        hero: "border-b border-slate-200",
        products: "border-b border-slate-200",
        footer: "border-t border-slate-800",
    },
});

export default ElectronicsStore;
