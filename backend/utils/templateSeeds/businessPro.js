// utils/templateSeeds/businessPro.js
//
// Business Pro multi-page marketplace template seed.

const { buildPage, buildMultiPageConfig, coreSection } = require("./helpers");

const corporateEngagements = {
    eyebrow: "Advisory Practice",
    sectionTitle: "Structured Growth & Revenue Programs",
    subtitle: "Clear deliverables, weekly steering committees, and fixed quarterly pricing.",
    columns: 3,
    cardStyle: "border",
    imageRatio: "landscape",
    buttonText: "Scope Engagement",
    items: [
        {
            name: "Revenue Operations Diagnostic",
            category: "4-Week Audit",
            price: "₹45,000",
            status: "active",
            badge: "Core",
            image: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=600&q=80",
            link: "/services",
        },
        {
            name: "GTM Expansion Blueprint",
            category: "Quarterly Retainer",
            price: "₹85,000",
            status: "active",
            badge: "Enterprise",
            image: "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=600&q=80",
            link: "/services",
        },
        {
            name: "Leadership Enablement Workshop",
            category: "2-Day Intensive",
            price: "₹35,000",
            status: "active",
            badge: "",
            image: "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=600&q=80",
            link: "/services",
        },
    ],
};

const businessPro = {
    name: "Business Pro",
    slug: "business-pro",
    category: "Corporate",
    description:
        "Executive consulting website with underline corporate nav, split hero, services directory, leadership team & discovery call booking.",
    thumbnail:
        "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=80",
    previewUrl: "/templates/business-pro/preview",
    features: [
        "Structured corporate navbar with underlined active cues",
        "Split executive hero + structured advisory services page",
        "Leadership team & partner metrics showcase",
        "Enterprise retainer pricing & discovery form",
    ],
    price: 0,
    currency: "INR",
    isFree: true,
    isPublished: true,
    isActive: true,
    version: "2.0.0",
    templateConfig: buildMultiPageConfig({
        theme: { brand: "blue", font: "inter", pageBackground: "white" },
        navbar: {
            logoName: "Vanguard Advisory",
            logoColor: "blue",
            borderColor: "blue",
            backgroundColor: "white",
            navPosition: "start",
            enableUnderlineAnimation: true,
            enableSearch: false,
            enableCartBadge: false,
            loginText: "Client Portal",
            signUpBackgroundColor: "blue",
            signUpText: "Book Call",
            signUpLink: "/contact",
            navLinks: [
                { name: "Home", href: "/" },
                { name: "Services", href: "/services" },
                { name: "Leadership", href: "/about" },
                { name: "Contact", href: "/contact" },
            ],
        },
        footer: {
            logoName: "Vanguard Advisory",
            backgroundColor: "slate",
            description: "B2B strategy, financial modeling, and operational transformation.",
            linksHeading: "Practice",
            links: [
                { name: "Overview", href: "/" },
                { name: "Advisory Programs", href: "/services" },
                { name: "Leadership", href: "/about" },
                { name: "Consultation", href: "/contact" },
            ],
            contactHeading: "Office",
            email: "partners@vanguardadvisory.example",
            phone: "+91 22 6120 4400",
            address: "BKC Tower 3, Mumbai",
        },
        pages: [
            buildPage({
                id: "home",
                name: "Home",
                slug: "/",
                isHomePage: true,
                sections: [
                    coreSection("navbar", "Navbar"),
                    coreSection("hero", "Executive Hero"),
                    coreSection("logos-1", "Enterprise Clients", "logos"),
                    coreSection("features-1", "Core Practices", "features"),
                    coreSection("products", "Advisory Programs"),
                    coreSection("about", "About Vanguard"),
                    coreSection("cta-1", "Consultation CTA", "cta"),
                    coreSection("footer", "Footer"),
                ],
                content: {
                    hero: {
                        variant: "split",
                        eyebrow: "Strategy · Operations · Revenue",
                        title: "Execution-first advisory built for scaling enterprises",
                        subtitle:
                            "We embed with executive teams to streamline unit economics, GTM ops, and capital planning.",
                        heroImg: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80",
                        buttonText: "Explore Programs",
                        buttonLink: "/services",
                        secondaryButtonText: "Book Executive Call",
                        secondaryButtonLink: "/contact",
                    },
                    products: corporateEngagements,
                    about: {
                        eyebrow: "About Vanguard",
                        heading: "Senior operators who stay through execution",
                        layout: "image-right",
                        image: "https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=800&q=80",
                        description:
                            "Our partners work alongside your finance, sales, and engineering leads until measurable metrics move.",
                        stats: [
                            { value: "₹240Cr+", label: "Revenue Advised" },
                            { value: "12", label: "Industries" },
                            { value: "98%", label: "Renewal Rate" },
                        ],
                        buttonText: "Meet Leadership",
                        buttonLink: "/about",
                        background: "gray",
                    },
                },
                custom: {
                    "logos-1": {
                        type: "logos",
                        eyebrow: "Trusted Across 12 Sectors",
                        background: "gray",
                        spacing: "compact",
                        items: [
                            { name: "Meridian Logistics" },
                            { name: "Aether Cloud" },
                            { name: "Indus Bio" },
                            { name: "Vertex Pay" },
                        ],
                    },
                    "features-1": {
                        type: "features",
                        eyebrow: "Core Practice",
                        heading: "Measurable value in 90-day sprints",
                        background: "white",
                        columns: 3,
                        items: [
                            { icon: "chart", title: "Financial Modeling", description: "Board-grade forecasting, cohort unit economics & cash discipline." },
                            { icon: "bolt", title: "RevOps Alignment", description: "Unify CRM, pricing tiers & enterprise sales compensation." },
                            { icon: "shield", title: "Risk & Compliance", description: "SOC2 & statutory readiness ahead of institutional rounds." },
                        ],
                    },
                    "cta-1": {
                        type: "cta",
                        heading: "Book a 30-minute Partner Strategy Call",
                        subtitle: "Discuss quarterly priorities and receive an action plan before committing.",
                        buttonText: "Schedule Partner Call",
                        buttonLink: "/contact",
                        style: "brand",
                    },
                },
                seo: { title: "Vanguard Advisory — Enterprise Growth Consulting" },
            }),
            buildPage({
                id: "services",
                name: "Services",
                slug: "/services",
                sections: [
                    coreSection("navbar", "Navbar"),
                    coreSection("hero", "Services Banner"),
                    coreSection("products", "Advisory Programs"),
                    coreSection("pricing-1", "Engagement Tiers", "pricing"),
                    coreSection("footer", "Footer"),
                ],
                content: {
                    hero: {
                        variant: "centered",
                        eyebrow: "Advisory Offerings",
                        title: "Fixed-scope diagnostics & embedded retainers",
                        subtitle: "Predictable executive support without bloated slide decks.",
                        buttonText: "Request Proposal",
                        buttonLink: "/contact",
                    },
                    products: corporateEngagements,
                },
                custom: {
                    "pricing-1": {
                        type: "pricing",
                        eyebrow: "Retainer Models",
                        heading: "Structured corporate plans",
                        background: "gray",
                        plans: [
                            {
                                name: "Diagnostic Sprint",
                                price: "₹45,000",
                                period: "/ 4 weeks",
                                features: "Full P&L & funnel review\nBoard-ready KPI dashboard\n90-day execution roadmap",
                                buttonText: "Select Diagnostic",
                                buttonLink: "/contact",
                            },
                            {
                                name: "Growth Partner",
                                badge: "Most Popular",
                                highlighted: true,
                                price: "₹85,000",
                                period: "/ quarter",
                                features: "Weekly partner reviews\nGTM & pricing optimization\nDedicated RevOps analyst",
                                buttonText: "Book Growth Partner",
                                buttonLink: "/contact",
                            },
                        ],
                    },
                },
                seo: { title: "Services — Vanguard Advisory" },
            }),
            buildPage({
                id: "about",
                name: "Leadership",
                slug: "/about",
                sections: [
                    coreSection("navbar", "Navbar"),
                    coreSection("about", "Firm Overview"),
                    coreSection("team-1", "Managing Partners", "team"),
                    coreSection("footer", "Footer"),
                ],
                content: {
                    about: {
                        eyebrow: "Our Practice",
                        heading: "Former CFOs & COOs turned hands-on advisors",
                        layout: "image-left",
                        image: "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=800&q=80",
                        description: "Founded in Mumbai by operators who scaled multiple B2B platforms past ₹500Cr ARR.",
                        background: "white",
                    },
                },
                custom: {
                    "team-1": {
                        type: "team",
                        eyebrow: "Partners",
                        heading: "Meet the Managing Partners",
                        background: "gray",
                        columns: 3,
                        items: [
                            { name: "Rajiv Malhotra", role: "Managing Partner · Finance", bio: "18 yrs leading institutional fundraising and SaaS unit economics." },
                            { name: "Anjali Nair", role: "Partner · GTM & RevOps", bio: "Built enterprise sales orgs across India, MENA, and APAC." },
                            { name: "Devrat Kulkarni", role: "Partner · Technology", bio: "Advises engineering orgs on platform reliability and security." },
                        ],
                    },
                },
                seo: { title: "Leadership — Vanguard Advisory" },
            }),
            buildPage({
                id: "contact",
                name: "Contact",
                slug: "/contact",
                sections: [
                    coreSection("navbar", "Navbar"),
                    coreSection("hero", "Consultation Header"),
                    coreSection("form-1", "Inquiry Form", "form"),
                    coreSection("footer", "Footer"),
                ],
                content: {
                    hero: {
                        variant: "centered",
                        eyebrow: "Partner Desk",
                        title: "Schedule an executive strategy conversation",
                        subtitle: "Confidential NDA covered upon request.",
                    },
                },
                custom: {
                    "form-1": {
                        type: "form",
                        eyebrow: "Confidential Brief",
                        heading: "Book a Strategy Call",
                        showPhone: true,
                        buttonText: "Request Partner Call",
                        successMessage: "Received! A managing partner will reply within 1 business day.",
                        background: "gray",
                    },
                },
                seo: { title: "Contact — Vanguard Advisory" },
            }),
        ],
    }),
};

module.exports = {
    businessPro,
};
