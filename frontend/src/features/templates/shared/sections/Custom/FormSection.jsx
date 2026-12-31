// src/Templates/Common_Templates/Custom/FormSection.jsx
import { useState } from "react";
import { HiCheckCircle } from "react-icons/hi";
import SectionHeader from "../../components/SectionHeader";
import { sectionTheme, spacingClass } from "../../utils/sectionStyles";

export default function FormSection({
    variant = "contact",
    eyebrow,
    heading,
    subtitle,
    nameLabel = "Full Name",
    emailLabel = "Email Address",
    phoneLabel = "Phone Number",
    messageLabel = "Message",
    showPhone = false,
    buttonText = "Send Message",
    emailPlaceholder = "you@example.com",
    successMessage = "Thanks! Your message has been received.",
    background = "gray",
    spacing = "normal",
    editor = false,
}) {
    const t = sectionTheme(background);
    const [submitted, setSubmitted] = useState(false);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (editor) return;
        setSubmitted(true);
    };

    const inputStyle = `w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition focus:border-brand-500 ${
        t.dark
            ? "border-white/15 bg-white/10 text-white placeholder:text-white/40"
            : "border-gray-200 bg-white text-gray-900 placeholder:text-gray-400"
    }`;

    return (
        <section className={`@container ${t.wrap}`}>
            <div className={`mx-auto max-w-3xl px-6 ${spacingClass(spacing)}`}>
                <SectionHeader
                    eyebrow={eyebrow}
                    heading={heading}
                    subtitle={subtitle}
                    theme={t}
                />

                {submitted ? (
                    <div className={`mt-8 flex items-center justify-center gap-2 rounded-2xl border p-6 text-sm font-semibold ${t.card} ${t.heading}`}>
                        <HiCheckCircle className="h-5 w-5 text-emerald-500" />
                        <span>{successMessage}</span>
                    </div>
                ) : variant === "newsletter" ? (
                    <form
                        onSubmit={handleSubmit}
                        className="mt-8 flex flex-col gap-3 sm:flex-row"
                    >
                        <input
                            type="email"
                            required
                            placeholder={emailPlaceholder || "you@example.com"}
                            className={`${inputStyle} flex-1`}
                        />
                        <button
                            type="submit"
                            className="shrink-0 rounded-full bg-brand-600 px-7 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
                        >
                            {buttonText || "Subscribe"}
                        </button>
                    </form>
                ) : (
                    <form
                        onSubmit={handleSubmit}
                        className={`mt-8 space-y-4 rounded-2xl border p-6 sm:p-8 ${t.card}`}
                    >
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label className={`mb-1.5 block text-xs font-semibold ${t.heading}`}>
                                    {nameLabel}
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="Your name"
                                    className={inputStyle}
                                />
                            </div>
                            <div>
                                <label className={`mb-1.5 block text-xs font-semibold ${t.heading}`}>
                                    {emailLabel}
                                </label>
                                <input
                                    type="email"
                                    required
                                    placeholder={emailPlaceholder}
                                    className={inputStyle}
                                />
                            </div>
                        </div>

                        {showPhone && (
                            <div>
                                <label className={`mb-1.5 block text-xs font-semibold ${t.heading}`}>
                                    {phoneLabel}
                                </label>
                                <input
                                    type="tel"
                                    placeholder="+91 98765 43210"
                                    className={inputStyle}
                                />
                            </div>
                        )}

                        <div>
                            <label className={`mb-1.5 block text-xs font-semibold ${t.heading}`}>
                                {messageLabel}
                            </label>
                            <textarea
                                rows={4}
                                required
                                placeholder="Tell us how we can help..."
                                className={inputStyle}
                            />
                        </div>

                        <button
                            type="submit"
                            className="w-full rounded-full bg-brand-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 sm:w-auto"
                        >
                            {buttonText || "Send Message"}
                        </button>
                    </form>
                )}
            </div>
        </section>
    );
}
