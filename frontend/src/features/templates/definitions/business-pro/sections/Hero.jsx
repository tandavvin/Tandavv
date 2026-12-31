// src/features/templates/definitions/business-pro/sections/Hero.jsx

import { HiArrowRight, HiCheckCircle } from "react-icons/hi";
import SmartLink from "../../../shared/components/SmartLink";
import HeroSection from "../../../shared/sections/Hero/HeroSection";
import { spacingClass } from "../../../shared/utils/sectionStyles";

export default function BusinessProHero(props) {
    const {
        variant = "split",
        eyebrow,
        title,
        subtitle,
        heroImg,
        buttonText,
        buttonLink,
        secondaryButtonText,
        secondaryButtonLink,
        bullets = [],
        spacing = "normal",
    } = props;

    // Allow users to switch variants in TemplateEditor while keeping split as Business Pro's signature hero
    if (variant && variant !== "split") {
        return <HeroSection {...props} />;
    }

    return (
        <section className="@container relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-slate-50 via-white to-white">
            <div className={`mx-auto grid max-w-6xl items-center gap-10 px-6 ${spacingClass(spacing)} @2xl:grid-cols-12`}>
                <div className="@2xl:col-span-7">
                    {eyebrow && (
                        <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-brand-700">
                            {eyebrow}
                        </span>
                    )}

                    <h1 className="mt-4 text-3xl font-extrabold leading-[1.12] tracking-tight text-slate-950 @xl:text-5xl">
                        {title || "Execution-first advisory built for scaling enterprises"}
                    </h1>

                    {subtitle && (
                        <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-600 @xl:text-base">
                            {subtitle}
                        </p>
                    )}

                    {bullets.length > 0 && (
                        <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                            {bullets.map((b, i) => (
                                <li key={i} className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                                    <HiCheckCircle className="h-4 w-4 shrink-0 text-brand-600" />
                                    <span>{b.text}</span>
                                </li>
                            ))}
                        </ul>
                    )}

                    {(buttonText || secondaryButtonText) && (
                        <div className="mt-8 flex flex-wrap items-center gap-3">
                            {buttonText && (
                                <SmartLink
                                    href={buttonLink || "/services"}
                                    className="group inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-brand-600/20 transition hover:bg-brand-700"
                                >
                                    <span>{buttonText}</span>
                                    <HiArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                                </SmartLink>
                            )}
                            {secondaryButtonText && (
                                <SmartLink
                                    href={secondaryButtonLink || "/contact"}
                                    className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
                                >
                                    {secondaryButtonText}
                                </SmartLink>
                            )}
                        </div>
                    )}
                </div>

                <div className="@2xl:col-span-5">
                    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-xl">
                        {heroImg ? (
                            <img
                                src={heroImg}
                                alt={title || "Business advisory"}
                                className="aspect-[4/3] w-full object-cover"
                            />
                        ) : (
                            <div className="flex aspect-[4/3] items-center justify-center bg-gradient-to-br from-brand-50 to-slate-100 text-xs font-bold uppercase tracking-widest text-brand-600">
                                Business Pro Preview
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}
