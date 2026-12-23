// src/pages/Templates/Website_Templates/CreativeAgency/CreativeAgency.jsx

import { createWebsiteTemplate } from "../templateFactory";

const CreativeAgency = createWebsiteTemplate({
    slug: "creative-agency",
    name: "Creative Agency",
    category: "Creative Agency",
    defaultTheme: { brand: "indigo", font: "montserrat", pageBackground: "white" },
    rootClassName: "bg-white text-neutral-950 antialiased selection:bg-indigo-600 selection:text-white",
    sectionClassNames: {
        hero: "bg-neutral-950 text-white",
        footer: "border-t border-neutral-800",
    },
});

export default CreativeAgency;
