// src/features/templates/definitions/business-pro/defaults/pageConfig.js

export const businessProProducts = {
    eyebrow: "Advisory Practice",
    sectionTitle: "Structured Growth & Revenue Programs",
    subtitle:
        "Clear deliverables, weekly executive steering committees, and fixed quarterly pricing.",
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

export const businessProPages = [
    {
        id: "home",
        name: "Home",
        slug: "/",
        isHomePage: true,
        isPublished: true,
        sections: [
            { id: "navbar", label: "Navbar" },
            { id: "hero", label: "Executive Hero" },
            { id: "logos-1", label: "Enterprise Clients", type: "logos" },
            { id: "features-1", label: "Core Practices", type: "features" },
            { id: "products", label: "Advisory Programs" },
            { id: "about", label: "About Vanguard" },
            { id: "testimonials", label: "Client Impact" },
            { id: "cta-1", label: "Consultation CTA", type: "cta" },
            { id: "footer", label: "Footer" },
        ],
        content: {
            hero: {
                variant: "split",
                eyebrow: "Strategy · Operations · Revenue",
                title: "Execution-first advisory built for scaling enterprises",
                subtitle:
                    "We embed with executive teams to streamline unit economics, GTM operations, and capital planning.",
                heroImg:
                    "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80",
                buttonText: "Explore Programs",
                buttonLink: "/services",
                secondaryButtonText: "Book Executive Call",
                secondaryButtonLink: "/contact",
            },
            products: businessProProducts,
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
            testimonials: {
                eyebrow: "Executive Endorsements",
                heading: "Trusted by Series A to Pre-IPO founders",
                layout: "cards",
                items: [
                    {
                        name: "Siddharth Kulkarni",
                        role: "CEO, Meridian Logistics",
                        rating: 5,
                        review: "Vanguard rebuilt our quarterly forecasting model and cut sales cycle slippage by 28% in two quarters.",
                    },
                    {
                        name: "Priya Nambiar",
                        role: "COO, Aether Cloud",
                        rating: 5,
                        review: "No bloated slide decks—their partners worked right inside our RevOps and finance cadence every week.",
                    },
                    {
                        name: "Arjun Singhal",
                        role: "VP Finance, Vertex Pay",
                        rating: 5,
                        review: "Prepared our Series B institutional data room cleanly ahead of schedule.",
                    },
                ],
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
                    {
                        icon: "chart",
                        title: "Financial Modeling",
                        description: "Board-grade forecasting, cohort unit economics & cash discipline.",
                    },
                    {
                        icon: "bolt",
                        title: "RevOps Alignment",
                        description: "Unify CRM, pricing tiers & enterprise sales compensation.",
                    },
                    {
                        icon: "shield",
                        title: "Risk & Compliance",
                        description: "SOC2 & statutory readiness ahead of institutional rounds.",
                    },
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
    },
    {
        id: "services",
        name: "Services",
        slug: "/services",
        isHomePage: false,
        isPublished: true,
        sections: [
            { id: "navbar", label: "Navbar" },
            { id: "hero", label: "Services Hero" },
            { id: "products", label: "Advisory Programs" },
            { id: "features-1", label: "Delivery Methodology", type: "features" },
            { id: "footer", label: "Footer" },
        ],
        content: {
            hero: {
                variant: "centered",
                eyebrow: "Advisory Offerings",
                title: "Fixed-scope diagnostics & embedded quarterly retainers",
                subtitle: "Predictable executive support built for speed and accountability.",
                buttonText: "See Pricing",
                buttonLink: "/pricing",
            },
            products: businessProProducts,
        },
        custom: {
            "features-1": {
                type: "features",
                eyebrow: "How We Deliver",
                heading: "Structured milestones every Friday",
                background: "gray",
                columns: 3,
                items: [
                    {
                        icon: "chart",
                        title: "Week 1–2 Audit",
                        description: "Clean P&L, funnel conversion, and unit margin diagnostic.",
                    },
                    {
                        icon: "bolt",
                        title: "Week 3–6 Execution",
                        description: "Playbook deployment with sales, finance, and ops leads.",
                    },
                    {
                        icon: "shield",
                        title: "Board Handover",
                        description: "Automated KPI dashboards and team enablement docs.",
                    },
                ],
            },
        },
        seo: { title: "Services — Vanguard Advisory" },
    },
    {
        id: "about",
        name: "About",
        slug: "/about",
        isHomePage: false,
        isPublished: true,
        sections: [
            { id: "navbar", label: "Navbar" },
            { id: "about", label: "Firm Overview" },
            { id: "team-1", label: "Managing Partners", type: "team" },
            { id: "footer", label: "Footer" },
        ],
        content: {
            about: {
                eyebrow: "Our Practice",
                heading: "Former CFOs & COOs turned hands-on operators",
                layout: "image-left",
                image: "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=800&q=80",
                description:
                    "Founded in Mumbai by seasoned executives who scaled multiple B2B platforms past ₹500Cr ARR.",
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
                    {
                        name: "Rajiv Malhotra",
                        role: "Managing Partner · Finance",
                        bio: "18 yrs leading institutional fundraising and SaaS unit economics.",
                    },
                    {
                        name: "Anjali Nair",
                        role: "Partner · GTM & RevOps",
                        bio: "Built enterprise sales orgs across India, MENA, and APAC.",
                    },
                    {
                        name: "Devrat Kulkarni",
                        role: "Partner · Technology",
                        bio: "Advises engineering orgs on platform reliability and security.",
                    },
                ],
            },
        },
        seo: { title: "About — Vanguard Advisory" },
    },
    {
        id: "pricing",
        name: "Pricing",
        slug: "/pricing",
        isHomePage: false,
        isPublished: true,
        sections: [
            { id: "navbar", label: "Navbar" },
            { id: "hero", label: "Pricing Header" },
            { id: "pricing-1", label: "Engagement Tiers", type: "pricing" },
            { id: "faq-1", label: "Commercial FAQ", type: "faq" },
            { id: "footer", label: "Footer" },
        ],
        content: {
            hero: {
                variant: "centered",
                eyebrow: "Transparent Retainers",
                title: "Simple quarterly pricing with zero hidden fees",
                subtitle: "Start with a fixed-scope 4-week diagnostic or retain an embedded partner.",
                buttonText: "Book Strategy Call",
                buttonLink: "/contact",
            },
        },
        custom: {
            "pricing-1": {
                type: "pricing",
                eyebrow: "Engagement Models",
                heading: "Structured Corporate Plans",
                background: "gray",
                plans: [
                    {
                        name: "Diagnostic Sprint",
                        price: "₹45,000",
                        period: "/ 4 weeks",
                        description: "Rapid unit-economics & funnel audit.",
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
                        description: "Embedded weekly executive partner.",
                        features: "Weekly partner reviews\nGTM & pricing optimization\nDedicated RevOps analyst",
                        buttonText: "Book Growth Partner",
                        buttonLink: "/contact",
                    },
                    {
                        name: "Enterprise Transformation",
                        price: "₹1,65,000",
                        period: "/ quarter",
                        description: "Multi-department scale & M&A prep.",
                        features: "Dedicated 3-partner pod\nBoard & investor deck advisory\nCustom ERP & BI modeling",
                        buttonText: "Contact Desk",
                        buttonLink: "/contact",
                    },
                ],
            },
            "faq-1": {
                type: "faq",
                eyebrow: "Procurement FAQ",
                heading: "Billing, NDAs & Onboarding",
                background: "white",
                items: [
                    {
                        question: "Do you sign mutual NDAs before discovery?",
                        answer: "Yes, standard mutual NDA is issued prior to reviewing any financial or CRM metrics.",
                    },
                    {
                        question: "Are GST tax invoices provided?",
                        answer: "Yes, compliant GST invoices with SAC 998311 advisory codes are issued for every engagement.",
                    },
                ],
            },
        },
        seo: { title: "Pricing — Vanguard Advisory" },
    },
    {
        id: "contact",
        name: "Contact",
        slug: "/contact",
        isHomePage: false,
        isPublished: true,
        sections: [
            { id: "navbar", label: "Navbar" },
            { id: "hero", label: "Consultation Header" },
            { id: "form-1", label: "Inquiry Form", type: "form" },
            { id: "footer", label: "Footer" },
        ],
        content: {
            hero: {
                variant: "centered",
                eyebrow: "Partner Desk",
                title: "Schedule an executive strategy conversation",
                subtitle: "Confidential NDA covered upon request. Replies within 1 business day.",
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
    },
];
