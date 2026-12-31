// src/features/templates/definitions/business-pro/components/FeatureCard.jsx

import { Icon } from "../../../shared/utils/icons";

export default function FeatureCard({ item }) {
    return (
        <div className="tpl-business-pro-card rounded-2xl p-6">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                <Icon name={item.icon} className="h-5 w-5" />
            </span>

            <h3 className="mt-4 text-base font-bold tracking-tight text-slate-900">
                {item.title}
            </h3>

            {item.description && (
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {item.description}
                </p>
            )}
        </div>
    );
}
