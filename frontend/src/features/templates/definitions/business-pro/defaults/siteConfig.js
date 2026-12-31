// src/features/templates/definitions/business-pro/defaults/siteConfig.js

export const businessProSiteConfig = {
    storeName: "Vanguard Advisory",
    navbar: {
        logoName: "Vanguard Advisory",
        logoColor: "blue",
        borderColor: "blue",
        backgroundColor: "white",
        textColor: "gray",
        hoverColor: "blue",
        navPosition: "start",
        enableUnderlineAnimation: true,
        enableSearch: false,
        enableCartBadge: false,
        showLoginButton: true,
        loginText: "Client Portal",
        loginLink: "#",
        showSignUpButton: true,
        signUpBackgroundColor: "blue",
        signUpText: "Book Call",
        signUpLink: "/contact",
        navLinks: [
            { name: "Home", href: "/" },
            { name: "Services", href: "/services" },
            { name: "About", href: "/about" },
            { name: "Pricing", href: "/pricing" },
            { name: "Contact", href: "/contact" },
        ],
    },
    footer: {
        logoName: "Vanguard Advisory",
        useNavbarLogo: true,
        backgroundColor: "slate",
        description:
            "B2B strategy, financial modeling, and operational transformation built for scaling enterprises.",
        linksHeading: "Practice",
        links: [
            { name: "Home", href: "/" },
            { name: "Advisory Services", href: "/services" },
            { name: "Leadership", href: "/about" },
            { name: "Retainer Pricing", href: "/pricing" },
            { name: "Consultation", href: "/contact" },
        ],
        contactHeading: "Mumbai Office",
        email: "partners@vanguardadvisory.example",
        phone: "+91 22 6120 4400",
        address: "BKC Tower 3, Mumbai",
    },
    seo: {
        title: "Vanguard Advisory — Enterprise Growth Consulting",
        description:
            "Execution-first advisory across revenue operations, financial modeling, and GTM scaling.",
    },
};

export default businessProSiteConfig;
