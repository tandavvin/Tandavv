// controllers/invoiceController.js

const invoiceService = require("../services/invoiceService");
const { AppError, handleServiceError } = require("../utils/AppError");

// GET /api/invoices
const getUserInvoices = async (req, res) => {
    try {
        const result = await invoiceService.getUserInvoices(
            req.user.id,
            req.query
        );

        return res.status(200).json({
            success: true,
            ...result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get user invoices error:",
            "Failed to fetch invoices."
        );
    }
};

// GET /api/invoices/:invoiceId
const getInvoiceDetails = async (req, res) => {
    try {
        const data = await invoiceService.getInvoiceDetails(
            req.user.id,
            req.params.invoiceId
        );

        return res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get invoice details error:",
            "Failed to fetch invoice details."
        );
    }
};

// GET /api/invoices/:invoiceId/download?format=pdf|html&disposition=attachment|inline
const downloadInvoice = async (req, res) => {
    try {
        const invoice = await invoiceService.getInvoiceDetails(
            req.user.id,
            req.params.invoiceId
        );

        const format = String(req.query.format || "pdf").trim().toLowerCase();
        const disposition =
            String(req.query.disposition || "attachment").trim().toLowerCase() === "inline"
                ? "inline"
                : "attachment";

        if (format === "html") {
            const html = invoiceService.generateInvoiceHtml(invoice);
            res.setHeader("Content-Type", "text/html; charset=utf-8");
            res.setHeader(
                "Content-Disposition",
                `${disposition}; filename="${invoice.invoiceNumber}.html"`
            );
            return res.status(200).send(html);
        }

        if (format === "pdf") {
            const pdfBuffer = await invoiceService.generateInvoicePdfBuffer(invoice);
            res.setHeader("Content-Type", "application/pdf");
            res.setHeader(
                "Content-Disposition",
                `${disposition}; filename="${invoice.invoiceNumber}.pdf"`
            );
            return res.status(200).send(pdfBuffer);
        }

        throw new AppError(400, "Unsupported download format. Use pdf or html.");
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Download invoice error:",
            "Failed to download invoice."
        );
    }
};

module.exports = {
    getUserInvoices,
    getInvoiceDetails,
    downloadInvoice,
};
