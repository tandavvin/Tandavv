// src/components/StoreAuth/StoreAuthModal.jsx

import { useState } from "react";
import { X, LogIn, UserPlus, UserCheck, ShieldCheck } from "lucide-react";
import { apiFetch } from "../../utils/api";

export default function StoreAuthModal({
    mode = "login",
    storeId,
    slug,
    storeName = "Storefront",
    templateSlug = "default",
    customer = null,
    onClose,
    onAuthSuccess,
    onProfileUpdated,
    onLogout,
}) {
    const [activeTab, setActiveTab] = useState(
        customer ? "account" : mode === "signup" ? "signup" : "login"
    );
    const [name, setName] = useState(customer?.name || "");
    const [email, setEmail] = useState(customer?.email || "");
    const [phone, setPhone] = useState(customer?.phone || "");
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSuccessMsg("");
        setBusy(true);

        try {
            if (activeTab === "account" && customer) {
                const saveProfile = () =>
                    apiFetch(`/store-auth/me?storeId=${encodeURIComponent(storeId)}`, {
                        method: "PATCH",
                        auth: false,
                        body: { storeId, slug, name, phone },
                    });

                let res;
                try {
                    res = await saveProfile();
                } catch (err) {
                    if (err?.status === 401) {
                        await apiFetch("/store-auth/refresh", {
                            method: "POST",
                            auth: false,
                            body: { storeId, slug },
                        });
                        res = await saveProfile();
                    } else {
                        throw err;
                    }
                }

                onProfileUpdated?.(res.customer);
                setSuccessMsg("Your account details for this store have been updated.");
            } else if (activeTab === "signup") {
                const res = await apiFetch("/store-auth/signup", {
                    method: "POST",
                    auth: false,
                    body: { storeId, slug, name, email, phone, password },
                });
                onAuthSuccess?.(res.customer);
                onClose?.();
            } else {
                const res = await apiFetch("/store-auth/login", {
                    method: "POST",
                    auth: false,
                    body: { storeId, slug, email, password },
                });
                onAuthSuccess?.(res.customer);
                onClose?.();
            }
        } catch (err) {
            setError(err?.message || "Something went wrong. Please try again.");
        } finally {
            setBusy(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
            onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
        >
            <div
                className="w-full max-w-md overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
                role="dialog"
                aria-modal="true"
                aria-label={`${storeName} account`}
            >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50 px-5 py-4">
                    <div>
                        <h3 className="text-sm font-bold text-gray-900">
                            {customer
                                ? `${storeName} · My Account`
                                : activeTab === "signup"
                                  ? `Create ${storeName} Account`
                                  : `Sign in to ${storeName}`}
                        </h3>
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-gray-500">
                            <ShieldCheck size={12} className="text-brand-600" />
                            <span>Dedicated member database · {templateSlug}</span>
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-200 hover:text-gray-700 cursor-pointer"
                        aria-label="Close"
                    >
                        <X size={17} />
                    </button>
                </div>

                {/* Login / Signup Switcher */}
                {!customer && (
                    <div className="grid grid-cols-2 border-b border-gray-100 bg-white px-5 pt-3">
                        <button
                            type="button"
                            onClick={() => {
                                setActiveTab("login");
                                setError("");
                            }}
                            className={`flex items-center justify-center gap-1.5 border-b-2 pb-2.5 text-xs font-bold transition cursor-pointer ${
                                activeTab === "login"
                                    ? "border-brand-600 text-brand-600"
                                    : "border-transparent text-gray-400 hover:text-gray-700"
                            }`}
                        >
                            <LogIn size={14} /> Log In
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setActiveTab("signup");
                                setError("");
                            }}
                            className={`flex items-center justify-center gap-1.5 border-b-2 pb-2.5 text-xs font-bold transition cursor-pointer ${
                                activeTab === "signup"
                                    ? "border-brand-600 text-brand-600"
                                    : "border-transparent text-gray-400 hover:text-gray-700"
                            }`}
                        >
                            <UserPlus size={14} /> Sign Up
                        </button>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4 p-5">
                    {customer && (
                        <div className="flex items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50/70 p-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                                <UserCheck size={16} />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-bold text-gray-900">
                                    {customer.email}
                                </p>
                                <p className="text-[10px] text-emerald-700">
                                    Cookie session active · Store ID: {String(customer.storeId).slice(-6)}
                                </p>
                            </div>
                        </div>
                    )}

                    {(activeTab === "signup" || activeTab === "account") && (
                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                                Full Name
                            </label>
                            <input
                                type="text"
                                required
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Enter your full name"
                                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-xs text-gray-900 outline-none focus:border-brand-500"
                            />
                        </div>
                    )}

                    {!customer && (
                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                                Email Address
                            </label>
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@example.com"
                                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-xs text-gray-900 outline-none focus:border-brand-500"
                            />
                        </div>
                    )}

                    {(activeTab === "signup" || activeTab === "account") && (
                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                                Phone Number (optional)
                            </label>
                            <input
                                type="tel"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                placeholder="+91 98765 43210"
                                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-xs text-gray-900 outline-none focus:border-brand-500"
                            />
                        </div>
                    )}

                    {!customer && (
                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-gray-700">
                                Password
                            </label>
                            <input
                                type="password"
                                required
                                minLength={6}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Minimum 6 characters"
                                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-xs text-gray-900 outline-none focus:border-brand-500"
                            />
                        </div>
                    )}

                    {error && (
                        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
                            {error}
                        </p>
                    )}

                    {successMsg && (
                        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                            {successMsg}
                        </p>
                    )}

                    <div className="flex items-center justify-end gap-2 pt-1">
                        {customer && (
                            <button
                                type="button"
                                onClick={async () => {
                                    await onLogout?.();
                                    onClose?.();
                                }}
                                className="mr-auto rounded-xl border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                                Log out
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-xl bg-gray-100 px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-200 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={busy}
                            className="rounded-xl bg-brand-600 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-brand-700 disabled:opacity-50 cursor-pointer"
                        >
                            {busy
                                ? "Please wait..."
                                : customer
                                  ? "Save Profile"
                                  : activeTab === "signup"
                                    ? "Create Account"
                                    : "Log In"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
