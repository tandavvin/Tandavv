// src/features/admin-template-studio/pages/TemplateStudioPage.jsx

import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Loader2, AlertCircle } from "lucide-react";
import { loadTemplateForStudio } from "../services/studioService";
import { useAdminStudioStore } from "../state/studioStore";
import StudioLayout from "../components/StudioLayout";
import { getStudioRoute } from "../../../utils/portalHost";

export default function TemplateStudioPage() {
    const { templateId } = useParams();
    const navigate = useNavigate();
    const studio = useAdminStudioStore(null);
    const { loadTemplate } = studio;

    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");

    useEffect(() => {
        if (!templateId) return;
        let cancelled = false;

        loadTemplateForStudio(templateId)
            .then((doc) => {
                if (cancelled) return;
                if (!doc) {
                    setLoadError("Template not found.");
                } else {
                    loadTemplate(doc);
                }
            })
            .catch((err) => {
                if (!cancelled) {
                    setLoadError(err.message || "Failed to load template.");
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [templateId, loadTemplate]);

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-slate-50 text-xs font-medium text-slate-500">
                <Loader2 size={18} className="mr-2 animate-spin text-[#EA580C]" />
                Opening Admin Template Studio...
            </div>
        );
    }

    if (loadError) {
        return (
            <div className="flex h-screen items-center justify-center bg-slate-50 p-4">
                <div className="max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
                    <AlertCircle size={28} className="mx-auto text-red-500" />
                    <h2 className="mt-3 text-base font-bold text-slate-900">
                        Unable to open Studio
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">{loadError}</p>
                    <button
                        type="button"
                        onClick={() => navigate(getStudioRoute("/"))}
                        className="mt-4 rounded-xl bg-[#EA580C] px-4 py-2 text-xs font-bold text-white hover:bg-orange-700"
                    >
                        Back to Studio Dashboard
                    </button>
                </div>
            </div>
        );
    }

    return (
        <StudioLayout
            studio={studio}
            onBack={() => navigate(getStudioRoute("/"))}
        />
    );
}
