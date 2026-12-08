// src/components/BusinessDashboard/Billing/BillingProfileForm.jsx

import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Save, Building2 } from "lucide-react";
import { GSTIN_REGEX, updateBillingProfile } from "../../../utils/billingApi";

const EMPTY_ADDRESS = {
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "India",
};

export default function BillingProfileForm({ profile, loading, onSaved }) {
    const details = profile?.billingDetails || {};
    const initialAddr = details.billingAddress || {};

    const [legalName, setLegalName] = useState(details.legalName || "");
    const [gstin, setGstin] = useState(details.gstin || "");
    const [address, setAddress] = useState({
        ...EMPTY_ADDRESS,
        ...initialAddr,
        country: initialAddr.country || "India",
    });

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const handleAddressChange = (field, value) => {
        setAddress((prev) => ({ ...prev, [field]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");

        const cleanGstin = gstin.trim().toUpperCase();
        if (cleanGstin && !GSTIN_REGEX.test(cleanGstin)) {
            setError(
                "Invalid GSTIN format. Expected a 15-character Indian GSTIN (e.g. 29ABCDE1234F1Z5)."
            );
            return;
        }

        setSaving(true);
        try {
            const res = await updateBillingProfile({
                legalName: legalName.trim(),
                gstin: cleanGstin,
                billingAddress: {
                    addressLine1: address.addressLine1.trim(),
                    addressLine2: address.addressLine2.trim(),
                    city: address.city.trim(),
                    state: address.state.trim(),
                    postalCode: address.postalCode.trim(),
                    country: address.country.trim() || "India",
                },
            });
            setSuccess(
                res?.message ||
                    "Billing profile saved. Future invoices will use these details."
            );
            if (typeof onSaved === "function" && res?.data) {
                onSaved(res.data);
            }
        } catch (err) {
            setError(err.message || "Failed to save billing profile.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <section className="rounded-2xl border border-gray-200 bg-white p-6">
            <div className="flex flex-col justify-between gap-2 border-b border-gray-100 pb-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#FF7200]">
                        <Building2 size={20} />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-gray-900">
                            Billing Profile & GST Details
                        </h2>
                        <p className="text-xs text-gray-500">
                            Used on future tax invoices. Updating these fields never
                            modifies historical invoice snapshots.
                        </p>
                    </div>
                </div>
            </div>

            {loading && !profile ? (
                <div className="mt-5 h-48 animate-pulse rounded-xl bg-gray-100" />
            ) : (
                <form onSubmit={handleSubmit} className="mt-5 space-y-5">
                    {/* Account Identity (read-only) */}
                    <div className="grid gap-4 rounded-xl border border-gray-100 bg-gray-50 p-4 sm:grid-cols-2">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                                Account Name
                            </p>
                            <p className="mt-1 text-sm font-semibold text-gray-900">
                                {profile?.name || "—"}
                            </p>
                        </div>
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                                Account Email
                            </p>
                            <p className="mt-1 text-sm font-semibold text-gray-900">
                                {profile?.email || "—"}
                            </p>
                        </div>
                    </div>

                    {error && (
                        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                            <AlertCircle size={16} className="shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    {success && (
                        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-700">
                            <CheckCircle2 size={16} className="shrink-0" />
                            <span>{success}</span>
                        </div>
                    )}

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                                Legal / Business Name (for invoices)
                            </label>
                            <input
                                type="text"
                                value={legalName}
                                maxLength={150}
                                onChange={(e) => setLegalName(e.target.value)}
                                placeholder={profile?.name || "e.g. Acme Retail Pvt Ltd"}
                                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:border-[#FF7200]"
                            />
                        </div>

                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                                GSTIN (Optional)
                            </label>
                            <input
                                type="text"
                                value={gstin}
                                maxLength={15}
                                onChange={(e) => setGstin(e.target.value.toUpperCase())}
                                placeholder="e.g. 29ABCDE1234F1Z5"
                                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 font-mono text-sm uppercase text-gray-900 outline-none focus:border-[#FF7200]"
                            />
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                                Address Line 1
                            </label>
                            <input
                                type="text"
                                value={address.addressLine1}
                                maxLength={200}
                                onChange={(e) =>
                                    handleAddressChange("addressLine1", e.target.value)
                                }
                                placeholder="Building, Street, Area"
                                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:border-[#FF7200]"
                            />
                        </div>

                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                                Address Line 2 (Optional)
                            </label>
                            <input
                                type="text"
                                value={address.addressLine2}
                                maxLength={200}
                                onChange={(e) =>
                                    handleAddressChange("addressLine2", e.target.value)
                                }
                                placeholder="Suite, Floor, Landmark"
                                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:border-[#FF7200]"
                            />
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                                City
                            </label>
                            <input
                                type="text"
                                value={address.city}
                                maxLength={100}
                                onChange={(e) => handleAddressChange("city", e.target.value)}
                                placeholder="City"
                                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:border-[#FF7200]"
                            />
                        </div>

                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                                State
                            </label>
                            <input
                                type="text"
                                value={address.state}
                                maxLength={100}
                                onChange={(e) => handleAddressChange("state", e.target.value)}
                                placeholder="State"
                                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:border-[#FF7200]"
                            />
                        </div>

                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                                Postal Code
                            </label>
                            <input
                                type="text"
                                value={address.postalCode}
                                maxLength={20}
                                onChange={(e) =>
                                    handleAddressChange("postalCode", e.target.value)
                                }
                                placeholder="PIN Code"
                                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:border-[#FF7200]"
                            />
                        </div>

                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                                Country
                            </label>
                            <input
                                type="text"
                                value={address.country}
                                maxLength={100}
                                onChange={(e) => handleAddressChange("country", e.target.value)}
                                placeholder="India"
                                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:border-[#FF7200]"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end pt-1">
                        <button
                            type="submit"
                            disabled={saving}
                            className="inline-flex items-center gap-2 rounded-xl bg-[#FF7200] px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-orange-200 transition hover:bg-orange-600 disabled:opacity-50"
                        >
                            {saving ? (
                                <Loader2 size={16} className="animate-spin" />
                            ) : (
                                <Save size={16} />
                            )}
                            <span>{saving ? "Saving..." : "Save Billing Details"}</span>
                        </button>
                    </div>
                </form>
            )}
        </section>
    );
}
