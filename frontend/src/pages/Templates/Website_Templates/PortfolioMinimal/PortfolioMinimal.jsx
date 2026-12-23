// src/pages/Templates/Website_Templates/PortfolioMinimal/PortfolioMinimal.jsx

import { createWebsiteTemplate } from "../templateFactory";

const PortfolioMinimal = createWebsiteTemplate({
    slug: "portfolio-minimal",
    name: "Portfolio Minimal",
    category: "Portfolio",
    defaultTheme: { brand: "slate", font: "poppins", pageBackground: "white" },
    rootClassName: "bg-white text-slate-900 antialiased tracking-tight selection:bg-slate-900 selection:text-white",
    sectionClassNames: {
        hero: "border-b border-slate-100",
        products: "border-b border-slate-100",
    },
});

export default PortfolioMinimal;
