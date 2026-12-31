// src/Templates/Common_Templates/Custom/LogosStrip.jsx
import SmartLink from "../../components/SmartLink";
import { sectionTheme, spacingClass } from "../../utils/sectionStyles";

export default function LogosStrip({
    eyebrow,
    heading,
    items = [],
    background = "gray",
    spacing = "compact",
}) {
    const t = sectionTheme(background);

    return (
        <section className={`@container ${t.wrap}`}>
            <div className={`mx-auto max-w-6xl px-6 text-center ${spacingClass(spacing)}`}>
                {eyebrow && (
                    <p className="text-xs font-bold uppercase tracking-widest text-brand-600">
                        {eyebrow}
                    </p>
                )}
                {heading && (
                    <h2 className={`mt-1.5 text-lg font-bold ${t.heading}`}>
                        {heading}
                    </h2>
                )}

                <div className="mt-7 flex flex-wrap items-center justify-center gap-6 @xl:gap-10">
                    {items.map((logo, i) => {
                        const content = logo.image ? (
                            <img
                                src={logo.image}
                                alt={logo.name || ""}
                                className="h-9 max-w-[140px] object-contain opacity-80 transition hover:opacity-100"
                            />
                        ) : (
                            <span
                                className={`inline-flex items-center rounded-xl border px-4 py-2 text-sm font-bold tracking-tight opacity-80 transition hover:opacity-100 ${t.card} ${t.heading}`}
                            >
                                {logo.name || "Brand"}
                            </span>
                        );

                        return logo.link && logo.link !== "#" ? (
                            <SmartLink key={i} href={logo.link}>
                                {content}
                            </SmartLink>
                        ) : (
                            <div key={i}>{content}</div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
