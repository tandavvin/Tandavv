// src/features/templates/definitions/business-pro/sections/Team.jsx

import SectionHeader from "../../../shared/components/SectionHeader";
import { gridCols, sectionTheme, spacingClass } from "../../../shared/utils/sectionStyles";
import TeamCard from "../components/TeamCard";

export default function BusinessProTeam({
    eyebrow,
    heading,
    subtitle,
    columns = 3,
    items = [],
    background = "gray",
    spacing = "normal",
}) {
    const t = sectionTheme(background);

    return (
        <section className={`@container ${t.wrap}`}>
            <div className={`mx-auto max-w-6xl px-6 ${spacingClass(spacing)}`}>
                <SectionHeader eyebrow={eyebrow} heading={heading} subtitle={subtitle} theme={t} />

                <div className={`mt-10 grid gap-6 ${gridCols(columns)}`}>
                    {items.map((member, i) => (
                        <TeamCard key={i} member={member} />
                    ))}
                </div>
            </div>
        </section>
    );
}
