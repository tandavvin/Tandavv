// src/features/editor/config/starterTemplates.js

import { makeCustomSection } from "./customSectionsConfig";
import { CORE_SECTIONS } from "./storeConfig";

const coreLabel = (id) => CORE_SECTIONS.find((s) => s.id === id)?.label || id;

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

export const STARTERS = [
    {
        id: "business-pro",
        label: "Business Pro",
        desc: "Corporate consulting & executive retainers",
        tone: "from-blue-400 to-sky-200",
        build: buildBusinessPro,
    },
];

export const getStarter = (id) => STARTERS.find((s) => s.id === id) || STARTERS[0];
export const buildStarterDoc = (id) => getStarter(id).build();
