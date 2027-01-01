// src/features/admin-template-studio/properties/ResponsiveProperties.jsx

export default function ResponsiveProperties({ nodeData, onUpdate }) {
    const responsive = nodeData?.responsive || {};
    const toggleFlag = (key) =>
        onUpdate((d) => {
            d.responsive = d.responsive || {};
            d.responsive[key] = !d.responsive[key];
        });

    return (
        <div className="space-y-2.5">
            <p className="text-[11px] font-semibold text-slate-600">
                Device Visibility
            </p>
            {[
                { key: "hideOnDesktop", label: "Hide on Desktop" },
                { key: "hideOnTablet", label: "Hide on Tablet" },
                { key: "hideOnMobile", label: "Hide on Mobile" },
            ].map((item) => (
                <label
                    key={item.key}
                    className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
                >
                    <span>{item.label}</span>
                    <input
                        type="checkbox"
                        checked={Boolean(responsive[item.key])}
                        onChange={() => toggleFlag(item.key)}
                        className="h-4 w-4 accent-[#EA580C]"
                    />
                </label>
            ))}
        </div>
    );
}
