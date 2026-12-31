// src/features/editor/utils/editorHelpers.js

export function resolveEffectivePlan(meta) {
    return meta?.entitlements?.effectivePlan || meta?.plan || "starter";
}

export function buildRestrictedElementPrompt(err, elementsById, currentPlan) {
    const matched = Array.from(elementsById.values()).find((el) =>
        err?.message?.toLowerCase().includes(el.name.toLowerCase())
    );

    if (matched) return matched;

    return {
        name: "Restricted Element",
        desc: err?.message || "Upgrade your plan to unlock this element.",
        requiredPlan:
            String(currentPlan || "starter").toLowerCase() === "starter"
                ? "pro"
                : "business_growth",
    };
}
