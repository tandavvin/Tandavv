// src/features/admin-template-studio/pages/CreateTemplate.jsx

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Loader2, LayoutTemplate } from "lucide-react";
import { createStudioTemplate } from "../services/studioService";
import { normalizeStudioConfig, serializeStudioConfig } from "../utils/treeUtils";
import { getStudioRoute } from "../../../utils/portalHost";

export default function CreateTemplate() {
    const navigate = useNavigate();
    const [name, setName] = useState("");
    const [slug, setSlug] = useState("");
    const [category, setCategory] = useState("Corporate");
    const [description, setDescription] = useState("");
    const [priceRupees, setPriceRupees] = useState("0");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const handleCreate = async (e) => {
        e.preventDefault();
        if (!name.trim() || !category.trim()) {
            setError("Template name and category are required.");
            return;
        }

        try {
            setBusy(true);
            setError("");
            const normalized = normalizeStudioConfig({}, name.trim());
            const templateConfig = serializeStudioConfig(normalized);
            const numericRupees = Math.max(0, Number(priceRupees || 0));
            const pricePaise = Math.round(numericRupees * 100);

            const created = await createStudioTemplate({
                name: name.trim(),
                slug: slug.trim() || undefined,
                category: category.trim(),
                description: description.trim(),
                price: pricePaise,
                isFree: pricePaise === 0,
                isPublished: false,
                isActive: true,
                version: "1.0.0",
                templateConfig,
            });

            if (created?._id) {
                navigate(getStudioRoute(`/${created._id}`), { replace: true });
            } else {
                navigate(getStudioRoute("/"), { replace: true });
            }
        } catch (err) {
            setError(err.message || "Failed to create template.");
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="mx-auto max-w-xl p-4 sm:p-8">
            <button
                type="button"
                onClick={() => navigate(getStudioRoute("/"))}
                className="mb-5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
            >
                <ArrowLeft size={14} />
                Back to Studio Dashboard
            </button>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-[11px] font-bold text-[#EA580C]">
                    <LayoutTemplate size={12} />
                    New Template
                </div>
                <h1 className="mt-2 text-xl font-bold text-slate-900">
                    Create Marketplace Template
                </h1>
                <p className="mt-1 text-xs text-slate-500">
                    Initialize a draft template and open it directly in the Admin Studio canvas.
                </p>

                {error && (
                    <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                        {error}
                    </div>
                )}

                <form onSubmit={handleCreate} className="mt-5 space-y-4">
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                            Template Name *
                        </label>
                        <input
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g. Executive Advisory"
                            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#EA580C]"
                        />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                                Slug (optional)
                            </label>
                            <input
                                type="text"
                                value={slug}
                                onChange={(e) => setSlug(e.target.value)}
                                placeholder="executive-advisory"
                                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#EA580C]"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                                Category *
                            </label>
                            <input
                                type="text"
                                required
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                placeholder="Corporate"
                                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#EA580C]"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                            Price (INR ₹, 0 = Free)
                        </label>
                        <input
                            type="number"
                            min="0"
                            value={priceRupees}
                            onChange={(e) => setPriceRupees(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#EA580C]"
                        />
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                            Description
                        </label>
                        <textarea
                            rows={3}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Summarize target industry and included sections..."
                            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#EA580C]"
                        />
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={() => navigate(getStudioRoute("/"))}
                            className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={busy}
                            className="inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-700 disabled:opacity-60"
                        >
                            {busy && <Loader2 size={14} className="animate-spin" />}
                            Create & Open Studio
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
