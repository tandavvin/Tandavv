// src/pages/BusinessDashboard/Billing/InvoiceDetails.jsx

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
    AlertCircle,
    ArrowLeft,
    Download,
    ExternalLink,
    Loader2,
    Printer,
    RefreshCw,
} from "lucide-react";

import BillingNavTabs from "../../../components/BusinessDashboard/Billing/BillingNavTabs";
import { StatusPill } from "../../../components/BusinessDashboard/Billing/SubscriptionStatusBadge";
import {
    downloadInvoiceReceipt,
    fetchInvoiceDetails,
    formatBillingDate,
    formatExactPaiseToINR,
} from "../../../utils/billingApi";

export default function InvoiceDetails() {
    const { invoiceId } = useParams();

    const [invoice, setInvoice] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [downloadError, setDownloadError] = useState("");
    const [busyFormat, setBusyFormat] = useState("");
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        fetchInvoiceDetails(invoiceId, { signal: controller.signal })
            .then((res) => {
                setError("");
                setInvoice(res?.data || null);
            })
            .catch((err) => {
                if (err.name === "AbortError") return;
                setError(err.message || "Unable to load invoice details.");
                setInvoice(null);
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });

        return () => controller.abort();
    }, [invoiceId, reloadKey]);

    const handleReceiptAction = async ({ format, openInNewTab = false }) => {
        if (!invoice) return;
        const key = `${format}:${openInNewTab ? "tab" : "dl"}`;
        setBusyFormat(key);
        setDownloadError("");
        try {
            await downloadInvoiceReceipt(invoice._id, {
                format,
                invoiceNumber: invoice.invoiceNumber,
                openInNewTab,
            });
        } catch (err) {
            setDownloadError(err.message || "Failed to download receipt.");
        } finally {
            setBusyFormat("");
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
                    {invoice ? `Invoice ${invoice.invoiceNumber}` : "Invoice Details"}
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                    Immutable tax receipt snapshot stored for accounting and compliance.
                </p>
            </div>

            <BillingNavTabs />

            <Link
                to="/dashboard/billing/invoices"
                className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-[#FF7200]"
            >
                <ArrowLeft size={16} />
                Back to Invoices
            </Link>

            {downloadError && (
                <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    <AlertCircle size={16} />
                    {downloadError}
                </div>
            )}

            {loading ? (
                <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-gray-200 bg-white">
                    <div className="flex items-center gap-2.5 text-sm text-gray-500">
                        <Loader2 size={18} className="animate-spin text-[#FF7200]" />
                        Loading invoice...
                    </div>
                </div>
            ) : error || !invoice ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
                    <p className="text-sm font-medium text-red-700">
                        {error || "Invoice not found."}
                    </p>
                    <button
                        type="button"
                        onClick={() => {
                            setLoading(true);
                            setError("");
                            setReloadKey((k) => k + 1);
                        }}
                        className="mt-3 inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                    >
                        <RefreshCw size={14} />
                        Retry
                    </button>
                </div>
            ) : (
                <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
                    <div className="h-1.5 bg-[#FF7200]" />

                    <div className="space-y-6 p-6 sm:p-8">
                        {/* Header & Actions */}
                        <div className="flex flex-col justify-between gap-4 border-b border-gray-100 pb-6 sm:flex-row sm:items-start">
                            <div>
                                <div className="flex flex-wrap items-center gap-2.5">
                                    <h2 className="text-2xl font-bold text-gray-900">
                                        {invoice.invoiceNumber}
                                    </h2>
                                    <StatusPill
                                        status={invoice.status || "paid"}
                                        variant="invoice"
                                    />
                                </div>
                                <p className="mt-1 text-sm text-gray-500">
                                    Issued on {formatBillingDate(invoice.issuedAt)}
                                    {invoice.storeId?.storeName &&
                                        ` · Store: ${invoice.storeId.storeName}`}
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() =>
                                        handleReceiptAction({ format: "html", openInNewTab: true })
                                    }
                                    disabled={Boolean(busyFormat)}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:border-orange-300 hover:text-[#FF7200] disabled:opacity-50"
                                >
                                    {busyFormat === "html:tab" ? (
                                        <Loader2 size={14} className="animate-spin" />
                                    ) : (
                                        <Printer size={14} />
                                    )}
                                    Printable View
                                </button>

                                <button
                                    type="button"
                                    onClick={() =>
                                        handleReceiptAction({ format: "html", openInNewTab: false })
                                    }
                                    disabled={Boolean(busyFormat)}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:border-orange-300 hover:text-[#FF7200] disabled:opacity-50"
                                >
                                    {busyFormat === "html:dl" ? (
                                        <Loader2 size={14} className="animate-spin" />
                                    ) : (
                                        <ExternalLink size={14} />
                                    )}
                                    HTML
                                </button>

                                <button
                                    type="button"
                                    onClick={() =>
                                        handleReceiptAction({ format: "pdf", openInNewTab: false })
                                    }
                                    disabled={Boolean(busyFormat)}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF7200] px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-orange-200 hover:bg-orange-600 disabled:opacity-50"
                                >
                                    {busyFormat === "pdf:dl" ? (
                                        <Loader2 size={14} className="animate-spin" />
                                    ) : (
                                        <Download size={14} />
                                    )}
                                    Download PDF
                                </button>
                            </div>
                        </div>

                        {/* Business & Buyer Snapshots */}
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                            <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                                    Issued By
                                </p>
                                <p className="mt-1.5 text-sm font-bold text-gray-900">
                                    {invoice.businessSnapshot?.name || "TANDAVV"}
                                </p>
                                {invoice.businessSnapshot?.address && (
                                    <p className="mt-0.5 text-xs text-gray-600">
                                        {invoice.businessSnapshot.address}
                                    </p>
                                )}
                                {invoice.businessSnapshot?.email && (
                                    <p className="mt-0.5 text-xs text-gray-600">
                                        {invoice.businessSnapshot.email}
                                    </p>
                                )}
                                {invoice.businessSnapshot?.gstin && (
                                    <p className="mt-1 text-xs font-medium text-gray-700">
                                        GSTIN: {invoice.businessSnapshot.gstin}
                                    </p>
                                )}
                            </div>

                            <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                                    Billed To (Snapshot)
                                </p>
                                <p className="mt-1.5 text-sm font-bold text-gray-900">
                                    {invoice.buyerSnapshot?.name || "Customer"}
                                </p>
                                {invoice.buyerSnapshot?.email && (
                                    <p className="mt-0.5 text-xs text-gray-600">
                                        {invoice.buyerSnapshot.email}
                                    </p>
                                )}
                                {invoice.buyerSnapshot?.gstin && (
                                    <p className="mt-1 text-xs font-medium text-gray-700">
                                        GSTIN: {invoice.buyerSnapshot.gstin}
                                    </p>
                                )}
                                {invoice.buyerSnapshot?.billingAddress && (
                                    <p className="mt-1 text-xs leading-relaxed text-gray-600">
                                        {invoice.buyerSnapshot.billingAddress}
                                    </p>
                                )}
                            </div>

                            <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                                    Payment & Billing Period
                                </p>
                                <div className="mt-1.5 space-y-1 text-xs text-gray-700">
                                    <p>
                                        Order ID:{" "}
                                        <span className="font-semibold text-gray-900">
                                            {invoice.paymentDetails?.orderId || "—"}
                                        </span>
                                    </p>
                                    <p>
                                        Payment ID:{" "}
                                        <span className="font-semibold text-gray-900">
                                            {invoice.paymentDetails?.gatewayPaymentId || "—"}
                                        </span>
                                    </p>
                                    <p>
                                        Paid At:{" "}
                                        <span className="font-semibold text-gray-900">
                                            {formatBillingDate(
                                                invoice.paymentDetails?.paidAt,
                                                true
                                            )}
                                        </span>
                                    </p>
                                    {invoice.billingPeriod?.startDate && (
                                        <p>
                                            Period:{" "}
                                            <span className="font-semibold text-gray-900">
                                                {formatBillingDate(
                                                    invoice.billingPeriod.startDate
                                                )}{" "}
                                                –{" "}
                                                {formatBillingDate(invoice.billingPeriod.endDate)}
                                            </span>
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Line Items */}
                        <div className="overflow-hidden rounded-xl border border-gray-200">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                    <tr>
                                        <th className="px-4 py-3">Description</th>
                                        <th className="px-4 py-3 text-center">Qty</th>
                                        <th className="px-4 py-3 text-right">Amount</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {(invoice.lineItems || []).map((item, idx) => (
                                        <tr key={idx}>
                                            <td className="px-4 py-3.5 font-medium text-gray-900">
                                                {item.description}
                                            </td>
                                            <td className="px-4 py-3.5 text-center text-gray-600">
                                                {item.quantity || 1}
                                            </td>
                                            <td className="px-4 py-3.5 text-right font-semibold text-gray-900">
                                                {formatExactPaiseToINR(item.amount)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Tax Totals */}
                        <div className="flex justify-end">
                            <div className="w-full max-w-xs space-y-2 rounded-xl border border-gray-100 bg-gray-50 p-4 text-sm">
                                <div className="flex justify-between text-gray-600">
                                    <span>Taxable Amount</span>
                                    <span>{formatExactPaiseToINR(invoice.taxableAmount)}</span>
                                </div>

                                {invoice.gstBreakdown?.cgst > 0 && (
                                    <div className="flex justify-between text-gray-600">
                                        <span>CGST ({invoice.taxRatePercent / 2}%)</span>
                                        <span>
                                            {formatExactPaiseToINR(invoice.gstBreakdown.cgst)}
                                        </span>
                                    </div>
                                )}

                                {invoice.gstBreakdown?.sgst > 0 && (
                                    <div className="flex justify-between text-gray-600">
                                        <span>SGST ({invoice.taxRatePercent / 2}%)</span>
                                        <span>
                                            {formatExactPaiseToINR(invoice.gstBreakdown.sgst)}
                                        </span>
                                    </div>
                                )}

                                {invoice.gstBreakdown?.igst > 0 && (
                                    <div className="flex justify-between text-gray-600">
                                        <span>IGST ({invoice.taxRatePercent}%)</span>
                                        <span>
                                            {formatExactPaiseToINR(invoice.gstBreakdown.igst)}
                                        </span>
                                    </div>
                                )}

                                {invoice.taxAmount === 0 && (
                                    <div className="flex justify-between text-gray-500">
                                        <span>Tax ({invoice.taxRatePercent || 0}%)</span>
                                        <span>{formatExactPaiseToINR(0)}</span>
                                    </div>
                                )}

                                <div className="flex justify-between border-t border-gray-200 pt-2.5 text-base font-bold text-gray-900">
                                    <span>Total Paid</span>
                                    <span className="text-[#FF7200]">
                                        {formatExactPaiseToINR(invoice.totalAmount)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
