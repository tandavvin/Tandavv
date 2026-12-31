// src/features/templates/runtime/PageNotFound.jsx

import { Link } from "react-router-dom";

export default function PageNotFound({ storeSlug = "", domainMode = false }) {
    const homeTo = domainMode ? "/" : storeSlug ? `/s/${storeSlug}` : "/";
    return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 py-20 text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-brand-600">
                404 · Page Not Found
            </p>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-gray-900">
                We couldn&apos;t find that page
            </h1>
            <p className="mt-2 max-w-md text-sm text-gray-600">
                The requested page may have been moved or unpublished.
            </p>
            <Link
                to={homeTo}
                className="mt-6 rounded-full bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
            >
                Go to Homepage
            </Link>
        </div>
    );
}
