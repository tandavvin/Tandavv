// src/Templates/Common_Templates/Custom/CardsGrid.jsx
import { HiPhotograph } from "react-icons/hi";
import SectionHeader from "../../components/SectionHeader";
import SmartLink from "../../components/SmartLink";
import { gridCols, sectionTheme, spacingClass } from "../../utils/sectionStyles";

const RATIO = {
    square: "aspect-square",
    portrait: "aspect-[3/4]",
    landscape: "aspect-[16/10]",
};

export default function CardsGrid({
    eyebrow,
    heading,
    subtitle,
    columns = 3,
    cardStyle = "elevated",
    imageRatio = "landscape",
    items = [],
    background = "white",
    spacing = "normal",
}) {
    const t = sectionTheme(background);
    const ratioCls = RATIO[imageRatio] || RATIO.landscape;
    const cardSurface =
        cardStyle === "flat"
            ? `${t.dark ? "bg-white/5" : "bg-gray-50"}`
            : cardStyle === "bordered"
                ? `border ${t.card}`
                : `border shadow-md ${t.card} ${t.cardHover}`;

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
                    {items.map((item, i) => (
                        <article
                            key={i}
                            className={`flex flex-col overflow-hidden rounded-2xl transition hover:-translate-y-1 ${cardSurface}`}
                        >
                            <div className={`relative w-full overflow-hidden bg-gray-100 ${ratioCls}`}>
                                {item.image ? (
                                    <img
                                        src={item.image}
                                        alt={item.title || ""}
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-50 to-amber-50 text-brand-300">
                                        <HiPhotograph className="h-10 w-10" />
                                    </div>
                                )}
                                {item.badge && (
                                    <span className="absolute left-3 top-3 rounded-full bg-brand-600 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow">
                                        {item.badge}
                                    </span>
                                )}
                            </div>

                            <div className="flex flex-1 flex-col p-6">
                                <div className="flex items-start justify-between gap-2">
                                    <h3 className={`text-base font-bold ${t.heading}`}>
                                        {item.title}
                                    </h3>
                                    {item.price && (
                                        <span className="shrink-0 text-sm font-extrabold text-brand-600">
                                            {item.price}
                                        </span>
                                    )}
                                </div>
                                {item.subtitle && (
                                    <p className={`mt-2 flex-1 text-sm leading-relaxed ${t.text}`}>
                                        {item.subtitle}
                                    </p>
                                )}
                                {item.buttonText && (
                                    <div className="mt-5">
                                        <SmartLink
                                            href={item.buttonLink || "#"}
                                            className="inline-flex items-center rounded-full bg-brand-600 px-5 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
                                        >
                                            {item.buttonText}
                                        </SmartLink>
                                    </div>
                                )}
                            </div>
                        </article>
                    ))}
                </div>
            </div>
        </section>
    );
}
