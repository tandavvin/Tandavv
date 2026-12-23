// src/pages/Templates/Website_Templates/RealEstateHub/RealEstateHub.jsx

import { createWebsiteTemplate } from "../templateFactory";

const RealEstateHub = createWebsiteTemplate({
    slug: "real-estate-hub",
    name: "Real Estate Hub",
    category: "Real Estate",
    defaultTheme: { brand: "emerald", font: "lora", pageBackground: "cream" },
    rootClassName: "bg-[#fffaf3] text-stone-900 antialiased selection:bg-emerald-100 selection:text-emerald-950",
    sectionClassNames: {
        products: "border-y border-emerald-900/10",
        about: "border-b border-emerald-900/10",
    },
});

export default RealEstateHub;
