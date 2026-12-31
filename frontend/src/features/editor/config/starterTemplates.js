//Editor/starterTemplates.js

import { makeCustomSection } from "./customSectionsConfig";
import { CORE_SECTIONS } from "./storeConfig";

const coreLabel = (id) => CORE_SECTIONS.find((s) => s.id === id)?.label || id;

// turns { order: ["navbar", "faq-1", ...], custom: { "faq-1": {...} } } into saved-document form
function toDoc({ order, custom = {}, labels = {}, ...sections }) {
    const customSections = {};
    for (const [id, cfg] of Object.entries(custom)) customSections[id] = cfg;

    return {
        ...sections,
        sectionsOrder: order.map((id) => ({
            id,
            label: labels[id] || coreLabel(id),
            ...(customSections[id] ? { type: customSections[id].type } : {}),
        })),
        customSections,
    };
}

const buildModernStore = () =>
    toDoc({
        theme: { brand: "orange", font: "inter", pageBackground: "white" },
        navbar: {
            logoName: "Modern Store",
            logoColor: "orange",
            enableSearch: true,
            enableCartBadge: true,
            navLinks: [
                { name: "Home", href: "#top", badge: "", children: [] },
                { name: "Shop", href: "#products", badge: "New", children: [] },
                { name: "About", href: "#about", badge: "", children: [] },
                { name: "Reviews", href: "#testimonials", badge: "", children: [] },
            ],
        },
        hero: {
            variant: "ecommerce",
            eyebrow: "New season · curated essentials",
            title: "Everyday goods crafted to last",
            subtitle:
                "Discover minimalist homeware, carry essentials, and wardrobe staples delivered across India.",
            buttonText: "Shop collection",
            secondaryButtonText: "Our story",
            tiles: [
                {
                    name: "Everyday Backpack",
                    price: "₹1,999",
                    tag: "Popular",
                    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=500&q=80",
                },
                {
                    name: "Ceramic Mug Set",
                    price: "₹899",
                    tag: "New",
                    image: "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=500&q=80",
                },
                {
                    name: "Linen Overshirt",
                    price: "₹2,499",
                    tag: "",
                    image: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=500&q=80",
                },
                {
                    name: "Minimal Desk Lamp",
                    price: "₹1,699",
                    tag: "-15%",
                    image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=500&q=80",
                },
            ],
        },
        products: {
            sectionTitle: "Featured Products",
            subtitle: "Customer favorites picked for craftsmanship and everyday utility.",
            columns: 4,
            imageRatio: "square",
            buttonText: "Add to cart",
            items: [
                {
                    name: "Everyday Backpack",
                    category: "Carry",
                    price: "₹1,999",
                    status: "active",
                    badge: "Bestseller",
                    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=600&q=80",
                    link: "#",
                },
                {
                    name: "Stoneware Mug Duo",
                    category: "Home",
                    price: "₹899",
                    status: "active",
                    badge: "New",
                    image: "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=600&q=80",
                    link: "#",
                },
                {
                    name: "Pure Linen Overshirt",
                    category: "Apparel",
                    price: "₹2,499",
                    status: "active",
                    badge: "",
                    image: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=600&q=80",
                    link: "#",
                },
                {
                    name: "Nordic Desk Lamp",
                    category: "Lighting",
                    price: "₹1,699",
                    status: "active",
                    badge: "-15%",
                    image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=600&q=80",
                    link: "#",
                },
            ],
        },
        about: {
            eyebrow: "Our Story",
            heading: "Designed for thoughtful modern living",
            layout: "image-right",
            description:
                "We partner directly with independent workshops to create durable, timeless essentials without retail markups.",
            features: [
                { text: "Ethically sourced natural materials" },
                { text: "Pan-India express shipping in 48 hours" },
                { text: "Hassle-free 14-day returns" },
            ],
            background: "gray",
        },
        testimonials: {
            layout: "cards",
            background: "white",
            items: [
                {
                    quote: "Clean packaging and the backpack material feels genuinely built to last.",
                    author: "Ananya R.",
                    role: "Verified Buyer · Bengaluru",
                },
                {
                    quote: "Ordered the mug duo and desk lamp—arrived in two days, zero plastic waste.",
                    author: "Kabir Verma",
                    role: "Architect · Mumbai",
                },
            ],
        },
        footer: {
            description: "Minimal everyday essentials delivered straight to your doorstep.",
            email: "support@modernstore.example",
        },
        order: ["navbar", "hero", "features-1", "products", "about", "testimonials", "cta-1", "footer"],
        labels: { "features-1": "Store Perks", "cta-1": "Newsletter CTA" },
        custom: {
            "features-1": makeCustomSection("features", {
                heading: "Why customers shop with us",
                subtitle: "Built for seamless online shopping.",
                background: "gray",
                items: [
                    { icon: "truck", title: "Free shipping ₹999+", description: "Tracked delivery to over 19,000 pin codes." },
                    { icon: "shield", title: "Secure payments", description: "UPI, cards, and netbanking protected end to end." },
                    { icon: "heart", title: "30-day warranty", description: "Easy replacements if anything arrives damaged." },
                ],
            }),
            "cta-1": makeCustomSection("cta", {
                heading: "Unlock 10% off your first order",
                subtitle: "Subscribe for early access to limited-batch releases.",
                buttonText: "Shop New Drops",
                buttonLink: "#products",
                style: "dark",
            }),
        },
    });

const buildCreativeAgency = () =>
    toDoc({
        theme: { brand: "indigo", font: "montserrat", pageBackground: "white" },
        navbar: {
            logoName: "Kinetix Studio",
            logoColor: "indigo",
            enableSearch: false,
            enableCartBadge: false,
            showLoginButton: false,
            signUpText: "Start a Project",
            signUpLink: "#cta-1",
            navLinks: [
                { name: "Work", href: "#products", badge: "", children: [] },
                { name: "Services", href: "#features-1", badge: "", children: [] },
                { name: "Studio", href: "#about", badge: "", children: [] },
                { name: "Reel", href: "#gallery-1", badge: "", children: [] },
            ],
        },
        hero: {
            variant: "banner",
            eyebrow: "Independent Brand & Product Studio",
            title: "We craft bold digital experiences that move brands forward",
            subtitle:
                "Strategy, visual identity, web engineering, and interactive storytelling for high-growth teams.",
            buttonText: "Explore Case Studies",
            buttonLink: "#products",
            secondaryButtonText: "Book Discovery Call",
            secondaryButtonLink: "#cta-1",
            bgImage: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1400&q=80",
            overlay: 75,
            stats: [
                { value: "120+", label: "Launches" },
                { value: "14", label: "Design Awards" },
                { value: "96%", label: "Client Retention" },
            ],
        },
        products: {
            eyebrow: "Selected Case Studies",
            sectionTitle: "Recent Brand & Web Launches",
            subtitle: "Digital flagship products crafted from concept to production.",
            columns: 3,
            imageRatio: "landscape",
            buttonText: "View Case Study",
            items: [
                {
                    name: "Pulse FinTech Rebrand",
                    category: "Identity & Web",
                    price: "2026",
                    status: "active",
                    badge: "Featured",
                    image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=700&q=80",
                    link: "#",
                },
                {
                    name: "Aura Audio Launch",
                    category: "3D & Commerce",
                    price: "2026",
                    status: "active",
                    badge: "Award Winner",
                    image: "https://images.unsplash.com/photo-1558655146-d09347e92766?auto=format&fit=crop&w=700&q=80",
                    link: "#",
                },
                {
                    name: "Nomad Travel Platform",
                    category: "Product UX",
                    price: "2025",
                    status: "active",
                    badge: "",
                    image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=700&q=80",
                    link: "#",
                },
            ],
        },
        about: {
            eyebrow: "Our Ethos",
            heading: "Small senior team. Uncompromising craft.",
            layout: "image-left",
            description:
                "We partner directly with founders and CMOs in focused 6-week sprints to turn complex ideas into standout brand systems and fast web experiences.",
            stats: [
                { value: "9 yrs", label: "Studio History" },
                { value: "40+", label: "Global Clients" },
                { value: "6 wks", label: "Avg. Sprint" },
            ],
            background: "gray",
        },
        testimonials: {
            layout: "quotes",
            background: "white",
            items: [
                {
                    quote: "Kinetix rebuilt our entire brand and doubled conversion rates within 30 days of launch.",
                    author: "Nikhil Joshi",
                    role: "Co-founder, PulsePay",
                },
            ],
        },
        footer: {
            backgroundColor: "slate",
            description: "Design, engineering, and brand strategy out of Bengaluru & London.",
            email: "hello@kinetix.studio",
        },
        order: ["navbar", "hero", "features-1", "products", "gallery-1", "about", "testimonials", "cta-1", "footer"],
        labels: { products: "Case Studies", "features-1": "Capabilities", "gallery-1": "Studio Reel", "cta-1": "Project CTA" },
        custom: {
            "features-1": makeCustomSection("features", {
                eyebrow: "Capabilities",
                heading: "Built across strategy, brand, and code",
                subtitle: "End-to-end execution under one roof.",
                background: "gray",
                items: [
                    { icon: "sparkles", title: "Brand Identity", description: "Logo systems, art direction, and typography tailored to stand out." },
                    { icon: "bolt", title: "Web Engineering", description: "Blazing-fast React & commerce experiences built to convert." },
                    { icon: "puzzle", title: "Design Systems", description: "Scalable component libraries for fast-moving product teams." },
                ],
            }),
            "gallery-1": makeCustomSection("gallery", {
                eyebrow: "Inside the Studio",
                heading: "Visual Snapshots",
                subtitle: "Campaign frames and workspace highlights.",
                columns: 3,
                ratio: "landscape",
                background: "white",
                items: [
                    { image: "https://images.unsplash.com/photo-1542744094-3a31f272c490?auto=format&fit=crop&w=600&q=80", caption: "Design Sprint Session" },
                    { image: "https://images.unsplash.com/photo-1559028012-481c04fa702d?auto=format&fit=crop&w=600&q=80", caption: "Mobile System Architecture" },
                    { image: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=600&q=80", caption: "Creative Direction" },
                ],
            }),
            "cta-1": makeCustomSection("cta", {
                heading: "Have an ambitious launch coming up?",
                subtitle: "Book a 30-minute discovery session with our creative directors.",
                buttonText: "Schedule Discovery Call",
                style: "brand",
            }),
        },
    });

const buildHealthCare = () =>
    toDoc({
        theme: { brand: "teal", font: "inter", pageBackground: "white" },
        navbar: {
            logoName: "CareMed Clinic",
            logoColor: "teal",
            enableSearch: false,
            enableCartBadge: false,
            showLoginButton: false,
            signUpText: "Book Visit",
            signUpLink: "#cta-1",
            navLinks: [
                { name: "Specialties", href: "#features-1", badge: "", children: [] },
                { name: "Packages", href: "#products", badge: "", children: [] },
                { name: "Doctors", href: "#about", badge: "", children: [] },
                { name: "FAQ", href: "#faq-1", badge: "", children: [] },
            ],
        },
        hero: {
            variant: "centered",
            eyebrow: "NABH Accredited Multi-Specialty Care",
            title: "Compassionate healthcare built around your family",
            subtitle:
                "Same-day specialist consultations, preventive full-body diagnostics, and 24/7 digital care records.",
            buttonText: "Book Consultation",
            buttonLink: "#cta-1",
            secondaryButtonText: "Explore Checkups",
            secondaryButtonLink: "#products",
            bullets: [
                { text: "Same-day lab reports" },
                { text: "35+ specialist doctors" },
                { text: "Video & in-clinic visits" },
            ],
        },
        products: {
            eyebrow: "Preventive Health",
            sectionTitle: "Health Checkup & Care Packages",
            subtitle: "Transparent clinical packages with home sample collection included.",
            columns: 3,
            imageRatio: "landscape",
            buttonText: "Book Package",
            items: [
                {
                    name: "Comprehensive Wellness Panel",
                    category: "Diagnostics · 72 Tests",
                    price: "₹1,499",
                    status: "active",
                    badge: "Recommended",
                    image: "https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=600&q=80",
                    link: "#cta-1",
                },
                {
                    name: "Cardiac & Diabetes Screening",
                    category: "Cardiology",
                    price: "₹2,299",
                    status: "active",
                    badge: "Popular",
                    image: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=600&q=80",
                    link: "#cta-1",
                },
                {
                    name: "Specialist Teleconsultation",
                    category: "Video Visit · 30 Min",
                    price: "₹599",
                    status: "active",
                    badge: "Same Day",
                    image: "https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&w=600&q=80",
                    link: "#cta-1",
                },
            ],
        },
        about: {
            eyebrow: "Clinical Excellence",
            heading: "Trusted by over 50,000 families",
            layout: "image-right",
            description:
                "Our multidisciplinary team combines evidence-based diagnostics with warm, unhurried patient consultations in modern clinics.",
            stats: [
                { value: "15+ yrs", label: "Clinical Practice" },
                { value: "50k+", label: "Patients Treated" },
                { value: "4.9★", label: "Patient Rating" },
            ],
            background: "gray",
        },
        testimonials: {
            layout: "cards",
            background: "white",
            items: [
                {
                    quote: "Home blood sample pickup at 7 AM and the doctor reviewed our reports by afternoon.",
                    author: "Sunita Nair",
                    role: "Patient · Kochi",
                },
                {
                    quote: "Cleanest clinic experience with zero waiting room confusion.",
                    author: "Arjun Malhotra",
                    role: "Patient · Pune",
                },
            ],
        },
        footer: {
            description: "Modern primary care, diagnostics, and specialist consultations.",
            email: "appointments@caremed.example",
        },
        order: ["navbar", "hero", "features-1", "products", "about", "testimonials", "faq-1", "cta-1", "footer"],
        labels: { products: "Care Packages", "features-1": "Medical Specialties", "faq-1": "Patient FAQ", "cta-1": "Book Appointment" },
        custom: {
            "features-1": makeCustomSection("features", {
                eyebrow: "Departments",
                heading: "Specialized care under one roof",
                subtitle: "Seamless coordination between doctors, labs, and pharmacy.",
                background: "gray",
                items: [
                    { icon: "heart", title: "Cardiology & Preventive Care", description: "Early screening, ECG, and personalized lifestyle plans." },
                    { icon: "badge", title: "Certified Pathology Lab", description: "Automated precision testing with digital reports within 8 hours." },
                    { icon: "support", title: "24/7 Care Coordinators", description: "Dedicated assistance for appointments and insurance queries." },
                ],
            }),
            "faq-1": makeCustomSection("faq", {
                eyebrow: "Patient Help",
                heading: "Common Patient Questions",
                subtitle: "Clear answers before your visit.",
                background: "gray",
                items: [
                    { question: "Is home sample collection available?", answer: "Yes, free morning phlebotomy visits are included on all checkup packages." },
                    { question: "How fast will I receive digital reports?", answer: "Routine blood work is uploaded within 6–8 hours via encrypted patient link." },
                    { question: "Can I switch to a video follow-up?", answer: "Every in-clinic package includes one complimentary 15-minute video follow-up." },
                ],
            }),
            "cta-1": makeCustomSection("cta", {
                heading: "Need to see a specialist today?",
                subtitle: "Reserve an in-clinic slot or instant video consultation.",
                buttonText: "Book Appointment Now",
                style: "brand",
            }),
        },
    });

const buildRestaurant = () =>
    toDoc({
        theme: { brand: "amber", font: "playfair", pageBackground: "cream" },
        navbar: {
            logoName: "Saffron Bistro",
            logoColor: "amber",
            enableSearch: true,
            enableCartBadge: true,
            navLinks: [
                { name: "Home", href: "#top", badge: "", children: [] },
                { name: "Menu", href: "#products", badge: "Fresh", children: [] },
                { name: "Ambiance", href: "#gallery-1", badge: "", children: [] },
                { name: "Our Kitchen", href: "#about", badge: "", children: [] },
            ],
        },
        hero: {
            variant: "split",
            eyebrow: "Wood-Fired Plates & Craft Beverages",
            title: "Seasonal flavours, timeless hospitality",
            subtitle:
                "Handmade sourdough flatbreads, slow-simmered regional bowls, and evening cocktails served warm.",
            buttonText: "Explore Menu",
            buttonLink: "#products",
            secondaryButtonText: "Book a Table",
            secondaryButtonLink: "#cta-1",
            splitLabel: "Guest Satisfaction",
            splitValue: "4.9 ★",
            splitTrend: "1,400+ reviews",
            splitMetrics: [
                { label: "Daily Covers", value: "240+" },
                { label: "Kitchen Hours", value: "11AM–11PM" },
            ],
        },
        products: {
            eyebrow: "Chef's Picks",
            sectionTitle: "Signature Dishes",
            subtitle: "Prepared fresh to order with organic farm produce.",
            columns: 3,
            imageRatio: "landscape",
            buttonText: "Order now",
            items: [
                {
                    name: "Truffle Mushroom Flatbread",
                    category: "Wood-Fired",
                    price: "₹549",
                    status: "active",
                    badge: "Chef's Pick",
                    image: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=600&q=80",
                    link: "#",
                },
                {
                    name: "Smoked Paneer Harvest Bowl",
                    category: "Signature Bowls",
                    price: "₹429",
                    status: "active",
                    badge: "Bestseller",
                    image: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80",
                    link: "#",
                },
                {
                    name: "Dark Cocoa Espresso Tart",
                    category: "Desserts",
                    price: "₹329",
                    status: "active",
                    badge: "House Made",
                    image: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=600&q=80",
                    link: "#",
                },
            ],
        },
        about: {
            eyebrow: "Our Kitchen",
            heading: "From local farms to your evening table",
            layout: "image-right",
            description:
                "Every spice blend, flatbread dough, and cold-pressed dressing is crafted in-house each morning by our culinary team.",
            background: "white",
        },
        testimonials: {
            layout: "quotes",
            background: "gray",
            items: [
                {
                    quote: "Hands down the best wood-fired menu and relaxed dinner lighting in the neighborhood.",
                    author: "Vikram Desai",
                    role: "Hospitality Columnist",
                },
            ],
        },
        footer: {
            description: "Open daily 11:00 AM – 11:30 PM · Dine-in & Express Delivery.",
            email: "reservations@saffronbistro.example",
        },
        order: ["navbar", "hero", "products", "gallery-1", "about", "testimonials", "cta-1", "footer"],
        labels: { products: "Menu", "gallery-1": "Dining Room", "cta-1": "Reservations" },
        custom: {
            "gallery-1": makeCustomSection("gallery", {
                eyebrow: "Ambiance",
                heading: "Inside Saffron Bistro",
                subtitle: "Warm wood tones, open kitchen theatre, and patio seating.",
                columns: 3,
                ratio: "landscape",
                background: "gray",
                items: [
                    { image: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=600&q=80", caption: "Main Dining Room" },
                    { image: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=600&q=80", caption: "Seasonal Tasting Plates" },
                    { image: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=600&q=80", caption: "Chef's Counter" },
                ],
            }),
            "cta-1": makeCustomSection("cta", {
                heading: "Planning dinner this weekend?",
                subtitle: "Reserve a patio table or book private dining for up to 16 guests.",
                buttonText: "Reserve a Table",
                style: "dark",
            }),
        },
    });

const buildEducation = () =>
    toDoc({
        theme: { brand: "violet", font: "poppins", pageBackground: "white" },
        navbar: {
            logoName: "Apex Academy",
            logoColor: "violet",
            enableSearch: true,
            enableCartBadge: false,
            loginText: "Student Login",
            signUpText: "Join Cohort",
            signUpLink: "#pricing-1",
            navLinks: [
                { name: "Courses", href: "#products", badge: "Live", children: [] },
                { name: "Method", href: "#features-1", badge: "", children: [] },
                { name: "Tuition", href: "#pricing-1", badge: "", children: [] },
                { name: "FAQ", href: "#faq-1", badge: "", children: [] },
            ],
        },
        hero: {
            variant: "gradient",
            gradientPreset: "aurora",
            eyebrow: "Cohort-Based Career Programs",
            title: "Learn modern tech skills with live industry mentors",
            subtitle:
                "Hands-on workshops, real portfolio projects, and 1-on-1 career coaching built for working professionals and graduates.",
            buttonText: "Browse Courses",
            buttonLink: "#products",
            secondaryButtonText: "Compare Plans",
            secondaryButtonLink: "#pricing-1",
        },
        products: {
            eyebrow: "2026 Admissions Open",
            sectionTitle: "Featured Cohort Courses",
            subtitle: "Practical curricula updated quarterly with industry hiring teams.",
            columns: 3,
            imageRatio: "landscape",
            buttonText: "View Syllabus",
            items: [
                {
                    name: "Full-Stack React & Node Bootcamp",
                    category: "Engineering · 12 Weeks",
                    price: "₹14,999",
                    status: "active",
                    badge: "Cohort 14",
                    image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=600&q=80",
                    link: "#pricing-1",
                },
                {
                    name: "Product UI/UX Systems",
                    category: "Design · 8 Weeks",
                    price: "₹11,499",
                    status: "active",
                    badge: "Popular",
                    image: "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=600&q=80",
                    link: "#pricing-1",
                },
                {
                    name: "Applied AI & Data Analytics",
                    category: "Data · 10 Weeks",
                    price: "₹16,999",
                    status: "active",
                    badge: "New",
                    image: "https://images.unsplash.com/photo-1501504905252-473c47e087f8?auto=format&fit=crop&w=600&q=80",
                    link: "#pricing-1",
                },
            ],
        },
        about: {
            eyebrow: "Student Outcomes",
            heading: "Built for real portfolio mastery",
            layout: "image-left",
            description:
                "Skip passive video playlists. Every learner ships weekly production projects reviewed live by senior mentors.",
            stats: [
                { value: "12k+", label: "Alumni" },
                { value: "91%", label: "Completion" },
                { value: "4.8★", label: "Mentor Score" },
            ],
            background: "gray",
        },
        testimonials: {
            layout: "cards",
            background: "white",
            items: [
                {
                    quote: "The weekly live code reviews helped me land my first frontend role in 10 weeks.",
                    author: "Divya Krishnan",
                    role: "Software Engineer",
                },
                {
                    quote: "Clear projects, responsive mentors, and an active peer community.",
                    author: "Pranav Kulkarni",
                    role: "Product Designer",
                },
            ],
        },
        footer: {
            backgroundColor: "slate",
            description: "Practical online cohorts and verified certifications.",
            email: "admissions@apexacademy.example",
        },
        order: ["navbar", "hero", "features-1", "products", "about", "pricing-1", "testimonials", "faq-1", "cta-1", "footer"],
        labels: { products: "Courses", "features-1": "Learning Method", "pricing-1": "Tuition Plans", "faq-1": "Admissions FAQ", "cta-1": "Enroll Banner" },
        custom: {
            "features-1": makeCustomSection("features", {
                eyebrow: "Why Apex Academy",
                heading: "Structured for deep skill mastery",
                subtitle: "Everything included in every cohort.",
                background: "gray",
                items: [
                    { icon: "bolt", title: "Live Weekend Workshops", description: "Interactive sessions with recordings available forever." },
                    { icon: "chat", title: "1:1 Mentor Feedback", description: "Detailed line-by-line reviews on every capstone submission." },
                    { icon: "badge", title: "Verified Certificate", description: "Shareable credential backed by real shipped projects." },
                ],
            }),
            "pricing-1": makeCustomSection("pricing", {
                eyebrow: "Flexible Learning",
                heading: "Choose Your Learning Pass",
                subtitle: "Start self-paced or join a mentor-led live cohort.",
                background: "gray",
                plans: [
                    { name: "Self-Paced", price: "₹2,999", period: "/course", description: "Full HD modules & assignments.", features: "Lifetime video access\nDownloadable templates\nCommunity forum", buttonText: "Start Learning", buttonLink: "#cta-1", highlighted: false, badge: "" },
                    { name: "Live Cohort Pro", price: "₹14,999", period: "/cohort", description: "Weekly live classes + mentor review.", features: "Live mentor workshops\nWeekly project feedback\nMock interviews\nPlacement prep", buttonText: "Join Cohort", buttonLink: "#cta-1", highlighted: true, badge: "Most Popular" },
                    { name: "Team Upskill", price: "₹39,999", period: "/5 seats", description: "Dedicated training for teams.", features: "5 team seats\nCustom capstone project\nProgress reports", buttonText: "Contact Admissions", buttonLink: "#cta-1", highlighted: false, badge: "" },
                ],
            }),
            "faq-1": makeCustomSection("faq", {
                eyebrow: "FAQ",
                heading: "Admissions Questions",
                subtitle: "Before you reserve your seat.",
                background: "gray",
            }),
            "cta-1": makeCustomSection("cta", {
                heading: "Next cohort starts Monday",
                subtitle: "Reserve your seat today or download the full syllabus.",
                buttonText: "Apply Now",
                style: "brand",
            }),
        },
    });

const buildBusinessPro = () =>
    toDoc({
        theme: { brand: "blue", font: "inter", pageBackground: "white" },
        navbar: {
            logoName: "Vanguard Advisory",
            logoColor: "blue",
            enableSearch: false,
            enableCartBadge: false,
            loginText: "Client Portal",
            signUpText: "Book Strategy Call",
            signUpLink: "#cta-1",
            navLinks: [
                { name: "Solutions", href: "#features-1", badge: "", children: [] },
                { name: "Packages", href: "#products", badge: "", children: [] },
                { name: "Retainers", href: "#pricing-1", badge: "", children: [] },
                { name: "About", href: "#about", badge: "", children: [] },
            ],
        },
        hero: {
            variant: "split",
            eyebrow: "Enterprise Consulting & Operations",
            title: "Scale revenue with predictable operational clarity",
            subtitle:
                "We help B2B leadership teams modernize financial workflows, revenue ops, and multi-region expansion.",
            buttonText: "Explore Advisory",
            buttonLink: "#products",
            secondaryButtonText: "View Retainers",
            secondaryButtonLink: "#pricing-1",
            splitLabel: "Client ARR Growth",
            splitValue: "+38%",
            splitTrend: "YoY avg",
            splitBars: "35, 48, 56, 68, 74, 88, 96",
            splitMetrics: [
                { label: "Enterprise Clients", value: "500+" },
                { label: "Uptime & SLA", value: "99.9%" },
            ],
        },
        products: {
            eyebrow: "Fixed-Scope Engagements",
            sectionTitle: "Advisory & Audit Packages",
            subtitle: "Clear deliverables designed for executive decision-makers.",
            columns: 3,
            imageRatio: "landscape",
            buttonText: "Request Brief",
            items: [
                {
                    name: "Revenue Operations Diagnostic",
                    category: "2-Week Audit",
                    price: "₹45,000",
                    status: "active",
                    badge: "Executive Pick",
                    image: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=600&q=80",
                    link: "#cta-1",
                },
                {
                    name: "Go-To-Market Expansion Blueprint",
                    category: "Strategy · 4 Weeks",
                    price: "₹85,000",
                    status: "active",
                    badge: "Popular",
                    image: "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=600&q=80",
                    link: "#cta-1",
                },
                {
                    name: "Leadership Enablement Workshop",
                    category: "Team Training",
                    price: "₹35,000",
                    status: "active",
                    badge: "",
                    image: "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=600&q=80",
                    link: "#cta-1",
                },
            ],
        },
        about: {
            eyebrow: "About Vanguard",
            heading: "Senior operators who stay through execution",
            layout: "image-right",
            description:
                "Unlike slide-deck consultancies, our partners work alongside your finance, sales, and engineering leads until metrics move.",
            stats: [
                { value: "₹240Cr+", label: "Revenue Advised" },
                { value: "12", label: "Industries" },
                { value: "98%", label: "Renewal Rate" },
            ],
            background: "gray",
        },
        testimonials: {
            layout: "cards",
            background: "white",
            items: [
                {
                    quote: "Cut our quarterly closing cycle in half and gave our board crisp unit-economics visibility.",
                    author: "Rajesh Menon",
                    role: "CFO, CloudScale India",
                },
            ],
        },
        footer: {
            backgroundColor: "slate",
            description: "B2B strategy, financial modeling, and transformation advisory.",
            email: "partners@vanguardadvisory.example",
        },
        order: ["navbar", "hero", "features-1", "products", "about", "pricing-1", "testimonials", "cta-1", "footer"],
        labels: { products: "Advisory Services", "features-1": "Solutions", "pricing-1": "Retainer Tiers", "cta-1": "Consultation" },
        custom: {
            "features-1": makeCustomSection("features", {
                eyebrow: "Core Practice Areas",
                heading: "Built for ambitious B2B teams",
                subtitle: "Measurable KPIs across every workstream.",
                background: "gray",
                items: [
                    { icon: "badge", title: "Financial Architecture", description: "Automated unit economics, cash-flow forecasting, and board packs." },
                    { icon: "globe", title: "Market Expansion", description: "Playbooks for regional pricing, compliance, and partner channels." },
                    { icon: "lock", title: "Governance & Risk", description: "Enterprise controls, SOC-ready SOPs, and vendor audits." },
                ],
            }),
            "pricing-1": makeCustomSection("pricing", {
                eyebrow: "Monthly Retainers",
                heading: "Ongoing Executive Partnership",
                subtitle: "Transparent quarterly commitments with senior partner hours.",
                background: "gray",
            }),
            "cta-1": makeCustomSection("cta", {
                heading: "Ready to align your Q3 roadmap?",
                subtitle: "Book an executive briefing with our managing partners.",
                buttonText: "Request Consultation",
                style: "dark",
            }),
        },
    });

const buildRealEstateHub = () =>
    toDoc({
        theme: { brand: "emerald", font: "lora", pageBackground: "cream" },
        navbar: {
            logoName: "Veridian Realty",
            logoColor: "emerald",
            enableSearch: true,
            enableCartBadge: false,
            loginText: "Owner Login",
            signUpText: "Book Viewing",
            signUpLink: "#cta-1",
            navLinks: [
                { name: "Listings", href: "#products", badge: "New", children: [] },
                { name: "Spaces", href: "#gallery-1", badge: "", children: [] },
                { name: "Advisory", href: "#about", badge: "", children: [] },
                { name: "Testimonials", href: "#testimonials", badge: "", children: [] },
            ],
        },
        hero: {
            variant: "slider",
            eyebrow: "Curated Residential & Commercial Spaces",
            title: "Architectural homes in neighborhoods that appreciate",
            subtitle:
                "Verified luxury villas, penthouses, and boutique commercial spaces backed by full legal due diligence.",
            buttonText: "Browse Properties",
            buttonLink: "#products",
            secondaryButtonText: "Schedule Private Tour",
            secondaryButtonLink: "#cta-1",
            sliderHeading: "Featured Neighborhoods",
            places: [
                {
                    tag: "Bengaluru · Indiranagar",
                    title: "The Courtyard Villas",
                    description: "4 BHK sunlit residences with private garden decks and EV charging.",
                    image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80",
                },
                {
                    tag: "Mumbai · Worli Sea Face",
                    title: "Skyline Residences",
                    description: "Panoramic coastal apartments with concierge and wellness club.",
                    image: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80",
                },
                {
                    tag: "Goa · Assagao",
                    title: "Heritage Portuguese Estates",
                    description: "Restored laterite-stone holiday homes set amid tropical groves.",
                    image: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=800&q=80",
                },
            ],
        },
        products: {
            eyebrow: "Verified Portfolio",
            sectionTitle: "Featured Property Listings",
            subtitle: "RERA-verified residences and investment-grade spaces.",
            columns: 3,
            imageRatio: "landscape",
            buttonText: "Request Floor Plan",
            items: [
                {
                    name: "3 BHK Terrace Residence",
                    category: "Indiranagar · 2,450 sq.ft",
                    price: "₹3.4 Cr",
                    status: "active",
                    badge: "Ready to Move",
                    image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=700&q=80",
                    link: "#cta-1",
                },
                {
                    name: "Botanical Villa Estate",
                    category: "Assagao, Goa · 4,100 sq.ft",
                    price: "₹6.2 Cr",
                    status: "active",
                    badge: "Exclusive",
                    image: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=700&q=80",
                    link: "#cta-1",
                },
                {
                    name: "Penthouse Duplex Suite",
                    category: "Bandra West · 3,200 sq.ft",
                    price: "₹8.5 Cr",
                    status: "active",
                    badge: "Sea View",
                    image: "https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=700&q=80",
                    link: "#cta-1",
                },
            ],
        },
        about: {
            eyebrow: "White-Glove Advisory",
            heading: "Transparent property transactions from tour to title",
            layout: "image-right",
            description:
                "Every listing undergoes independent structural inspection, clear-title verification, and transparent price benchmarking before reaching our showcase.",
            background: "white",
        },
        testimonials: {
            layout: "quotes",
            background: "gray",
            items: [
                {
                    quote: "From first private tour to registration, Veridian handled every legal detail effortlessly.",
                    author: "Rhea & Siddharth Rao",
                    role: "Homeowners · Bengaluru",
                },
            ],
        },
        footer: {
            description: "RERA Registered Boutique Real Estate Advisory.",
            email: "concierge@veridianrealty.example",
        },
        order: ["navbar", "hero", "products", "gallery-1", "about", "testimonials", "cta-1", "footer"],
        labels: { products: "Property Listings", "gallery-1": "Architectural Highlights", "cta-1": "Private Tour" },
        custom: {
            "gallery-1": makeCustomSection("gallery", {
                eyebrow: "Interiors",
                heading: "Crafted Living Spaces",
                subtitle: "Natural light, warm timber, and timeless craftsmanship.",
                columns: 3,
                ratio: "landscape",
                background: "gray",
                items: [
                    { image: "https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=600&q=80", caption: "Double-Height Living" },
                    { image: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=600&q=80", caption: "Minimalist Kitchen" },
                    { image: "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=600&q=80", caption: "Private Courtyard" },
                ],
            }),
            "cta-1": makeCustomSection("cta", {
                heading: "Arrange a private property viewing",
                subtitle: "Speak with a senior advisor to receive floor plans and availability.",
                buttonText: "Schedule Private Tour",
                style: "brand",
            }),
        },
    });

const buildPortfolioMinimal = () =>
    toDoc({
        theme: { brand: "slate", font: "poppins", pageBackground: "white" },
        navbar: {
            logoName: "Aarav Studio",
            logoImg: "",
            logoColor: "slate",
            showLoginButton: false,
            signUpText: "Hire me",
            signUpLink: "mailto:hello@aaravstudio.example",
            navLinks: [
                { name: "Home", href: "#top", badge: "", children: [] },
                { name: "Work", href: "#products", badge: "", children: [] },
                { name: "Capabilities", href: "#features-1", badge: "", children: [] },
                { name: "About", href: "#about", badge: "", children: [] },
            ],
        },
        hero: {
            variant: "portfolio",
            eyebrow: "Independent Design & Engineering",
            title: "Crafting calm, clear digital products",
            subtitle:
                "Product designer and frontend engineer helping startups ship interfaces customers love.",
            buttonText: "Start a project",
            buttonLink: "mailto:hello@aaravstudio.example",
            secondaryButtonText: "Resume / CV",
            tertiaryButtonText: "Selected work",
            tertiaryButtonLink: "#products",
            availableText: "Open for Q2 work",
            skills: [
                { text: "Product UI/UX" },
                { text: "Design Systems" },
                { text: "React & Vite" },
                { text: "Brand Identity" },
            ],
        },
        products: {
            eyebrow: "Portfolio",
            sectionTitle: "Selected Work & Services",
            subtitle: "Recent product launches and fixed-scope design sprints.",
            columns: 3,
            imageRatio: "landscape",
            buttonText: "Explore",
            background: "gray",
            items: [
                {
                    name: "Brand Identity Sprint",
                    category: "Branding · 2 Weeks",
                    price: "₹15,000",
                    status: "active",
                    badge: "2 Weeks",
                    image: "https://images.unsplash.com/photo-1542744094-3a31f272c490?auto=format&fit=crop&w=600&q=80",
                    link: "#",
                },
                {
                    name: "Web Product Design",
                    category: "UI/UX Systems",
                    price: "₹25,000",
                    status: "active",
                    badge: "Popular",
                    image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=600&q=80",
                    link: "#",
                },
                {
                    name: "Design System Audit",
                    category: "Advisory",
                    price: "₹12,000",
                    status: "active",
                    badge: "",
                    image: "https://images.unsplash.com/photo-1499951360447-b19be8fe80f5?auto=format&fit=crop&w=600&q=80",
                    link: "#",
                },
            ],
        },
        about: {
            eyebrow: "Background",
            heading: "Focused on clarity, speed, and craft",
            layout: "image-left",
            background: "white",
            description:
                "Over 7 years partnering with early-stage founders to turn rough ideas into calm, reliable web applications.",
            features: [
                { text: "7+ years shipping SaaS & commerce interfaces" },
                { text: "Worked with 40+ startups across India and Europe" },
            ],
            stats: [
                { value: "40+", label: "Projects" },
                { value: "7 yrs", label: "Experience" },
                { value: "12", label: "Design Systems" },
            ],
        },
        testimonials: {
            eyebrow: "Kind words",
            heading: "What clients say",
            layout: "quotes",
            background: "gray",
            items: [
                {
                    quote: "Delivered ahead of schedule with extraordinary attention to visual hierarchy and usability.",
                    author: "Rohan Mehta",
                    role: "Product Lead",
                },
            ],
        },
        footer: {
            backgroundColor: "slate",
            description: "Available for freelance sprints and product advisory.",
            email: "hello@aaravstudio.example",
            linksHeading: "Explore",
        },
        order: ["navbar", "hero", "products", "features-1", "about", "testimonials", "footer"],
        labels: { products: "Selected Work", "features-1": "Capabilities" },
        custom: {
            "features-1": makeCustomSection("features", {
                heading: "How I can help",
                subtitle: "Focused deliverables with clear timelines.",
                background: "white",
                items: [
                    { icon: "puzzle", title: "Product Design", description: "From early wireframes to polished, shippable screens." },
                    { icon: "sparkles", title: "Brand Identity", description: "Typography, color tokens, and clean visual language." },
                    { icon: "chat", title: "Design Workshops", description: "Align product & engineering teams in one focused sprint." },
                ],
            }),
        },
    });

export const STARTERS = [
    {
        id: "default",
        label: "Classic Store",
        desc: "A balanced online-shop layout",
        tone: "from-orange-300 to-amber-200",
        build: () => ({}),
    },
    {
        id: "modern-store",
        label: "Modern Store",
        desc: "E-commerce storefront with curated product grid",
        tone: "from-orange-400 to-amber-200",
        build: buildModernStore,
    },
    {
        id: "creative-agency",
        label: "Creative Agency",
        desc: "Bold studio showcase & case studies",
        tone: "from-indigo-400 to-violet-300",
        build: buildCreativeAgency,
    },
    {
        id: "health-care",
        label: "Health Care",
        desc: "Clinics, diagnostics & wellness bookings",
        tone: "from-teal-400 to-emerald-200",
        build: buildHealthCare,
    },
    {
        id: "restaurant",
        label: "Restaurant Pro",
        desc: "Warm menu showcase & table reservations",
        tone: "from-amber-400 to-orange-200",
        build: buildRestaurant,
    },
    {
        id: "education",
        label: "Education Academy",
        desc: "Online courses, cohorts & tuition plans",
        tone: "from-violet-400 to-fuchsia-200",
        build: buildEducation,
    },
    {
        id: "business-pro",
        label: "Business Pro",
        desc: "Corporate consulting & executive retainers",
        tone: "from-blue-400 to-sky-200",
        build: buildBusinessPro,
    },
    {
        id: "real-estate-hub",
        label: "Real Estate Hub",
        desc: "Neighborhood slider & luxury property listings",
        tone: "from-emerald-400 to-teal-200",
        build: buildRealEstateHub,
    },
    {
        id: "portfolio",
        label: "Personal Portfolio",
        desc: "Minimal work showcase & capabilities",
        tone: "from-slate-400 to-indigo-200",
        build: buildPortfolioMinimal,
    },
    {
        id: "fashion",
        label: "Fashion Boutique",
        desc: "Elegant serif look, shop first",
        tone: "from-rose-300 to-pink-200",
        build: () =>
            toDoc({
                theme: { brand: "rose", font: "playfair", pageBackground: "cream" },
                navbar: {
                    logoName: "Maison",
                    logoColor: "rose",
                    enableSearch: true,
                    enableCartBadge: true,
                    showSignUpButton: false,
                    loginText: "Sign in",
                    navLinks: [
                        { name: "Home", href: "#top", badge: "", children: [] },
                        { name: "Shop", href: "#products", badge: "New", children: [] },
                        { name: "Our story", href: "#about", badge: "", children: [] },
                        { name: "Reviews", href: "#testimonials", badge: "", children: [] },
                    ],
                },
                hero: {
                    variant: "ecommerce",
                    eyebrow: "New season · up to 40% off",
                    title: "Style that moves with you",
                    subtitle: "New-season essentials, made in small batches and delivered to your door.",
                    buttonText: "Shop the collection",
                    secondaryButtonText: "Look book",
                    tiles: [
                        { name: "Linen Shirt", price: "₹1,899", tag: "New", image: "" },
                        { name: "Wrap Dress", price: "₹2,799", tag: "-20%", image: "" },
                        { name: "Canvas Tote", price: "₹999", tag: "", image: "" },
                        { name: "Silk Scarf", price: "₹1,299", tag: "Hot", image: "" },
                    ],
                },
                products: {
                    sectionTitle: "New arrivals",
                    subtitle: "Fresh pieces added every week.",
                    columns: 4,
                    imageRatio: "portrait",
                    buttonText: "Add to bag",
                    items: [
                        { name: "Linen Shirt", category: "Tops", price: "₹1,899", status: "active", image: "", badge: "New", link: "#" },
                        { name: "Wrap Dress", category: "Dresses", price: "₹2,799", status: "active", image: "", badge: "-20%", link: "#" },
                        { name: "Wide-leg Trousers", category: "Bottoms", price: "₹2,199", status: "active", image: "", badge: "", link: "#" },
                        { name: "Canvas Tote", category: "Bags", price: "₹999", status: "active", image: "", badge: "", link: "#" },
                    ],
                },
                about: {
                    eyebrow: "Our story",
                    heading: "Crafted with care",
                    layout: "image-right",
                    description: "Every piece is designed in-house and made in small batches by people we know by name.",
                    features: [
                        { text: "Natural, breathable fabrics" },
                        { text: "Made in small batches" },
                        { text: "Free returns within 30 days" },
                    ],
                    background: "white",
                },
                testimonials: { layout: "quotes", background: "gray" },
                footer: { description: "Considered clothing for everyday life.", email: "hello@maison.example", socialHeading: "Follow along" },
                order: ["navbar", "hero", "features-1", "products", "about", "testimonials", "cta-1", "footer"],
                labels: { "features-1": "Perks", "cta-1": "Newsletter banner" },
                custom: {
                    "features-1": makeCustomSection("features", {
                        heading: "Shop with confidence",
                        subtitle: "",
                        background: "white",
                        items: [
                            { icon: "truck", title: "Free shipping", description: "On every order above ₹999." },
                            { icon: "heart", title: "Easy returns", description: "Changed your mind? Send it back within 30 days." },
                            { icon: "shield", title: "Secure checkout", description: "Your payment details are always protected." },
                        ],
                    }),
                    "cta-1": makeCustomSection("cta", {
                        heading: "Get 10% off your first order",
                        subtitle: "Join our list for new arrivals and private sales.",
                        buttonText: "Join the list",
                        style: "dark",
                    }),
                },
            }),
    },
    {
        id: "landing",
        label: "SaaS Landing Page",
        desc: "Features, pricing, FAQ and a big CTA",
        tone: "from-violet-300 to-fuchsia-200",
        build: buildEducation,
    },
];

export const getStarter = (id) => STARTERS.find((s) => s.id === id) || STARTERS[0];
export const buildStarterDoc = (id) => getStarter(id).build();
