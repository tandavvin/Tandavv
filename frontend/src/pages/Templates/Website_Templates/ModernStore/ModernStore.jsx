// src/pages/Templates/Website_Templates/ModernStore/ModernStore.jsx

import { createWebsiteTemplate } from "../templateFactory";

const ModernStore = createWebsiteTemplate({
    slug: "modern-store",
    name: "Modern Store",
    category: "E-commerce",
    defaultTheme: { brand: "orange", font: "inter", pageBackground: "white" },
    rootClassName: "bg-white text-stone-900 antialiased selection:bg-orange-100 selection:text-orange-900",
    sectionClassNames: {
        products: "border-y border-stone-100",
        about: "border-b border-stone-100",
    },
});

export default ModernStore;
