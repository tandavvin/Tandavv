// src/features/templates/utils/templateHelpers.js

/**
 * Format an integer amount in INR paise into a display label ("Free" or "₹499").
 */
export function formatPaiseToINR(amountPaise = 0, { isFree = false } = {}) {
    if (isFree || !amountPaise || Number(amountPaise) <= 0) {
        return "Free";
    }

    const rupees = Math.round(Number(amountPaise) / 100);
    return `₹${rupees.toLocaleString("en-IN")}`;
}

let razorpayScriptPromise = null;

/**
 * Dynamically load Razorpay Checkout SDK once when needed.
 */
export function loadRazorpayScript() {
    if (typeof window !== "undefined" && typeof window.Razorpay === "function") {
        return Promise.resolve(true);
    }

    if (razorpayScriptPromise) {
        return razorpayScriptPromise;
    }

    razorpayScriptPromise = new Promise((resolve) => {
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.async = true;
        script.onload = () => resolve(true);
        script.onerror = () => {
            razorpayScriptPromise = null;
            resolve(false);
        };
        document.body.appendChild(script);
    });

    return razorpayScriptPromise;
}

export const getSectionConfig = (config, id) => {
    switch (id) {
        case "navbar":
            return config?.navbar;
        case "hero":
            return config?.hero;
        case "products":
            return config?.products;
        case "about":
            return config?.about;
        case "testimonials":
            return config?.testimonials;
        case "footer":
            return config?.footer;
        default:
            return config?.custom?.[id] ?? config?.customSections?.[id];
    }
};
