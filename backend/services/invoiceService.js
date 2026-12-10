// services/invoiceService.js

const mongoose = require("mongoose");
const PDFDocument = require("pdfkit");
const Invoice = require("../models/Invoice");
const Counter = require("../models/Counter");
const User = require("../models/User");
const { getInvoiceConfig } = require("../config/invoice");
const { getPlansCatalog } = require("../config/plans");
const { AppError } = require("../utils/AppError");

const sessionOpt = (session) => (session ? { session } : {});

const escapeHtml = (value = "") =>
    String(value).replace(/[&<>"']/g, (ch) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
    })[ch]);

const formatMoneyPaise = (paise = 0, prefix = "INR ") => {
    const rupees = Number(paise || 0) / 100;
    return `${prefix}${rupees.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
};

const formatDateShort = (value) => {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const formatBillingAddressSnapshot = (address) => {
    if (!address) return "";
    if (typeof address === "string") return address.trim();
    if (typeof address !== "object") return "";

    return [
        address.addressLine1,
        address.addressLine2,
        address.city,
        address.state,
        address.postalCode,
        address.country,
    ]
        .map((part) => (typeof part === "string" ? part.trim() : ""))
        .filter(Boolean)
        .join(", ");
};

/**
 * Compute exact integer-paise taxable amount and GST breakdown summing to totalPaise.
 */
const calculateTaxBreakdown = (
    totalPaise,
    { taxRatePercent = 0, taxType = "intra" } = {}
) => {
    const total = Math.max(0, Math.round(Number(totalPaise || 0)));
    const rate = Number(taxRatePercent || 0);

    if (rate <= 0 || total === 0) {
        return {
            taxableAmount: total,
            taxRatePercent: 0,
            taxAmount: 0,
            gstBreakdown: { cgst: 0, sgst: 0, igst: 0 },
            totalAmount: total,
        };
    }

    const taxableAmount = Math.round(total / (1 + rate / 100));
    const taxAmount = total - taxableAmount;

    if (taxType === "inter") {
        return {
            taxableAmount,
            taxRatePercent: rate,
            taxAmount,
            gstBreakdown: { cgst: 0, sgst: 0, igst: taxAmount },
            totalAmount: total,
        };
    }

    const cgst = Math.floor(taxAmount / 2);
    const sgst = taxAmount - cgst;

    return {
        taxableAmount,
        taxRatePercent: rate,
        taxAmount,
        gstBreakdown: { cgst, sgst, igst: 0 },
        totalAmount: total,
    };
};

/**
 * Atomically allocate the next sequential invoice number (INV-YYYY-XXXX) for the invoice year.
 */
const generateNextInvoiceNumber = async (issuedAt = new Date(), session = null) => {
    const year = new Date(issuedAt).getUTCFullYear();
    const counterId = `invoice_${year}`;

    const counter = await Counter.findOneAndUpdate(
        { _id: counterId },
        { $inc: { seq: 1 } },
        { upsert: true, new: true, ...sessionOpt(session) }
    );

    const seqNum = String(counter.seq).padStart(4, "0");
    return `INV-${year}-${seqNum}`;
};

const buildLineItems = ({ payment, purchase, subscription, store }) => {
    const meta = payment.metadata || {};
    const plansCatalog = getPlansCatalog();
    const planId = String(meta.plan || subscription?.plan || "starter").toLowerCase();
    const planName = plansCatalog[planId]?.name || planId;
    const cycle = meta.billingCycle || subscription?.billingCycle || "monthly";
    const templateLabel = meta.templateSlug || purchase?.templateSlug || store?.templateId || "Storefront Template";
    const isRenewal = meta.type === "subscription_renewal";

    const items = [];
    const templateAmount = Number(payment.templateAmount || 0);
    const planAmount = Number(payment.planAmount || 0);

    if (templateAmount > 0) {
        items.push({
            description: `Template License (${templateLabel})`,
            itemType: "template_license",
            quantity: 1,
            unitAmount: templateAmount,
            amount: templateAmount,
        });
    }

    if (planAmount > 0) {
        items.push({
            description: isRenewal
                ? `Subscription Renewal: ${planName} (${cycle})`
                : `Subscription Plan: ${planName} (${cycle})`,
            itemType: isRenewal ? "subscription_renewal" : "subscription_plan",
            quantity: 1,
            unitAmount: planAmount,
            amount: planAmount,
        });
    }

    if (items.length === 0 && Number(payment.amount || 0) > 0) {
        items.push({
            description: isRenewal
                ? `Subscription Renewal (${planName})`
                : `TANDAVV Order (${payment.orderId})`,
            itemType: isRenewal ? "subscription_renewal" : "other",
            quantity: 1,
            unitAmount: Number(payment.amount),
            amount: Number(payment.amount),
        });
    }

    return items;
};

/**
 * Idempotently create a persistent Invoice for a captured paid Payment.
 * Free activations and pending/failed payments never generate an invoice.
 */
const createInvoiceForCapturedPayment = async ({
    payment,
    purchase = null,
    subscription = null,
    store = null,
    session = null,
}) => {
    if (!payment || payment.status !== "captured" || Number(payment.amount || 0) <= 0) {
        return null;
    }

    const opts = sessionOpt(session);

    const existing = await Invoice.findOne({ paymentId: payment._id }, null, opts);
    if (existing) {
        return { invoice: existing, alreadyExisted: true };
    }

    const buyer = await User.findById(payment.userId)
        .select("name email username billingDetails")
        .lean();

    const savedBilling = buyer?.billingDetails || {};
    const savedAddressString = formatBillingAddressSnapshot(savedBilling.billingAddress);

    const invoiceCfg = getInvoiceConfig();
    const metaRate = Number(payment.metadata?.gstRatePercent);
    const planCfgRate = Number(
        subscription?.plan
            ? getPlansCatalog()[String(subscription.plan).toLowerCase()]?.gstRatePercent || 0
            : 0
    );
    const taxRatePercent =
        Number.isFinite(metaRate) && metaRate > 0
            ? metaRate
            : planCfgRate > 0
            ? planCfgRate
            : invoiceCfg.taxRatePercent;

    const issuedAt = payment.verifiedAt ? new Date(payment.verifiedAt) : new Date();
    const tax = calculateTaxBreakdown(payment.amount, {
        taxRatePercent,
        taxType: invoiceCfg.taxType,
    });

    const isRenewal = payment.metadata?.type === "subscription_renewal";
    const invoiceType = isRenewal
        ? "subscription_renewal"
        : payment.purpose || "template_and_subscription";

    const lineItems = buildLineItems({ payment, purchase, subscription, store });

    const invoiceNumber = await generateNextInvoiceNumber(issuedAt, session);

    const docPayload = {
        invoiceNumber,
        userId: payment.userId,
        paymentId: payment._id,
        purchaseId: purchase?._id || null,
        subscriptionId: subscription?._id || null,
        storeId: store?._id || subscription?.storeId || purchase?.storeId || null,
        invoiceType,
        status: "paid",
        buyerSnapshot: {
            name: savedBilling.legalName || buyer?.name || "TANDAVV Customer",
            email: buyer?.email || "",
            username: buyer?.username || "",
            gstin: payment.metadata?.buyerGstin || savedBilling.gstin || "",
            billingAddress: payment.metadata?.billingAddress || savedAddressString || "",
        },
        businessSnapshot: {
            name: invoiceCfg.business.name,
            email: invoiceCfg.business.email,
            address: invoiceCfg.business.address,
            gstin: invoiceCfg.business.gstin,
        },
        lineItems,
        currency: payment.currency || "INR",
        taxableAmount: tax.taxableAmount,
        taxRatePercent: tax.taxRatePercent,
        taxAmount: tax.taxAmount,
        gstBreakdown: tax.gstBreakdown,
        totalAmount: tax.totalAmount,
        paymentDetails: {
            provider: payment.provider || "razorpay",
            orderId: payment.orderId || "",
            gatewayPaymentId: payment.gatewayPaymentId || "",
            paidAt: payment.verifiedAt || issuedAt,
        },
        billingPeriod: {
            startDate: subscription?.startDate || null,
            endDate: subscription?.expiryDate || null,
            billingCycle:
                subscription?.billingCycle || payment.metadata?.billingCycle || "",
        },
        issuedAt,
    };

    try {
        const [created] = await Invoice.create([docPayload], opts);
        return { invoice: created, alreadyExisted: false };
    } catch (error) {
        if (error.code === 11000) {
            const dup = await Invoice.findOne({ paymentId: payment._id }, null, opts);
            if (dup) {
                return { invoice: dup, alreadyExisted: true };
            }
        }
        throw error;
    }
};

/**
 * List invoices belonging to the authenticated user with pagination and optional status filter.
 */
const getUserInvoices = async (
    userId,
    { page = 1, limit = 20, status = "all", storeId = "all" } = {}
) => {
    const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);
    const perPage = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));
    const skip = (currentPage - 1) * perPage;

    const filter = { userId };
    const cleanStatus = String(status || "all").trim().toLowerCase();
    const cleanStoreId = String(storeId || "all").trim();

    if (cleanStatus && cleanStatus !== "all") {
        if (!["issued", "paid", "void", "refunded"].includes(cleanStatus)) {
            throw new AppError(400, "Invalid invoice status filter.");
        }
        filter.status = cleanStatus;
    }

    if (cleanStoreId && cleanStoreId !== "all") {
        if (!mongoose.isValidObjectId(cleanStoreId)) {
            throw new AppError(400, "Invalid store ID filter.");
        }
        filter.storeId = cleanStoreId;
    }

    const [invoices, total] = await Promise.all([
        Invoice.find(filter)
            .populate("storeId", "storeName slug plan")
            .sort({ issuedAt: -1, createdAt: -1 })
            .skip(skip)
            .limit(perPage)
            .lean(),
        Invoice.countDocuments(filter),
    ]);

    return {
        data: invoices,
        pagination: {
            total,
            page: currentPage,
            limit: perPage,
            totalPages: Math.ceil(total / perPage),
        },
    };
};

/**
 * Fetch a single invoice by ObjectId or invoiceNumber, enforced to its owner.
 */
const getInvoiceDetails = async (userId, invoiceIdOrNumber) => {
    const clean = String(invoiceIdOrNumber || "").trim();
    if (!clean) {
        throw new AppError(400, "Invoice ID is required.");
    }

    const query = mongoose.isValidObjectId(clean)
        ? { _id: clean, userId }
        : { invoiceNumber: clean.toUpperCase(), userId };

    const invoice = await Invoice.findOne(query)
        .populate("storeId", "storeName slug plan")
        .lean();

    if (!invoice) {
        throw new AppError(404, "Invoice not found.");
    }

    return invoice;
};

/**
 * Render a printable HTML receipt for an Invoice.
 */
const generateInvoiceHtml = (invoice) => {
    const itemsRows = (invoice.lineItems || [])
        .map(
            (item) => `
        <tr>
          <td style="padding:12px 10px; border-bottom:1px solid #e5e7eb; font-size:14px; color:#111827;">${escapeHtml(item.description)}</td>
          <td style="padding:12px 10px; border-bottom:1px solid #e5e7eb; font-size:14px; color:#4b5563; text-align:center;">${Number(item.quantity || 1)}</td>
          <td style="padding:12px 10px; border-bottom:1px solid #e5e7eb; font-size:14px; color:#111827; text-align:right; font-weight:600;">${escapeHtml(formatMoneyPaise(item.amount, "₹"))}</td>
        </tr>`
        )
        .join("");

    const gstRows = [];
    if (invoice.gstBreakdown?.cgst > 0) {
        gstRows.push(`<tr><td style="padding:4px 0; color:#6b7280;">CGST</td><td style="padding:4px 0; text-align:right;">${escapeHtml(formatMoneyPaise(invoice.gstBreakdown.cgst, "₹"))}</td></tr>`);
    }
    if (invoice.gstBreakdown?.sgst > 0) {
        gstRows.push(`<tr><td style="padding:4px 0; color:#6b7280;">SGST</td><td style="padding:4px 0; text-align:right;">${escapeHtml(formatMoneyPaise(invoice.gstBreakdown.sgst, "₹"))}</td></tr>`);
    }
    if (invoice.gstBreakdown?.igst > 0) {
        gstRows.push(`<tr><td style="padding:4px 0; color:#6b7280;">IGST</td><td style="padding:4px 0; text-align:right;">${escapeHtml(formatMoneyPaise(invoice.gstBreakdown.igst, "₹"))}</td></tr>`);
    }

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Invoice ${escapeHtml(invoice.invoiceNumber)}</title>
</head>
<body style="margin:0; padding:32px 16px; background:#f3f4f6; font-family:Arial, Helvetica, sans-serif; color:#111827;">
  <div style="max-width:740px; margin:0 auto; background:#ffffff; border:1px solid #e5e7eb; border-radius:12px; overflow:hidden;">
    <div style="height:6px; background:#ea580c;"></div>
    <div style="padding:32px;">
      <table width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:28px;">
        <tr>
          <td valign="top">
            <h1 style="margin:0; font-size:22px; letter-spacing:1px; color:#111827;">${escapeHtml(invoice.businessSnapshot?.name || "TANDAVV")}</h1>
            <p style="margin:6px 0 0; font-size:13px; color:#6b7280;">${escapeHtml(invoice.businessSnapshot?.address || "")}</p>
            <p style="margin:2px 0 0; font-size:13px; color:#6b7280;">${escapeHtml(invoice.businessSnapshot?.email || "")}</p>
            ${invoice.businessSnapshot?.gstin ? `<p style="margin:2px 0 0; font-size:12px; color:#4b5563;">GSTIN: ${escapeHtml(invoice.businessSnapshot.gstin)}</p>` : ""}
          </td>
          <td valign="top" align="right">
            <span style="display:inline-block; background:#ecfdf5; color:#047857; padding:4px 10px; border-radius:999px; font-size:11px; font-weight:700; text-transform:uppercase;">${escapeHtml(invoice.status || "PAID")}</span>
            <h2 style="margin:10px 0 4px; font-size:18px; color:#111827;">${escapeHtml(invoice.invoiceNumber)}</h2>
            <p style="margin:0; font-size:12px; color:#6b7280;">Issued: ${escapeHtml(formatDateShort(invoice.issuedAt))}</p>
          </td>
        </tr>
      </table>

      <table width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:24px; background:#f9fafb; border:1px solid #e5e7eb; border-radius:8px; padding:16px;">
        <tr>
          <td valign="top" width="50%" style="padding:12px;">
            <p style="margin:0 0 6px; font-size:11px; font-weight:700; text-transform:uppercase; color:#6b7280;">Billed To</p>
            <p style="margin:0; font-size:14px; font-weight:700;">${escapeHtml(invoice.buyerSnapshot?.name || "Customer")}</p>
            <p style="margin:3px 0 0; font-size:13px; color:#4b5563;">${escapeHtml(invoice.buyerSnapshot?.email || "")}</p>
            ${invoice.buyerSnapshot?.gstin ? `<p style="margin:3px 0 0; font-size:12px; color:#4b5563;">GSTIN: ${escapeHtml(invoice.buyerSnapshot.gstin)}</p>` : ""}
            ${invoice.buyerSnapshot?.billingAddress ? `<p style="margin:4px 0 0; font-size:12px; color:#4b5563; line-height:1.4;">${escapeHtml(invoice.buyerSnapshot.billingAddress)}</p>` : ""}
          </td>
          <td valign="top" width="50%" style="padding:12px;">
            <p style="margin:0 0 6px; font-size:11px; font-weight:700; text-transform:uppercase; color:#6b7280;">Payment Reference</p>
            <p style="margin:0; font-size:12px; color:#374151;">Order ID: <strong>${escapeHtml(invoice.paymentDetails?.orderId || "—")}</strong></p>
            <p style="margin:3px 0 0; font-size:12px; color:#374151;">Payment ID: <strong>${escapeHtml(invoice.paymentDetails?.gatewayPaymentId || "—")}</strong></p>
            ${invoice.billingPeriod?.startDate ? `<p style="margin:3px 0 0; font-size:12px; color:#4b5563;">Period: ${escapeHtml(formatDateShort(invoice.billingPeriod.startDate))} – ${escapeHtml(formatDateShort(invoice.billingPeriod.endDate))}</p>` : ""}
          </td>
        </tr>
      </table>

      <table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse; margin-bottom:24px;">
        <thead>
          <tr style="background:#f9fafb; border-bottom:2px solid #e5e7eb;">
            <th align="left" style="padding:10px; font-size:12px; text-transform:uppercase; color:#6b7280;">Description</th>
            <th align="center" style="padding:10px; font-size:12px; text-transform:uppercase; color:#6b7280;">Qty</th>
            <th align="right" style="padding:10px; font-size:12px; text-transform:uppercase; color:#6b7280;">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${itemsRows}
        </tbody>
      </table>

      <table width="100%" cellspacing="0" cellpadding="0">
        <tr>
          <td width="55%"></td>
          <td width="45%">
            <table width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;">
              <tr>
                <td style="padding:4px 0; color:#6b7280;">Taxable Amount</td>
                <td style="padding:4px 0; text-align:right;">${escapeHtml(formatMoneyPaise(invoice.taxableAmount, "₹"))}</td>
              </tr>
              ${gstRows.join("")}
              <tr>
                <td style="padding:10px 0 0; border-top:2px solid #111827; font-size:15px; font-weight:700;">Total Paid</td>
                <td style="padding:10px 0 0; border-top:2px solid #111827; text-align:right; font-size:16px; font-weight:700; color:#ea580c;">${escapeHtml(formatMoneyPaise(invoice.totalAmount, "₹"))}</td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </div>
  </div>
</body>
</html>`;
};

/**
 * Generate a downloadable PDF receipt Buffer for an Invoice using PDFKit.
 */
const generateInvoicePdfBuffer = (invoice) =>
    new Promise((resolve, reject) => {
        const doc = new PDFDocument({ size: "A4", margin: 48 });
        const chunks = [];

        doc.on("data", (chunk) => chunks.push(chunk));
        doc.on("end", () => resolve(Buffer.concat(chunks)));
        doc.on("error", reject);

        // Top accent bar
        doc.rect(0, 0, doc.page.width, 8).fill("#EA580C");

        // Header
        doc.fillColor("#111827")
            .font("Helvetica-Bold")
            .fontSize(20)
            .text(invoice.businessSnapshot?.name || "TANDAVV", 48, 42);

        doc.font("Helvetica")
            .fontSize(10)
            .fillColor("#4B5563")
            .text(invoice.businessSnapshot?.address || "India", 48, 68)
            .text(invoice.businessSnapshot?.email || "", 48, 82);

        if (invoice.businessSnapshot?.gstin) {
            doc.text(`GSTIN: ${invoice.businessSnapshot.gstin}`, 48, 96);
        }

        // Invoice number & status (right-aligned)
        doc.font("Helvetica-Bold")
            .fontSize(16)
            .fillColor("#111827")
            .text(invoice.invoiceNumber, 340, 42, { align: "right", width: 207 });

        doc.font("Helvetica")
            .fontSize(10)
            .fillColor("#047857")
            .text(`Status: ${String(invoice.status || "paid").toUpperCase()}`, 340, 66, {
                align: "right",
                width: 207,
            });

        doc.fillColor("#4B5563")
            .text(`Issued: ${formatDateShort(invoice.issuedAt)}`, 340, 82, {
                align: "right",
                width: 207,
            });

        // Divider
        doc.moveTo(48, 122).lineTo(547, 122).strokeColor("#E5E7EB").stroke();

        // Buyer & Payment blocks
        const infoY = 138;
        doc.font("Helvetica-Bold").fontSize(9).fillColor("#6B7280").text("BILLED TO", 48, infoY);
        doc.font("Helvetica-Bold")
            .fontSize(11)
            .fillColor("#111827")
            .text(invoice.buyerSnapshot?.name || "Customer", 48, infoY + 14);
        doc.font("Helvetica")
            .fontSize(10)
            .fillColor("#4B5563")
            .text(invoice.buyerSnapshot?.email || "", 48, infoY + 30);
        let buyerBottomY = infoY + 46;
        if (invoice.buyerSnapshot?.gstin) {
            doc.text(`GSTIN: ${invoice.buyerSnapshot.gstin}`, 48, buyerBottomY);
            buyerBottomY += 15;
        }
        if (invoice.buyerSnapshot?.billingAddress) {
            const addrText = String(invoice.buyerSnapshot.billingAddress);
            doc.text(addrText, 48, buyerBottomY, { width: 240 });
            buyerBottomY += doc.heightOfString(addrText, { width: 240 }) + 8;
        }

        doc.font("Helvetica-Bold")
            .fontSize(9)
            .fillColor("#6B7280")
            .text("PAYMENT REFERENCE", 310, infoY);
        doc.font("Helvetica")
            .fontSize(10)
            .fillColor("#111827")
            .text(`Order ID: ${invoice.paymentDetails?.orderId || "-"}`, 310, infoY + 14)
            .text(`Payment ID: ${invoice.paymentDetails?.gatewayPaymentId || "-"}`, 310, infoY + 30);

        if (invoice.billingPeriod?.startDate) {
            doc.fillColor("#4B5563").text(
                `Period: ${formatDateShort(invoice.billingPeriod.startDate)} - ${formatDateShort(
                    invoice.billingPeriod.endDate
                )}`,
                310,
                infoY + 46
            );
        }

        // Line items table header
        let y = Math.max(220, buyerBottomY + 14);
        doc.rect(48, y, 499, 24).fill("#F9FAFB");
        doc.fillColor("#4B5563")
            .font("Helvetica-Bold")
            .fontSize(9)
            .text("DESCRIPTION", 58, y + 7)
            .text("QTY", 370, y + 7, { width: 40, align: "center" })
            .text("AMOUNT", 430, y + 7, { width: 107, align: "right" });

        y += 32;

        for (const item of invoice.lineItems || []) {
            doc.font("Helvetica")
                .fontSize(10)
                .fillColor("#111827")
                .text(item.description, 58, y, { width: 300 })
                .text(String(item.quantity || 1), 370, y, { width: 40, align: "center" })
                .font("Helvetica-Bold")
                .text(formatMoneyPaise(item.amount, "INR "), 430, y, {
                    width: 107,
                    align: "right",
                });

            y += 24;
            doc.moveTo(48, y - 6).lineTo(547, y - 6).strokeColor("#F3F4F6").stroke();
        }

        // Totals section
        y += 14;
        const labelX = 330;
        const valX = 430;
        const valW = 107;

        doc.font("Helvetica")
            .fontSize(10)
            .fillColor("#4B5563")
            .text("Taxable Amount", labelX, y)
            .text(formatMoneyPaise(invoice.taxableAmount, "INR "), valX, y, {
                width: valW,
                align: "right",
            });
        y += 18;

        if (invoice.gstBreakdown?.cgst > 0) {
            doc.text("CGST", labelX, y).text(
                formatMoneyPaise(invoice.gstBreakdown.cgst, "INR "),
                valX,
                y,
                { width: valW, align: "right" }
            );
            y += 18;
        }
        if (invoice.gstBreakdown?.sgst > 0) {
            doc.text("SGST", labelX, y).text(
                formatMoneyPaise(invoice.gstBreakdown.sgst, "INR "),
                valX,
                y,
                { width: valW, align: "right" }
            );
            y += 18;
        }
        if (invoice.gstBreakdown?.igst > 0) {
            doc.text("IGST", labelX, y).text(
                formatMoneyPaise(invoice.gstBreakdown.igst, "INR "),
                valX,
                y,
                { width: valW, align: "right" }
            );
            y += 18;
        }

        doc.moveTo(labelX, y + 2).lineTo(547, y + 2).strokeColor("#111827").stroke();
        y += 12;

        doc.font("Helvetica-Bold")
            .fontSize(12)
            .fillColor("#111827")
            .text("Total Paid", labelX, y)
            .fillColor("#EA580C")
            .text(formatMoneyPaise(invoice.totalAmount, "INR "), valX, y, {
                width: valW,
                align: "right",
            });

        doc.font("Helvetica")
            .fontSize(8)
            .fillColor("#9CA3AF")
            .text(
                "This is a computer-generated invoice and does not require a physical signature.",
                48,
                760,
                { align: "center", width: 499 }
            );

        doc.end();
    });

module.exports = {
    calculateTaxBreakdown,
    generateNextInvoiceNumber,
    createInvoiceForCapturedPayment,
    getUserInvoices,
    getInvoiceDetails,
    generateInvoiceHtml,
    generateInvoicePdfBuffer,
};
