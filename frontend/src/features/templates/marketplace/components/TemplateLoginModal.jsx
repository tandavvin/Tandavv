// src/components/BusinessDashboard/Templates/TemplateLoginModal.jsx

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    X,
    Eye,
    EyeOff,
    Lock,
    Mail,
    ArrowRight,
    Loader2,
    LayoutTemplate,
} from "lucide-react";

import { API_ORIGIN, apiFetch, saveSession } from "../../../../utils/api";
import {
    clearPostLoginRedirect,
    savePostLoginRedirect,
} from "../../../../utils/authRedirect";
import { formatPaiseToINR } from "../../services/templateService";

export default function TemplateLoginModal({
    isOpen,
    template,
    redirectTo,
    onClose,
    onLoginSuccess,
}) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!isOpen) return undefined;

        const handleKeyDown = (event) => {
            if (event.key === "Escape" && !busy) {
                onClose?.();
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, busy, onClose]);

    if (!isOpen) {
        return null;
    }

    const handleClose = () => {
        if (busy) return;
        setError("");
        onClose?.();
    };

    const isFree =
        Boolean(template?.isFree) || Number(template?.price || 0) === 0;
    const priceLabel = template
        ? formatPaiseToINR(template.price, { isFree })
        : "";

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (busy) return;

        setError("");
        setBusy(true);

        try {
            const data = await apiFetch("/auth/login", {
                method: "POST",
                body: { email, password },
                auth: false,
            });

            saveSession(data.user);
            clearPostLoginRedirect();
            onLoginSuccess?.(data.user);
        } catch (err) {
            setError(err.message || "Invalid email or password.");
        } finally {
            setBusy(false);
        }
    };

    const handleGoogleLogin = () => {
        if (redirectTo) {
            savePostLoginRedirect(redirectTo);
        }
        window.location.href = `${API_ORIGIN}/api/auth/google`;
    };

    const handleNavigateAuthLink = () => {
        if (redirectTo) {
            savePostLoginRedirect(redirectTo);
        }
        onClose?.();
    };

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="template-login-modal-title"
            onClick={(event) => {
                if (event.target === event.currentTarget) {
                    handleClose();
                }
            }}
        >
            <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-2xl">
                {/* Close button */}
                <button
                    type="button"
                    disabled={busy}
                    onClick={handleClose}
                    aria-label="Close login dialog"
                    className="absolute right-4 top-4 rounded-xl p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
                >
                    <X size={18} />
                </button>

                <div className="p-6 sm:p-8">
                    {/* Header */}
                    <div className="flex items-center gap-2.5 text-[#EA580C]">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50">
                            <Lock size={19} />
                        </div>
                        <span className="text-xs font-bold uppercase tracking-wider">
                            Sign In Required
                        </span>
                    </div>

                    <h2
                        id="template-login-modal-title"
                        className="mt-4 text-xl font-extrabold text-gray-950 sm:text-2xl"
                    >
                        Log in to use this template
                    </h2>
                    <p className="mt-1.5 text-sm text-gray-500">
                        Sign in to continue directly to this template in your
                        TANDAVV dashboard.
                    </p>

                    {/* Selected Template Pill */}
                    {template && (
                        <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-orange-100 bg-orange-50/60 px-4 py-3">
                            <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#EA580C] shadow-sm">
                                    <LayoutTemplate size={17} />
                                </div>
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-bold text-gray-900">
                                        {template.name}
                                    </p>
                                    <p className="truncate text-xs text-gray-500">
                                        {template.category || "Template"}
                                    </p>
                                </div>
                            </div>

                            {priceLabel && (
                                <span
                                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${
                                        isFree
                                            ? "bg-emerald-600 text-white"
                                            : "bg-gray-900 text-white"
                                    }`}
                                >
                                    {priceLabel}
                                </span>
                            )}
                        </div>
                    )}

                    {/* Error alert */}
                    {error && (
                        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                            {error}
                        </div>
                    )}

                    {/* Login Form */}
                    <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                        <div>
                            <label
                                htmlFor="modal-login-email"
                                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-gray-600"
                            >
                                Email Address
                            </label>
                            <div className="relative">
                                <Mail
                                    size={16}
                                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                                />
                                <input
                                    id="modal-login-email"
                                    type="email"
                                    required
                                    autoFocus
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="you@business.com"
                                    className="w-full rounded-xl border border-gray-200 bg-gray-50/70 py-2.5 pl-10 pr-4 text-sm text-gray-900 placeholder:text-gray-400 transition focus:border-[#EA580C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-100"
                                />
                            </div>
                        </div>

                        <div>
                            <div className="mb-1.5 flex items-center justify-between">
                                <label
                                    htmlFor="modal-login-password"
                                    className="block text-xs font-bold uppercase tracking-wider text-gray-600"
                                >
                                    Password
                                </label>
                                <Link
                                    to="/forgot-password"
                                    onClick={handleNavigateAuthLink}
                                    className="text-xs font-semibold text-[#EA580C] hover:underline"
                                >
                                    Forgot password?
                                </Link>
                            </div>
                            <div className="relative">
                                <Lock
                                    size={16}
                                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                                />
                                <input
                                    id="modal-login-password"
                                    type={showPassword ? "text" : "password"}
                                    required
                                    value={password}
                                    onChange={(e) =>
                                        setPassword(e.target.value)
                                    }
                                    placeholder="Enter your password"
                                    className="w-full rounded-xl border border-gray-200 bg-gray-50/70 py-2.5 pl-10 pr-10 text-sm text-gray-900 placeholder:text-gray-400 transition focus:border-[#EA580C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-100"
                                />
                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowPassword((prev) => !prev)
                                    }
                                    aria-label={
                                        showPassword
                                            ? "Hide password"
                                            : "Show password"
                                    }
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                                >
                                    {showPassword ? (
                                        <EyeOff size={16} />
                                    ) : (
                                        <Eye size={16} />
                                    )}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={busy}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#EA580C] px-4 py-3 text-sm font-bold text-white shadow-sm shadow-orange-600/20 transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {busy ? (
                                <>
                                    <Loader2
                                        size={16}
                                        className="animate-spin"
                                    />
                                    Signing in...
                                </>
                            ) : (
                                <>
                                    <span>Sign In & Continue</span>
                                    <ArrowRight size={16} />
                                </>
                            )}
                        </button>
                    </form>

                    {/* Divider */}
                    <div className="my-4 flex items-center gap-3">
                        <div className="h-px flex-1 bg-gray-200" />
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                            or
                        </span>
                        <div className="h-px flex-1 bg-gray-200" />
                    </div>

                    {/* Google OAuth */}
                    <button
                        type="button"
                        disabled={busy}
                        onClick={handleGoogleLogin}
                        className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                    >
                        <svg className="h-4 w-4" viewBox="0 0 24 24">
                            <path
                                fill="#4285F4"
                                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                            />
                            <path
                                fill="#34A853"
                                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                            />
                            <path
                                fill="#FBBC05"
                                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                            />
                            <path
                                fill="#EA4335"
                                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                            />
                        </svg>
                        Continue with Google
                    </button>

                    {/* Footer Signup Link */}
                    <p className="mt-5 text-center text-xs text-gray-500">
                        Don&apos;t have a TANDAVV account?{" "}
                        <Link
                            to="/signup"
                            state={redirectTo ? { from: redirectTo } : undefined}
                            onClick={handleNavigateAuthLink}
                            className="font-bold text-[#EA580C] hover:underline"
                        >
                            Create one free
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
