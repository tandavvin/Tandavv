// src/pages/BusinessDashboard/Billing/InvoiceHistory.jsx

import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
    AlertCircle,
    ChevronLeft,
    ChevronRight,
    Download,
    ExternalLink,
    FileText,
    Loader2,
    RefreshCw,
} from "lucide-react";

import BillingNavTabs from "../../../components/BusinessDashboard/Billing/BillingNavTabs";
import { StatusPill } from "../../../components/BusinessDashboard/Billing/SubscriptionStatusBadge";
import {
    downloadInvoiceReceipt,
    fetchUserInvoices,
    fetchUserStores,
    formatBillingDate,
    formatCurrencyPaise,
} from "../../../utils/billingApi";

const PAGE_LIMIT = 10;

const STATUS_FILTERS = [
    { value: "all", label: "All" },
    { value: "paid", label: "Paid" },
    { value: "issued", label: "Issued" },
    { value: "void", label: "Void" },
    { value: "refunded", label: "Refunded" },
];

const TYPE_LABELS = {
    template_purchase: "Template License",
    subscription: "Subscription Plan",
    template_and_subscription: "Template & Plan",
    subscription_renewal: "Subscription Renewal",
};

export default function InvoiceHistory() {
    const [searchParams, setSearchParams] = useSearchParams();

    const [stores, setStores] = useState([]);
    const [invoices, setInvoices] = useState([]);
    const [pagination, setPagination] = useState({
        total: 0,
        page: 1,
        limit: PAGE_LIMIT,
        totalPages: 1,
    });

    const [storeFilter, setStoreFilter] = useState(
        searchParams.get("storeId") || "all"
    );
    const [statusFilter, setStatusFilter] = useState("all");
    const [page, setPage] = useState(1);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [downloadError, setDownloadError] = useState("");
    const [downloadingId, setDownloadingId] = useState("");
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        fetchUserStores({ signal: controller.signal })
            .then((res) => {
                setStores(Array.isArray(res?.data) ? res.data : []);
            })
            .catch(() => {});
        return () => controller.abort();
    }, []);

    useEffect(() => {
        const controller = new AbortController();

        fetchUserInvoices({
            page,
            limit: PAGE_LIMIT,
            status: statusFilter,
            storeId: storeFilter,
            signal: controller.signal,
        })
            .then((res) => {
                setInvoices(Array.isArray(res?.data) ? res.data : []);
                if (res?.pagination) {
                    setPagination(res.pagination);
                }
            })
            .catch((err) => {
                if (err.name === "AbortError") return;
                setError(err.message || "Failed to load invoices.");
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            });

        return () => controller.abort();
    }, [page, statusFilter, storeFilter, reloadKey]);

    const handleStoreChange = (val) => {
        setLoading(true);
        setError("");
        setStoreFilter(val);
        setPage(1);
        if (val && val !== "all") {
            setSearchParams({ storeId: val });
        } else {
            setSearchParams({});
        }
    };

    const handleDownload = async (inv, format = "pdf") => {
        setDownloadError("");
        setDownloadingId(`${inv._id}_${format}`);
        try {
            await downloadInvoiceReceipt(inv._id, {
                format,
                invoiceNumber: inv.invoiceNumber,
            });
        } catch (err) {
            setDownloadError(err.message || "Unable to download invoice.");
        } finally {
            setDownloadingId("");
        }
    };

    const totalPages = Math.max(1, pagination.totalPages || 1);

    return (
        <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
                        Invoices & Tax Receipts
                    </h1>
                    <p className="mt-1 text-sm text-gray-500">
                        View and download GST invoices for template purchases and
                        subscription renewals across all stores.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => {
                        setLoading(true);
                        setError("");
                        setReloadKey((k) => k + 1);
                    }}
                    disabled={loading}
                    className="inline-flex items-center gap-2 self-start rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 sm:self-auto"
                >
                    <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
                    <span>Refresh</span>
                </button>
            </div>

            <BillingNavTabs />

            {/* Filters */}
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-4 lg:flex-row lg:items-center">
                <div className="flex flex-wrap items-center gap-2">
                    {STATUS_FILTERS.map((f) => (
                        <button
                            key={f.value}
                            type="button"
                            onClick={() => {
                                setLoading(true);
                                setError("");
                                setStatusFilter(f.value);
                                setPage(1);
                            }}
                            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                                statusFilter === f.value
                                    ? "bg-[#FF7200] text-white"
                                    : "bg-gray-100 text-gray-700 hover:bg-orange-50 hover:text-[#FF7200]"
                            }`}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>

                <div className="flex items-center gap-2">
                    <label
                        htmlFor="invoice-store-filter"
                        className="text-xs font-semibold text-gray-500"
                    >
                        Store:
                    </label>
                    <select
                        id="invoice-store-filter"
                        value={storeFilter}
                        onChange={(e) => handleStoreChange(e.target.value)}
                        className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-800 outline-none focus:border-[#FF7200]"
                    >
                        <option value="all">All Stores</option>
                        {stores.map((s) => (
                            <option key={s._id} value={s._id}>
                                {s.storeName}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {(error || downloadError) && (
                <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
                    <AlertCircle size={18} className="shrink-0" />
                    <span>{error || downloadError}</span>
                </div>
            )}

            {loading ? (
                <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                        <div
                            key={i}
                            className="h-20 animate-pulse rounded-2xl border border-gray-200 bg-white"
                        />
                    ))}
                </div>
            ) : invoices.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
                    <FileText size={30} className="mx-auto text-gray-400" />
                    <h3 className="mt-3 text-base font-bold text-gray-900">
                        No invoices found
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                        Invoices are created automatically whenever a paid purchase or
                        renewal payment is captured.
                    </p>
                </div>
            ) : (
                <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-gray-200 bg-gray-50 text-xs font-bold uppercase tracking-wider text-gray-500">
                                <tr>
                                    <th className="px-5 py-3.5">Invoice</th>
                                    <th className="px-5 py-3.5">Store</th>
                                    <th className="px-5 py-3.5">Type</th>
                                    <th className="px-5 py-3.5">Issued Date</th>
                                    <th className="px-5 py-3.5">Total</th>
                                    <th className="px-5 py-3.5">Status</th>
                                    <th className="px-5 py-3.5 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {invoices.map((inv) => (
                                    <tr key={inv._id} className="hover:bg-gray-50/70">
                                        <td className="px-5 py-4 font-bold text-gray-900">
                                            <Link
                                                to={`/dashboard/billing/invoices/${encodeURIComponent(
                                                    inv._id
                                                )}`}
                                                className="hover:text-[#FF7200]"
                                            >
                                                {inv.invoiceNumber}
                                            </Link>
                                        </td>
                                        <td className="px-5 py-4 text-gray-700">
                                            {inv.storeId?.storeName || "Storefront"}
                                        </td>
                                        <td className="px-5 py-4 text-xs font-medium text-gray-600">
                                            {TYPE_LABELS[inv.invoiceType] ||
                                                inv.invoiceType}
                                        </td>
                                        <td className="px-5 py-4 text-gray-600">
                                            {formatBillingDate(inv.issuedAt)}
                                        </td>
                                        <td className="px-5 py-4 font-bold text-gray-900">
                                            {formatCurrencyPaise(inv.totalAmount)}
                                        </td>
                                        <td className="px-5 py-4">
                                            <StatusPill
                                                status={inv.status}
                                                variant="invoice"
                                            />
                                        </td>
                                        <td className="px-5 py-4">
                                            <div className="flex items-center justify-end gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleDownload(inv, "pdf")
                                                    }
                                                    disabled={
                                                        downloadingId === `${inv._id}_pdf`
                                                    }
                                                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                                >
                                                    {downloadingId ===
                                                    `${inv._id}_pdf` ? (
                                                        <Loader2
                                                            size={13}
                                                            className="animate-spin"
                                                        />
                                                    ) : (
                                                        <Download size={13} />
                                                    )}
                                                    <span>PDF</span>
                                                </button>
                                                <Link
                                                    to={`/dashboard/billing/invoices/${encodeURIComponent(
                                                        inv._id
                                                    )}`}
                                                    className="inline-flex items-center gap-1 rounded-lg bg-orange-50 px-2.5 py-1.5 text-xs font-semibold text-[#FF7200] hover:bg-orange-100"
                                                >
                                                    <span>Details</span>
                                                    <ExternalLink size={12} />
                                                </Link>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {totalPages > 1 && (
                        <div className="flex items-center justify-between border-t border-gray-100 px-5 py-3 text-xs text-gray-600">
                            <span>
                                Page {pagination.page} of {totalPages} (
                                {pagination.total} total)
                            </span>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setLoading(true);
                                        setPage((p) => Math.max(1, p - 1));
                                    }}
                                    disabled={page <= 1}
                                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 font-semibold hover:bg-gray-50 disabled:opacity-40"
                                >
                                    <ChevronLeft size={14} /> Prev
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setLoading(true);
                                        setPage((p) => Math.min(totalPages, p + 1));
                                    }}
                                    disabled={page >= totalPages}
                                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 font-semibold hover:bg-gray-50 disabled:opacity-40"
                                >
                                    Next <ChevronRight size={14} />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
