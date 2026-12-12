// src/components/ExternalRedirect.jsx

import { useEffect } from "react";

export default function ExternalRedirect({ to }) {
    useEffect(() => {
        if (to) {
            window.location.replace(to);
        }
    }, [to]);

    return (
        <div className="flex min-h-screen items-center justify-center bg-gray-50">
            <p className="text-sm text-gray-500">Redirecting...</p>
        </div>
    );
}
