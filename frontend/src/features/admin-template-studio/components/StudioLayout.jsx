// src/features/admin-template-studio/components/StudioLayout.jsx

import { AlertCircle, X } from "lucide-react";
import StudioHeader from "./StudioHeader";
import StudioLeftPanel from "./StudioLeftPanel";
import StudioCanvas from "./StudioCanvas";
import StudioRightPanel from "./StudioRightPanel";

export default function StudioLayout({ studio, onBack }) {
    return (
        <div className="flex h-screen w-full flex-col overflow-hidden bg-slate-100 select-none">
            <StudioHeader studio={studio} onBack={onBack} />

            {studio.errorMessage && (
                <div className="flex items-center justify-between gap-2 border-b border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">
                    <span className="inline-flex items-center gap-2 font-medium">
                        <AlertCircle size={14} />
                        {studio.errorMessage}
                    </span>
                    <button
                        type="button"
                        onClick={() => studio.setErrorMessage("")}
                        className="rounded p-0.5 hover:bg-red-100"
                    >
                        <X size={13} />
                    </button>
                </div>
            )}

            <div className="flex min-h-0 flex-1 overflow-hidden">
                <StudioLeftPanel studio={studio} />
                <StudioCanvas studio={studio} />
                <StudioRightPanel studio={studio} />
            </div>
        </div>
    );
}
