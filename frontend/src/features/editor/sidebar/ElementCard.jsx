// Editor/Sidebar/ElementCard.jsx

import { Lock, Plus, GripVertical, Sparkles, Blocks } from "lucide-react";

function MiniPreview({ item, locked }) {
    if (item.actionType === "navbar_preset" || item.previewType === "navbar") {
        const dark = item.presetId === "dark";
        return (
            <div
                className={`mt-2 flex h-5 w-full items-center justify-between rounded-md px-2 text-[8px] font-bold ${
                    dark
                        ? "bg-gray-900 text-white"
                        : "border border-gray-200 bg-gray-50 text-gray-700"
                }`}
            >
                <span>BRAND</span>
                <span className="h-1.5 w-6 rounded-full bg-orange-500/80" />
            </div>
        );
    }

    if (item.previewType === "button" || item.previewType === "link") {
        return (
            <div className="mt-2 flex items-center gap-1.5">
                <span
                    className={`rounded-full px-2.5 py-0.5 text-[8px] font-bold ${
                        item.previewType === "link"
                            ? "text-orange-600 underline"
                            : locked
                              ? "bg-gray-200 text-gray-500"
                              : "bg-orange-600 text-white"
                    }`}
                >
                    {item.previewType === "link" ? "Learn more ->" : "Button"}
                </span>
            </div>
        );
    }

    if (item.previewType === "columns" || item.previewType === "grid") {
        return (
            <div className="mt-2 grid grid-cols-3 gap-1">
                <span className="h-3 rounded bg-gray-100 border border-gray-200" />
                <span className="h-3 rounded bg-gray-100 border border-gray-200" />
                <span className="h-3 rounded bg-gray-100 border border-gray-200" />
            </div>
        );
    }

    if (item.previewType === "divider") {
        return <div className="mt-3 h-px w-full bg-gray-300" />;
    }

    return null;
}

const PLAN_BADGE_TEXT = {
    pro: "Pro",
    pro_storefront: "Pro",
    business_growth: "Business",
};

export default function ElementCard({
    item,
    Icon = Blocks,
    locked = false,
    onClick,
    onDragStart,
}) {
    const reqPlan = item.requiredPlan || "starter";
    const planBadge = PLAN_BADGE_TEXT[reqPlan] || "";

    return (
        <button
            type="button"
            draggable={!locked}
            onDragStart={(e) => {
                if (locked) {
                    e.preventDefault();
                    return;
                }
                onDragStart?.(e, item);
            }}
            onClick={() => onClick?.(item, locked)}
            title={
                locked
                    ? `${item.name} requires ${planBadge === "Business" ? "Business Growth" : "Pro Storefront"} plan`
                    : `Drag or click to add ${item.name}`
            }
            className={`group relative flex min-h-[112px] flex-col rounded-xl border p-3 text-left transition-all duration-200 ${
                locked
                    ? "border-gray-200/90 bg-gray-50/80 hover:border-amber-300 hover:bg-amber-50/40 cursor-pointer"
                    : "border-gray-200 bg-white hover:-translate-y-0.5 hover:border-orange-300 hover:bg-orange-50/30 hover:shadow-md active:scale-[0.98] cursor-grab active:cursor-grabbing"
            }`}
        >
            {/* Top row: Icon + Drag / Lock badge */}
            <div className="flex w-full items-start justify-between gap-1">
                <div
                    className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                        locked
                            ? "bg-gray-200/70 text-gray-500"
                            : "bg-gray-100 text-gray-600 group-hover:bg-orange-100 group-hover:text-orange-600"
                    }`}
                >
                    <Icon size={16} strokeWidth={1.9} />
                </div>

                {locked ? (
                    <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold ${
                            reqPlan === "business_growth"
                                ? "bg-purple-100 text-purple-700"
                                : "bg-amber-100 text-amber-800"
                        }`}
                    >
                        <Lock size={9} />
                        {planBadge}
                    </span>
                ) : (
                    <GripVertical
                        size={14}
                        className="text-gray-300 transition-colors group-hover:text-orange-400"
                    />
                )}
            </div>

            {/* Name & Description */}
            <div className="mt-2.5 flex-1">
                <h5
                    className={`text-[11px] font-bold leading-snug transition-colors ${
                        locked
                            ? "text-gray-700"
                            : "text-gray-800 group-hover:text-orange-600"
                    }`}
                >
                    {item.name}
                </h5>

                <p className="mt-1 line-clamp-2 text-[9px] leading-relaxed text-gray-400">
                    {locked
                        ? `Upgrade to ${planBadge === "Business" ? "Business" : "Pro"}`
                        : item.desc}
                </p>

                <MiniPreview item={item} locked={locked} />
            </div>

            {/* Bottom-right hint */}
            <div
                className={`absolute bottom-2.5 right-2.5 flex h-5 w-5 items-center justify-center rounded-md transition-all ${
                    locked
                        ? "bg-amber-50 text-amber-600 opacity-75 group-hover:opacity-100"
                        : "bg-orange-50 text-orange-500 opacity-0 group-hover:opacity-100"
                }`}
            >
                {locked ? <Sparkles size={11} /> : <Plus size={12} />}
            </div>
        </button>
    );
}
