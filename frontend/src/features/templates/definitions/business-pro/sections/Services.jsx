// src/features/templates/definitions/business-pro/sections/Services.jsx

import SectionHeader from "../../../shared/components/SectionHeader";
import { gridCols, sectionTheme, spacingClass } from "../../../shared/utils/sectionStyles";
import ServiceCard from "../components/ServiceCard";

export default function BusinessProServices({
    eyebrow,
    sectionTitle,
    subtitle,
    columns = 3,
    items = [],
    buttonText = "Scope Engagement",
    emptyText,
    background = "white",
    spacing = "normal",
}) {
    const t = sectionTheme(background);
    const activeItems = items.filter(
        (item) => item && item.status !== "inactive" && item.status !== "draft"
    );

    return (
        <section className={`@container border-y border-slate-100 ${t.wrap}`}>
            <div className={`mx-auto max-w-6xl px-6 ${spacingClass(spacing)}`}>
                <SectionHeader
                    eyebrow={eyebrow}
                    heading={sectionTitle}
                    subtitle={subtitle}
                    theme={t}
                />

                {activeItems.length === 0 ? (
                    emptyText ? (
                        <p className={`mt-10 text-center text-sm ${t.muted}`}>{emptyText}</p>
                    ) : null
                ) : (
                    <div className={`mt-10 grid gap-6 ${gridCols(columns)}`}>
                        {activeItems.map((item, idx) => (
                            <ServiceCard
                                key={item._id || item.name || idx}
                                item={item}
                                buttonText={buttonText}
                                dark={t.dark}
                            />
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}
