// src/pages/Templates/Website_Templates/RestaurantPro/RestaurantPro.jsx

import { createWebsiteTemplate } from "../templateFactory";

const RestaurantPro = createWebsiteTemplate({
    slug: "restaurant-pro",
    name: "Restaurant Pro",
    category: "Restaurant",
    defaultTheme: { brand: "amber", font: "playfair", pageBackground: "cream" },
    rootClassName: "bg-[#fffaf3] text-stone-900 antialiased selection:bg-amber-100 selection:text-amber-950",
    sectionClassNames: {
        products: "border-y border-amber-200/70",
        footer: "border-t border-amber-900/20",
    },
});

export default RestaurantPro;
