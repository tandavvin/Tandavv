// src/pages/Templates/Website_Templates/BusinessPro/BusinessPro.jsx

import { createWebsiteTemplate } from "../templateFactory";

const BusinessPro = createWebsiteTemplate({
    slug: "business-pro",
    name: "Business Pro",
    category: "Corporate",
    defaultTheme: { brand: "blue", font: "inter", pageBackground: "white" },
    rootClassName: "bg-white text-slate-900 antialiased selection:bg-blue-100 selection:text-blue-900",
    sectionClassNames: {
        hero: "border-b border-slate-200",
        products: "border-y border-slate-100",
    },
});

export default BusinessPro;
