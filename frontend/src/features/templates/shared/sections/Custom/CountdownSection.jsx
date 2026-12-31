// src/Templates/Common_Templates/Custom/CountdownSection.jsx
import { useEffect, useState } from "react";
import SectionHeader from "../../components/SectionHeader";
import SmartLink from "../../components/SmartLink";
import { sectionTheme, spacingClass } from "../../utils/sectionStyles";

function computeRemaining(targetDate, nowMs) {
    const targetMs = new Date(targetDate).getTime();
    if (!Number.isFinite(targetMs)) {
        return { days: 0, hours: 0, minutes: 0, seconds: 0 };
    }
    const diff = Math.max(0, targetMs - nowMs);
    return {
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
    };
}

export default function CountdownSection({
    eyebrow,
    heading,
    subtitle,
    targetDate,
    buttonText,
    buttonLink,
    background = "dark",
    spacing = "normal",
}) {
    const t = sectionTheme(background);
    const [nowMs, setNowMs] = useState(() => Date.now());

    useEffect(() => {
        const timer = setInterval(() => {
            setNowMs(Date.now());
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    const timeLeft = computeRemaining(targetDate, nowMs);

    const blocks = [
        { label: "Days", value: timeLeft.days },
        { label: "Hours", value: timeLeft.hours },
        { label: "Mins", value: timeLeft.minutes },
        { label: "Secs", value: timeLeft.seconds },
    ];

    return (
        <section className={`@container ${t.wrap}`}>
            <div className={`mx-auto max-w-4xl px-6 text-center ${spacingClass(spacing)}`}>
                <SectionHeader
                    eyebrow={eyebrow}
                    heading={heading}
                    subtitle={subtitle}
                    theme={t}
                />

                <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5">
                    {blocks.map((item) => (
                        <div
                            key={item.label}
                            className={`rounded-2xl border p-4 sm:p-5 ${t.card}`}
                        >
                            <p className="text-3xl font-extrabold tabular-nums text-brand-500 sm:text-4xl">
                                {String(item.value).padStart(2, "0")}
                            </p>
                            <p className={`mt-1 text-[11px] font-bold uppercase tracking-widest ${t.muted}`}>
                                {item.label}
                            </p>
                        </div>
                    ))}
                </div>

                {buttonText && (
                    <div className="mt-8">
                        <SmartLink
                            href={buttonLink || "#"}
                            className="inline-flex items-center rounded-full bg-brand-600 px-8 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-brand-700"
                        >
                            {buttonText}
                        </SmartLink>
                    </div>
                )}
            </div>
        </section>
    );
}
