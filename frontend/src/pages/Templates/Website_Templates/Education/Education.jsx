// src/pages/Templates/Website_Templates/Education/Education.jsx

import { createWebsiteTemplate } from "../templateFactory";

const Education = createWebsiteTemplate({
    slug: "education",
    name: "Education",
    category: "Education",
    defaultTheme: { brand: "violet", font: "poppins", pageBackground: "white" },
    rootClassName: "bg-white text-slate-900 antialiased selection:bg-violet-100 selection:text-violet-900",
    sectionClassNames: {
        products: "border-b border-violet-100/70",
        about: "border-b border-violet-100/70",
    },
});

export default Education;
