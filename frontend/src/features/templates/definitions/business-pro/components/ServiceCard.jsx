// src/features/templates/definitions/business-pro/components/ServiceCard.jsx

import { HiArrowRight, HiBriefcase } from "react-icons/hi";
import SmartLink from "../../../shared/components/SmartLink";

export default function ServiceCard({ item, buttonText = "Scope Engagement", dark = false }) {
    return (
        <article
            className={`tpl-business-pro-card group flex flex-col overflow-hidden rounded-2xl ${
                dark ? "border-slate-800 bg-slate-900" : "bg-white"
            }`}
        >
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
                {item.image ? (
                    <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-50 to-slate-100 text-blue-500">
                        <HiBriefcase className="h-10 w-10" />
                    </div>
                )}

                {item.badge && (
                    <span className="absolute left-3 top-3 rounded-full bg-brand-600 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
                        {item.badge}
                    </span>
                )}
            </div>

            <div className="flex flex-1 flex-col p-6">
                {item.category && (
                    <span className="text-[11px] font-bold uppercase tracking-widest text-brand-600">
                        {item.category}
                    </span>
                )}

                <div className="mt-1.5 flex items-start justify-between gap-3">
                    <h3 className={`text-lg font-bold tracking-tight ${dark ? "text-white" : "text-slate-900"}`}>
                        {item.name}
                    </h3>
                    {item.price && (
                        <span className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-extrabold text-slate-900">
                            {item.price}
                        </span>
                    )}
                </div>

                {item.description && (
                    <p className={`mt-2 text-sm leading-relaxed ${dark ? "text-slate-300" : "text-slate-600"}`}>
                        {item.description}
                    </p>
                )}

                <div className="mt-auto pt-5">
                    <SmartLink
                        href={item.link || "/contact"}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-600 transition hover:text-brand-700"
                    >
                        <span>{buttonText}</span>
                        <HiArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                    </SmartLink>
                </div>
            </div>
        </article>
    );
}
