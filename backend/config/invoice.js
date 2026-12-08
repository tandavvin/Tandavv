// config/invoice.js
//
// Configurable business identity and GST settings for invoice generation.

const getInvoiceConfig = () => {
    const rawTaxRate = Number.parseFloat(process.env.INVOICE_GST_RATE_PERCENT || "0");
    const taxRatePercent =
        Number.isFinite(rawTaxRate) && rawTaxRate >= 0 && rawTaxRate <= 100
            ? rawTaxRate
            : 0;

    const taxMode =
        String(process.env.INVOICE_TAX_MODE || "inclusive").toLowerCase() === "exclusive"
            ? "exclusive"
            : "inclusive";

    const taxType =
        String(process.env.INVOICE_GST_TYPE || "intra").toLowerCase() === "inter"
            ? "inter"
            : "intra";

    return {
        business: {
            name: process.env.INVOICE_BUSINESS_NAME || "TANDAVV",
            email: process.env.INVOICE_BUSINESS_EMAIL || process.env.SUPPORT_EMAIL || "support@tandavv.in",
            address: process.env.INVOICE_BUSINESS_ADDRESS || "India",
            gstin: process.env.INVOICE_BUSINESS_GSTIN || process.env.BUSINESS_GSTIN || "",
        },
        taxRatePercent,
        taxMode,
        taxType,
    };
};

module.exports = {
    getInvoiceConfig,
};
