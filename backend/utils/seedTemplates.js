// utils/seedTemplates.js
//
// Phase 1 default marketplace templates (prices stored in INR paise).

const Template = require("../models/Template");

const buildHomePages = (config) => [
    {
        id: "home",
        name: "Home",
        slug: "/",
        isHomePage: true,
        sections: config.sectionsOrder || [
            { id: "navbar", label: "Navbar" },
            { id: "hero", label: "Hero" },
            { id: "products", label: "Products" },
            { id: "about", label: "About" },
            { id: "testimonials", label: "Reviews" },
            { id: "footer", label: "Footer" },
        ],
        content: {
            hero: config.hero || {},
            products: config.products || {},
            about: config.about || {},
            testimonials: config.testimonials || {},
        },
        custom: config.customSections || {},
        seo: config.seo || {},
    },
];

const DEFAULT_TEMPLATES = [
    {
        name: "Modern Store",
        slug: "modern-store",
        category: "E-commerce",
        description:
            "A clean, conversion-ready online storefront designed for multi-category retail brands and growing D2C shops.",
        thumbnail:
            "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=900&q=80",
        previewUrl: "/templates/modern-store/preview",
        features: [
            "Responsive product catalog grid",
            "Hero showcase with primary CTA",
            "Customer testimonials & brand story",
            "Multi-page ready navigation",
        ],
        price: 0,
        currency: "INR",
        isFree: true,
        isPublished: true,
        isActive: true,
        version: "1.0.0",
        templateConfig: (() => {
            const base = {
                theme: { brand: "orange", font: "inter", pageBackground: "white" },
                navbar: {
                    logoName: "Modern Store",
                    logoColor: "orange",
                    enableSearch: true,
                    enableCartBadge: true,
                    navLinks: [
                        { name: "Home", href: "#top" },
                        { name: "Shop", href: "#products" },
                        { name: "About", href: "#about" },
                        { name: "Reviews", href: "#testimonials" },
                    ],
                },
                hero: {
                    variant: "ecommerce",
                    eyebrow: "New collection available",
                    title: "Everyday essentials built to last",
                    subtitle:
                        "Curated products crafted with quality materials and delivered across India.",
                    buttonText: "Shop now",
                    secondaryButtonText: "Learn more",
                },
                products: {
                    sectionTitle: "Featured Products",
                    subtitle: "Customer favorites picked for quality and value.",
                    columns: 4,
                    buttonText: "View product",
                    items: [
                        {
                            name: "Everyday Backpack",
                            category: "Accessories",
                            price: "1999",
                            description: "Water-resistant daily carry backpack with padded laptop sleeve.",
                            image: "",
                            badge: "Popular",
                            link: "#",
                        },
                        {
                            name: "Ceramic Mug Set",
                            category: "Home",
                            price: "899",
                            description: "Hand-finished matte stoneware mugs (set of 2).",
                            image: "",
                            badge: "New",
                            link: "#",
                        },
                    ],
                },
                about: {
                    eyebrow: "Our Story",
                    heading: "Designed for modern living",
                    description:
                        "We partner directly with trusted makers to bring thoughtfully designed products straight to your doorstep.",
                },
                testimonials: {
                    layout: "grid",
                    items: [
                        {
                            quote: "Fast delivery and clean packaging. Quality exceeded expectations.",
                            author: "Ananya R.",
                            role: "Verified Buyer",
                        },
                    ],
                },
                footer: {
                    description: "Modern essentials for everyday life.",
                    email: "support@modernstore.example",
                },
                sectionsOrder: [
                    { id: "navbar", label: "Navbar" },
                    { id: "hero", label: "Hero" },
                    { id: "products", label: "Products" },
                    { id: "about", label: "About" },
                    { id: "testimonials", label: "Reviews" },
                    { id: "footer", label: "Footer" },
                ],
                customSections: {},
                seo: {
                    title: "Modern Store — Everyday Essentials",
                    description: "Shop curated everyday products online.",
                },
            };
            return { ...base, pages: buildHomePages(base) };
        })(),
    },
    {
        name: "Portfolio Minimal",
        slug: "portfolio-minimal",
        category: "Portfolio",
        description:
            "A crisp personal and studio portfolio layout tailored for designers, developers, photographers, and consultants.",
        thumbnail:
            "https://images.unsplash.com/photo-1499951360447-b19be8fe80f5?auto=format&fit=crop&w=900&q=80",
        previewUrl: "/templates/portfolio-minimal/preview",
        features: [
            "Minimalist editorial hero",
            "Featured case studies & services",
            "Client testimonials section",
            "Direct inquiry footer",
        ],
        price: 0,
        currency: "INR",
        isFree: true,
        isPublished: true,
        isActive: true,
        version: "1.0.0",
        templateConfig: (() => {
            const base = {
                theme: { brand: "slate", font: "inter", pageBackground: "white" },
                navbar: {
                    logoName: "Aarav Studio",
                    logoColor: "slate",
                    enableSearch: false,
                    enableCartBadge: false,
                    navLinks: [
                        { name: "Work", href: "#products" },
                        { name: "About", href: "#about" },
                        { name: "Testimonials", href: "#testimonials" },
                    ],
                },
                hero: {
                    variant: "portfolio",
                    eyebrow: "Independent Design & Engineering",
                    title: "Crafting clear digital products",
                    subtitle:
                        "Helping founders and brands launch thoughtful websites, design systems, and web apps.",
                    buttonText: "View selected work",
                    secondaryButtonText: "Get in touch",
                },
                products: {
                    sectionTitle: "Selected Work & Services",
                    subtitle: "Recent engagements and fixed-scope packages.",
                    columns: 3,
                    buttonText: "Explore",
                    items: [
                        {
                            name: "Brand Identity Sprint",
                            category: "Branding",
                            price: "15000",
                            description: "Complete visual system, typography, and brand guidelines.",
                            image: "",
                            badge: "2 Weeks",
                            link: "#",
                        },
                        {
                            name: "Web Product Design",
                            category: "UI/UX",
                            price: "25000",
                            description: "End-to-end user flows and responsive Figma prototypes.",
                            image: "",
                            badge: "Popular",
                            link: "#",
                        },
                    ],
                },
                about: {
                    eyebrow: "Background",
                    heading: "Focused on clarity and craft",
                    description:
                        "Over 7 years working with early-stage teams to turn complex ideas into simple, reliable interfaces.",
                },
                testimonials: {
                    layout: "quotes",
                    items: [
                        {
                            quote: "Delivered ahead of schedule with extraordinary attention to detail.",
                            author: "Rohan Mehta",
                            role: "Product Lead",
                        },
                    ],
                },
                footer: {
                    description: "Available for select freelance and advisory engagements.",
                    email: "hello@aaravstudio.example",
                },
                sectionsOrder: [
                    { id: "navbar", label: "Navbar" },
                    { id: "hero", label: "Hero" },
                    { id: "products", label: "Selected Work" },
                    { id: "about", label: "About" },
                    { id: "testimonials", label: "Reviews" },
                    { id: "footer", label: "Footer" },
                ],
                customSections: {},
                seo: {
                    title: "Aarav Studio — Minimal Portfolio",
                    description: "Design and engineering portfolio.",
                },
            };
            return { ...base, pages: buildHomePages(base) };
        })(),
    },
    {
        name: "Fashion Store",
        slug: "fashion-store",
        category: "Fashion",
        description:
            "Editorial boutique storefront featuring serif typography, lookbook highlights, and high-converting apparel cards.",
        thumbnail:
            "https://images.unsplash.com/photo-1483985988655-71728a179f4b?auto=format&fit=crop&w=900&q=80",
        previewUrl: "/templates/fashion-store/preview",
        features: [
            "Editorial serif typography & warm palette",
            "Lookbook & seasonal collection showcase",
            "Portrait product cards with badges",
            "Newsletter & perks sections included",
        ],
        price: 49900,
        currency: "INR",
        isFree: false,
        isPublished: true,
        isActive: true,
        version: "1.0.0",
        templateConfig: (() => {
            const base = {
                theme: { brand: "rose", font: "playfair", pageBackground: "cream" },
                navbar: {
                    logoName: "Maison",
                    logoColor: "rose",
                    enableSearch: true,
                    enableCartBadge: true,
                    navLinks: [
                        { name: "Home", href: "#top" },
                        { name: "Shop", href: "#products", badge: "New" },
                        { name: "Our story", href: "#about" },
                        { name: "Reviews", href: "#testimonials" },
                    ],
                },
                hero: {
                    variant: "ecommerce",
                    eyebrow: "New season · up to 40% off",
                    title: "Style that moves with you",
                    subtitle:
                        "New-season essentials, made in small batches and delivered to your door.",
                    buttonText: "Shop the collection",
                    secondaryButtonText: "Look book",
                },
                products: {
                    sectionTitle: "New Arrivals",
                    subtitle: "Fresh pieces added every week.",
                    columns: 4,
                    imageRatio: "portrait",
                    buttonText: "Add to bag",
                    items: [
                        {
                            name: "Linen Shirt",
                            category: "Tops",
                            price: "1899",
                            description: "Breathable pure linen button-down tailored for warm weather.",
                            image: "",
                            badge: "New",
                            link: "#",
                        },
                        {
                            name: "Wrap Dress",
                            category: "Dresses",
                            price: "2799",
                            description: "Flowy midi wrap dress with adjustable waist tie.",
                            image: "",
                            badge: "-20%",
                            link: "#",
                        },
                        {
                            name: "Canvas Tote",
                            category: "Bags",
                            price: "999",
                            description: "Heavyweight organic cotton tote for daily errands.",
                            image: "",
                            badge: "",
                            link: "#",
                        },
                    ],
                },
                about: {
                    eyebrow: "Our story",
                    heading: "Crafted with care",
                    description:
                        "Every piece is designed in-house and made in small batches using natural, breathable fabrics.",
                },
                testimonials: {
                    layout: "quotes",
                    items: [
                        {
                            quote: "The linen quality is unmatched at this price point.",
                            author: "Meera Kapoor",
                            role: "Mumbai",
                        },
                    ],
                },
                footer: {
                    description: "Considered clothing for everyday life.",
                    email: "hello@maison.example",
                },
                sectionsOrder: [
                    { id: "navbar", label: "Navbar" },
                    { id: "hero", label: "Hero" },
                    { id: "products", label: "Products" },
                    { id: "about", label: "About" },
                    { id: "testimonials", label: "Reviews" },
                    { id: "footer", label: "Footer" },
                ],
                customSections: {},
                seo: {
                    title: "Maison — Fashion Boutique",
                    description: "Small-batch apparel and timeless essentials.",
                },
            };
            return { ...base, pages: buildHomePages(base) };
        })(),
    },
    {
        name: "Restaurant Pro",
        slug: "restaurant-pro",
        category: "Restaurant",
        description:
            "Warm, appetizing storefront built for restaurants, cafes, cloud kitchens, and bakeries with menu highlights.",
        thumbnail:
            "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80",
        previewUrl: "/templates/restaurant-pro/preview",
        features: [
            "Signature dishes & menu showcase",
            "Chef's story & dining ambiance block",
            "Guest review highlights",
            "Location & reservation footer",
        ],
        price: 69900,
        currency: "INR",
        isFree: false,
        isPublished: true,
        isActive: true,
        version: "1.0.0",
        templateConfig: (() => {
            const base = {
                theme: { brand: "amber", font: "playfair", pageBackground: "cream" },
                navbar: {
                    logoName: "Saffron Bistro",
                    logoColor: "amber",
                    enableSearch: true,
                    enableCartBadge: true,
                    navLinks: [
                        { name: "Home", href: "#top" },
                        { name: "Menu", href: "#products" },
                        { name: "Our Kitchen", href: "#about" },
                        { name: "Reviews", href: "#testimonials" },
                    ],
                },
                hero: {
                    variant: "banner",
                    eyebrow: "Freshly Prepared Daily",
                    title: "Seasonal flavours, timeless hospitality",
                    subtitle:
                        "Wood-fired plates, handcrafted beverages, and warm dining in the heart of the city.",
                    buttonText: "Explore Menu",
                    secondaryButtonText: "Book a Table",
                },
                products: {
                    sectionTitle: "Chef's Signature Menu",
                    subtitle: "Prepared fresh to order using locally sourced ingredients.",
                    columns: 3,
                    buttonText: "Order now",
                    items: [
                        {
                            name: "Truffle Mushroom Flatbread",
                            category: "Mains",
                            price: "549",
                            description: "Sourdough crust topped with wild mushrooms and aged parmesan.",
                            image: "",
                            badge: "Chef's Pick",
                            link: "#",
                        },
                        {
                            name: "Smoked Paneer Bowl",
                            category: "Bowls",
                            price: "429",
                            description: "Chargrilled cottage cheese with herbed rice and roasted peppers.",
                            image: "",
                            badge: "Bestseller",
                            link: "#",
                        },
                    ],
                },
                about: {
                    eyebrow: "Our Kitchen",
                    heading: "From local farms to your table",
                    description:
                        "Every sauce, bread, and spice blend is prepared in-house each morning by our culinary team.",
                },
                testimonials: {
                    layout: "grid",
                    items: [
                        {
                            quote: "Best weekend brunch spot in town—warm service and unforgettable flavours.",
                            author: "Vikram Desai",
                            role: "Food Critic",
                        },
                    ],
                },
                footer: {
                    description: "Open daily from 11:00 AM to 11:30 PM.",
                    email: "reservations@saffronbistro.example",
                },
                sectionsOrder: [
                    { id: "navbar", label: "Navbar" },
                    { id: "hero", label: "Hero" },
                    { id: "products", label: "Menu" },
                    { id: "about", label: "Our Kitchen" },
                    { id: "testimonials", label: "Reviews" },
                    { id: "footer", label: "Footer" },
                ],
                customSections: {},
                seo: {
                    title: "Saffron Bistro — Restaurant & Menu",
                    description: "Order signature dishes or reserve a table online.",
                },
            };
            return { ...base, pages: buildHomePages(base) };
        })(),
    },
    {
        name: "Electronics Store",
        slug: "electronics-store",
        category: "Electronics",
        description:
            "High-tech product storefront built for gadget brands, audio gear, smart accessories, and consumer electronics.",
        thumbnail:
            "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80",
        previewUrl: "/templates/electronics-store/preview",
        features: [
            "Specs-focused product cards",
            "Dark-contrast modern hero showcase",
            "Warranty & support highlight blocks",
            "Category filtering ready",
        ],
        price: 99900,
        currency: "INR",
        isFree: false,
        isPublished: true,
        isActive: true,
        version: "1.0.0",
        templateConfig: (() => {
            const base = {
                theme: { brand: "indigo", font: "inter", pageBackground: "white" },
                navbar: {
                    logoName: "VoltGear",
                    logoColor: "indigo",
                    enableSearch: true,
                    enableCartBadge: true,
                    navLinks: [
                        { name: "Home", href: "#top" },
                        { name: "Gadgets", href: "#products", badge: "Hot" },
                        { name: "Warranty", href: "#about" },
                        { name: "Reviews", href: "#testimonials" },
                    ],
                },
                hero: {
                    variant: "product-showcase",
                    eyebrow: "Next-Gen Audio & Smart Gear",
                    title: "Precision engineering for daily performance",
                    subtitle:
                        "Flagship wireless audio, GaN chargers, and smart desk essentials backed by a 1-year warranty.",
                    buttonText: "Shop Devices",
                    secondaryButtonText: "Compare Specs",
                },
                products: {
                    sectionTitle: "Trending Tech",
                    subtitle: "Engineered for speed, clarity, and battery endurance.",
                    columns: 4,
                    buttonText: "Buy now",
                    items: [
                        {
                            name: "ANC Studio Headphones",
                            category: "Audio",
                            price: "4999",
                            description: "40-hour battery life with hybrid active noise cancellation.",
                            image: "",
                            badge: "Flagship",
                            link: "#",
                        },
                        {
                            name: "65W GaN Fast Charger",
                            category: "Power",
                            price: "2199",
                            description: "Compact dual USB-C PD charger for laptops and phones.",
                            image: "",
                            badge: "Bestseller",
                            link: "#",
                        },
                    ],
                },
                about: {
                    eyebrow: "Built for Reliability",
                    heading: "1-Year Replacement Warranty",
                    description:
                        "Every VoltGear device undergoes 24-point quality testing and ships with express pan-India warranty support.",
                },
                testimonials: {
                    layout: "grid",
                    items: [
                        {
                            quote: "Sound clarity rivals headphones twice the price.",
                            author: "Siddharth Nair",
                            role: "Tech Reviewer",
                        },
                    ],
                },
                footer: {
                    description: "Smart electronics and accessories designed in India.",
                    email: "care@voltgear.example",
                },
                sectionsOrder: [
                    { id: "navbar", label: "Navbar" },
                    { id: "hero", label: "Hero" },
                    { id: "products", label: "Products" },
                    { id: "about", label: "About" },
                    { id: "testimonials", label: "Reviews" },
                    { id: "footer", label: "Footer" },
                ],
                customSections: {},
                seo: {
                    title: "VoltGear — Electronics & Smart Gadgets",
                    description: "Shop wireless audio, chargers, and accessories.",
                },
            };
            return { ...base, pages: buildHomePages(base) };
        })(),
    },
];

/**
 * Idempotently seed the Phase 1 template catalog into MongoDB.
 */
const seedDefaultTemplates = async ({ force = false } = {}) => {
    const results = [];

    for (const tpl of DEFAULT_TEMPLATES) {
        if (force) {
            const doc = await Template.findOneAndUpdate(
                { slug: tpl.slug },
                { $set: tpl },
                { upsert: true, new: true, runValidators: true }
            );
            results.push(doc);
        } else {
            const doc = await Template.findOneAndUpdate(
                { slug: tpl.slug },
                { $setOnInsert: tpl },
                { upsert: true, new: true, runValidators: true }
            );
            results.push(doc);
        }
    }

    return results;
};

module.exports = {
    DEFAULT_TEMPLATES,
    seedDefaultTemplates,
};
