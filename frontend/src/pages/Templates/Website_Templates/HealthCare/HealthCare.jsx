// src/pages/Templates/Website_Templates/HealthCare/HealthCare.jsx

import { createWebsiteTemplate } from "../templateFactory";

const HealthCare = createWebsiteTemplate({
    slug: "health-care",
    name: "Health Care",
    category: "Healthcare",
    defaultTheme: { brand: "teal", font: "inter", pageBackground: "white" },
    rootClassName: "bg-white text-slate-900 antialiased selection:bg-teal-100 selection:text-teal-900",
    sectionClassNames: {
        navbar: "border-b border-teal-100/80",
        products: "border-y border-teal-50",
    },
});

export default HealthCare;
