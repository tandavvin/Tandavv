// src/pages/BusinessDashboard/Customers/Customers.jsx

import { useCallback, useEffect, useState } from "react";
import {
    Users,
    Search,
    Plus,
    Trash2,
    ShieldBan,
    ShieldCheck,
    Store,
    LayoutTemplate,
    RefreshCw,
    X,
} from "lucide-react";
import { apiFetch } from "../../../utils/api";

export default function Customers() {
    const [stores, setStores] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [selectedStoreId, setSelectedStoreId] = useState("");
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [busyId, setBusyId] = useState("");

    const [showAddModal, setShowAddModal] = useState(false);
    const [addForm, setAddForm] = useState({
        storeId: "",
        name: "",
        email: "",
        phone: "",
        password: "",
    });
    const [addBusy, setAddBusy] = useState(false);
    const [addError, setAddError] = useState("");

    const fetchCustomers = useCallback(
        async (storeFilter = selectedStoreId, searchFilter = search) => {
            try {
                const params = new URLSearchParams();
                if (storeFilter) params.set("storeId", storeFilter);
                if (searchFilter.trim()) params.set("search", searchFilter.trim());
                const query = params.toString() ? `?${params.toString()}` : "";

                const res = await apiFetch(`/store-auth/customers${query}`);
                const data = res?.data || {};
                const nextStores = Array.isArray(data.stores) ? data.stores : [];
                setStores(nextStores);
                setCustomers(Array.isArray(data.customers) ? data.customers : []);
                setError("");
            } catch (err) {
                setError(err?.message || "Failed to load website customers");
            } finally {
                setLoading(false);
            }
        },
        [selectedStoreId, search]
    );

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchCustomers(selectedStoreId, search);
        }, 200);
        return () => clearTimeout(timer);
    }, [selectedStoreId, search, fetchCustomers]);

    const handleToggleStatus = async (customer) => {
        const nextStatus = customer.status === "blocked" ? "active" : "blocked";
        setBusyId(customer.id);
        try {
            await apiFetch(`/store-auth/customers/${customer.id}/status`, {
                method: "PATCH",
                body: { status: nextStatus },
            });
            await fetchCustomers(selectedStoreId, search);
        } catch (err) {
            setError(err?.message || "Failed to update customer status");
        } finally {
            setBusyId("");
        }
    };

    const handleDeleteCustomer = async (customer) => {
        if (
            !window.confirm(
                `Remove ${customer.name} (${customer.email}) from ${
                    customer.store?.storeName || "this website"
                }?`
            )
        ) {
            return;
        }
        setBusyId(customer.id);
        try {
            await apiFetch(`/store-auth/customers/${customer.id}`, {
                method: "DELETE",
            });
            await fetchCustomers(selectedStoreId, search);
        } catch (err) {
            setError(err?.message || "Failed to remove customer");
        } finally {
            setBusyId("");
        }
    };

    const handleAddCustomer = async (e) => {
        e.preventDefault();
        setAddError("");
        setAddBusy(true);
        try {
            const targetStoreId = addForm.storeId || selectedStoreId || stores[0]?._id;
            await apiFetch("/store-auth/customers", {
                method: "POST",
                body: {
                    ...addForm,
                    storeId: targetStoreId,
                },
            });
            setShowAddModal(false);
            setAddForm({
                storeId: "",
                name: "",
                email: "",
                phone: "",
                password: "",
            });
            await fetchCustomers(selectedStoreId, search);
        } catch (err) {
            setAddError(err?.message || "Failed to add customer");
        } finally {
            setAddBusy(false);
        }
    };

    const openAdd = () => {
        setAddError("");
        setAddForm({
            storeId: selectedStoreId || stores[0]?._id || "",
            name: "",
            email: "",
            phone: "",
            password: "",
        });
        setShowAddModal(true);
    };

    const totalAcrossAll = stores.reduce(
        (sum, s) => sum + Number(s.customerCount || 0),
        0
    );

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl font-bold text-gray-900">
                        Website Customers
                    </h1>
                    <p className="mt-1 text-xs text-gray-500">
                        Each purchased template website has its own isolated user signup &amp; login database (`storeId` + `userId` + `templateSlug`).
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => {
                            setLoading(true);
                            fetchCustomers(selectedStoreId, search);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 cursor-pointer"
                    >
                        <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
                        Refresh
                    </button>

                    <button
                        type="button"
                        disabled={stores.length === 0}
                        onClick={openAdd}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-orange-700 disabled:opacity-50 cursor-pointer"
                    >
                        <Plus size={14} />
                        Add Customer
                    </button>
                </div>
            </div>

            {/* Storefront / Purchased Template Tabs */}
            <div className="flex flex-wrap gap-2">
                <button
                    type="button"
                    onClick={() => setSelectedStoreId("")}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                        selectedStoreId === ""
                            ? "border-orange-600 bg-orange-600 text-white shadow-sm"
                            : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                    }`}
                >
                    <Users size={14} />
                    <span>All Websites</span>
                    <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            selectedStoreId === ""
                                ? "bg-white/20 text-white"
                                : "bg-gray-100 text-gray-600"
                        }`}
                    >
                        {totalAcrossAll}
                    </span>
                </button>

                {stores.map((store) => {
                    const active = selectedStoreId === store._id;
                    return (
                        <button
                            key={store._id}
                            type="button"
                            onClick={() => setSelectedStoreId(store._id)}
                            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                                active
                                    ? "border-orange-600 bg-orange-600 text-white shadow-sm"
                                    : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                            }`}
                        >
                            <Store size={14} />
                            <span>{store.storeName}</span>
                            <span
                                className={`rounded px-1.5 py-0.5 text-[10px] ${
                                    active
                                        ? "bg-white/20 text-white"
                                        : "bg-orange-50 text-orange-700"
                                }`}
                            >
                                {store.templateSlug}
                            </span>
                            <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                    active
                                        ? "bg-white/20 text-white"
                                        : "bg-gray-100 text-gray-600"
                                }`}
                            >
                                {store.customerCount}
                            </span>
                        </button>
                    );
                })}
            </div>

            {/* Search */}
            <div className="relative max-w-md">
                <Search
                    size={15}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search customers by name, email, or phone..."
                    className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-xs text-gray-800 outline-none focus:border-orange-500"
                />
            </div>

            {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-600">
                    {error}
                </div>
            )}

            {/* Customers Table */}
            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs">
                {loading ? (
                    <div className="flex items-center justify-center py-16 text-xs text-gray-400">
                        Loading website customers...
                    </div>
                ) : customers.length === 0 ? (
                    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
                            <Users size={22} />
                        </div>
                        <h3 className="mt-3 text-sm font-bold text-gray-900">
                            No website customers yet
                        </h3>
                        <p className="mt-1 max-w-sm text-xs text-gray-500">
                            Visitors who sign up on your published storefront appear here, isolated to the specific storefront and purchased template they joined.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="border-b border-gray-100 bg-gray-50/70 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                                <tr>
                                    <th className="px-5 py-3.5">Customer</th>
                                    <th className="px-5 py-3.5">Website / Store</th>
                                    <th className="px-5 py-3.5">Template Slug</th>
                                    <th className="px-5 py-3.5">Status</th>
                                    <th className="px-5 py-3.5">Joined</th>
                                    <th className="px-5 py-3.5 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {customers.map((c) => (
                                    <tr key={c.id} className="hover:bg-gray-50/60">
                                        <td className="px-5 py-3.5">
                                            <p className="font-bold text-gray-900">{c.name}</p>
                                            <p className="text-[11px] text-gray-500">
                                                {c.email}
                                                {c.phone ? ` · ${c.phone}` : ""}
                                            </p>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <p className="font-semibold text-gray-800">
                                                {c.store?.storeName || "Storefront"}
                                            </p>
                                            {c.store?.slug && (
                                                <p className="text-[11px] text-gray-400">
                                                    /s/{c.store.slug}
                                                </p>
                                            )}
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <span className="inline-flex items-center gap-1 rounded-md border border-orange-100 bg-orange-50 px-2 py-0.5 text-[11px] font-semibold text-orange-700">
                                                <LayoutTemplate size={11} />
                                                {c.templateSlug}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                                    c.status === "blocked"
                                                        ? "bg-red-50 text-red-600"
                                                        : "bg-emerald-50 text-emerald-700"
                                                }`}
                                            >
                                                {c.status}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3.5 text-gray-500">
                                            {c.createdAt
                                                ? new Date(c.createdAt).toLocaleDateString()
                                                : "—"}
                                        </td>
                                        <td className="px-5 py-3.5 text-right">
                                            <div className="inline-flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    disabled={busyId === c.id}
                                                    onClick={() => handleToggleStatus(c)}
                                                    title={
                                                        c.status === "blocked"
                                                            ? "Unblock customer"
                                                            : "Block customer"
                                                    }
                                                    className="rounded-lg border border-gray-200 p-1.5 text-gray-600 hover:bg-gray-100 disabled:opacity-50 cursor-pointer"
                                                >
                                                    {c.status === "blocked" ? (
                                                        <ShieldCheck size={14} className="text-emerald-600" />
                                                    ) : (
                                                        <ShieldBan size={14} className="text-amber-600" />
                                                    )}
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={busyId === c.id}
                                                    onClick={() => handleDeleteCustomer(c)}
                                                    title="Remove customer"
                                                    className="rounded-lg border border-red-200 p-1.5 text-red-500 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Add Customer Modal */}
            {showAddModal && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
                    onMouseDown={(e) =>
                        e.target === e.currentTarget && setShowAddModal(false)
                    }
                >
                    <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl">
                        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                            <h3 className="text-sm font-bold text-gray-900">
                                Add Website Customer
                            </h3>
                            <button
                                type="button"
                                onClick={() => setShowAddModal(false)}
                                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 cursor-pointer"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        <form onSubmit={handleAddCustomer} className="mt-4 space-y-3">
                            <div>
                                <label className="mb-1 block text-xs font-semibold text-gray-700">
                                    Target Storefront (Template)
                                </label>
                                <select
                                    required
                                    value={addForm.storeId}
                                    onChange={(e) =>
                                        setAddForm((prev) => ({
                                            ...prev,
                                            storeId: e.target.value,
                                        }))
                                    }
                                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs text-gray-900 outline-none focus:border-orange-500"
                                >
                                    {stores.map((s) => (
                                        <option key={s._id} value={s._id}>
                                            {s.storeName} ({s.templateSlug})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-gray-700">
                                    Customer Name
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={addForm.name}
                                    onChange={(e) =>
                                        setAddForm((prev) => ({
                                            ...prev,
                                            name: e.target.value,
                                        }))
                                    }
                                    placeholder="Rahul Sharma"
                                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs text-gray-900 outline-none focus:border-orange-500"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-gray-700">
                                    Email Address
                                </label>
                                <input
                                    type="email"
                                    required
                                    value={addForm.email}
                                    onChange={(e) =>
                                        setAddForm((prev) => ({
                                            ...prev,
                                            email: e.target.value,
                                        }))
                                    }
                                    placeholder="customer@example.com"
                                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs text-gray-900 outline-none focus:border-orange-500"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-gray-700">
                                        Phone (optional)
                                    </label>
                                    <input
                                        type="tel"
                                        value={addForm.phone}
                                        onChange={(e) =>
                                            setAddForm((prev) => ({
                                                ...prev,
                                                phone: e.target.value,
                                            }))
                                        }
                                        placeholder="+91 ..."
                                        className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs text-gray-900 outline-none focus:border-orange-500"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-gray-700">
                                        Password
                                    </label>
                                    <input
                                        type="password"
                                        required
                                        minLength={6}
                                        value={addForm.password}
                                        onChange={(e) =>
                                            setAddForm((prev) => ({
                                                ...prev,
                                                password: e.target.value,
                                            }))
                                        }
                                        placeholder="Min 6 chars"
                                        className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs text-gray-900 outline-none focus:border-orange-500"
                                    />
                                </div>
                            </div>

                            {addError && (
                                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">
                                    {addError}
                                </p>
                            )}

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowAddModal(false)}
                                    className="rounded-xl bg-gray-100 px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-200 cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={addBusy}
                                    className="rounded-xl bg-orange-600 px-4 py-2 text-xs font-bold text-white hover:bg-orange-700 disabled:opacity-50 cursor-pointer"
                                >
                                    {addBusy ? "Adding..." : "Add Customer"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
