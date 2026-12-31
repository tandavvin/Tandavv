// src/Templates/Common_Templates/Custom/StatsGrid.jsx
import SectionHeader from "../../components/SectionHeader";
import { gridCols, sectionTheme, spacingClass } from "../../utils/sectionStyles";

export default function StatsGrid({
    eyebrow,
    heading,
    subtitle,
    columns = 4,
    items = [],
    background = "brand",
    spacing = "compact",
}) {
    const t = sectionTheme(background);

    return (
        <section className={`@container ${t.wrap}`}>
            <div className={`mx-auto max-w-6xl px-6 ${spacingClass(spacing)}`}>
                <SectionHeader
                    eyebrow={eyebrow}
                    heading={heading}
                    subtitle={subtitle}
                    theme={t}
                />

                <div className={`mt-10 grid gap-5 ${gridCols(columns)}`}>
                    {items.map((item, i) => (
                        <div
                            key={i}
                            className={`rounded-2xl border p-6 text-center ${t.card}`}
                        >
                            <p className="text-3xl font-extrabold tracking-tight text-brand-600 @xl:text-4xl">
                                {item.value}
                            </p>
                            <p className={`mt-2 text-sm font-bold ${t.heading}`}>
                                {item.label}
                            </p>
                            {item.note && (
                                <p className={`mt-1 text-xs ${t.muted}`}>
                                    {item.note}
                                </p>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
