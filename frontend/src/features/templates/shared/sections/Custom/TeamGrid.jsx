// src/Templates/Common_Templates/Custom/TeamGrid.jsx
import SectionHeader from "../../components/SectionHeader";
import { gridCols, sectionTheme, spacingClass } from "../../utils/sectionStyles";

export default function TeamGrid({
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
                <SectionHeader
                    eyebrow={eyebrow}
                    heading={heading}
                    subtitle={subtitle}
                    theme={t}
                />

                <div className={`mt-10 grid gap-6 ${gridCols(columns)}`}>
                    {items.map((member, i) => {
                        const initials = (member.name || "T")
                            .split(/\s+/)
                            .map((w) => w[0])
                            .slice(0, 2)
                            .join("")
                            .toUpperCase();

                        return (
                            <div
                                key={i}
                                className={`rounded-2xl border p-6 text-center transition hover:-translate-y-1 ${t.card} ${t.cardHover}`}
                            >
                                <div className="mx-auto h-20 w-20 overflow-hidden rounded-full border-2 border-brand-200 bg-brand-50">
                                    {member.avatar ? (
                                        <img
                                            src={member.avatar}
                                            alt={member.name || ""}
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center text-lg font-bold text-brand-700">
                                            {initials}
                                        </div>
                                    )}
                                </div>
                                <h3 className={`mt-4 text-base font-bold ${t.heading}`}>
                                    {member.name}
                                </h3>
                                {member.role && (
                                    <p className="mt-0.5 text-xs font-semibold uppercase tracking-wider text-brand-600">
                                        {member.role}
                                    </p>
                                )}
                                {member.bio && (
                                    <p className={`mt-3 text-sm leading-relaxed ${t.text}`}>
                                        {member.bio}
                                    </p>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
