// Editor/Sidebar/UpgradeElementModal.jsx

import { Lock, Sparkles, ArrowRight, X, ShieldCheck } from "lucide-react";
import { PLAN_DISPLAY_NAMES } from "../Registry/componentRegistry";

export default function UpgradeElementModal({
    open,
    element,
    currentPlan = "starter",
    storeId = "",
    templateId = "modern-store",
    onClose,
    onUpgrade,
}) {
    if (!open || !element) return null;

    const requiredPlanKey = element.requiredPlan || "pro";
    const requiredPlanLabel =
        PLAN_DISPLAY_NAMES[requiredPlanKey] || "Pro Storefront";
    const currentPlanLabel =
        PLAN_DISPLAY_NAMES[currentPlan] || "Starter";

    const checkoutUrl = `/dashboard/templates/${encodeURIComponent(
        templateId && templateId !== "default" ? templateId : "modern-store"
    )}/checkout?storeId=${encodeURIComponent(storeId || "")}&mode=upgrade`;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl">
                <div className="flex items-center justify-between border-b border-gray-100 bg-orange-50/70 px-5 py-4">
                    <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-600 text-white shadow-sm">
                            <Lock size={17} />
                        </div>
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-orange-700">
                                Premium Element · {requiredPlanLabel} Required
                            </p>
                            <h3 className="text-sm font-bold text-gray-900">
                                {element.name}
                            </h3>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close modal"
                        className="rounded-lg p-1.5 text-gray-400 transition hover:bg-white hover:text-gray-700 cursor-pointer"
                    >
                        <X size={17} />
                    </button>
                </div>

                <div className="space-y-4 p-5">
                    {element.desc && (
                        <p className="text-sm text-gray-600">{element.desc}</p>
                    )}

                    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                        <p className="text-xs font-bold text-amber-900">
                            Unlock this element with {requiredPlanLabel}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-amber-800/90">
                            Your current <strong>{currentPlanLabel}</strong> plan does not include{" "}
                            <strong>{element.name}</strong>. Upgrade to{" "}
                            <strong>{requiredPlanLabel}</strong> to insert and customize it in your website.
                        </p>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-emerald-700">
                        <ShieldCheck size={15} className="shrink-0" />
                        <span>Your existing website content and styles will remain unchanged.</span>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 cursor-pointer"
                        >
                            Not Now
                        </button>
                        <button
                            type="button"
                            onClick={() => onUpgrade?.(checkoutUrl)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#EA580C] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-orange-700 cursor-pointer"
                        >
                            <Sparkles size={14} />
                            Upgrade to {requiredPlanLabel}
                            <ArrowRight size={14} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
