// src/features/templates/definitions/business-pro/sections/Features.jsx

import SectionHeader from "../../../shared/components/SectionHeader";
import { gridCols, sectionTheme, spacingClass } from "../../../shared/utils/sectionStyles";
import FeatureCard from "../components/FeatureCard";

export default function BusinessProFeatures({
    eyebrow,
    heading,
    subtitle,
    columns = 3,
    items = [],
    background = "white",
    spacing = "normal",
}) {
    const t = sectionTheme(background);

    return (
        <section className={`@container ${t.wrap}`}>
            <div className={`mx-auto max-w-6xl px-6 ${spacingClass(spacing)}`}>
                <SectionHeader eyebrow={eyebrow} heading={heading} subtitle={subtitle} theme={t} />

                <div className={`mt-10 grid gap-6 ${gridCols(columns)}`}>
                    {items.map((item, i) => (
                        <FeatureCard key={i} item={item} />
                    ))}
                </div>
            </div>
        </section>
    );
}
