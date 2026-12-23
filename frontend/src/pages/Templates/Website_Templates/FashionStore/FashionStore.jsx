// src/pages/Templates/Website_Templates/FashionStore/FashionStore.jsx

import { createWebsiteTemplate } from "../templateFactory";

const FashionStore = createWebsiteTemplate({
    slug: "fashion-store",
    name: "Fashion Store",
    category: "Fashion",
    defaultTheme: { brand: "rose", font: "playfair", pageBackground: "cream" },
    rootClassName: "bg-[#fffaf3] text-stone-900 antialiased selection:bg-rose-100 selection:text-rose-950",
    sectionClassNames: {
        products: "border-y border-rose-200/60",
        testimonials: "border-t border-rose-200/60",
    },
});

export default FashionStore;
