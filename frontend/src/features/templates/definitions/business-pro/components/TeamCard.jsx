// src/features/templates/definitions/business-pro/components/TeamCard.jsx

export default function TeamCard({ member }) {
    const initials = (member.name || "VP")
        .split(/\s+/)
        .map((w) => w[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();

    return (
        <article className="tpl-business-pro-card rounded-2xl p-6 text-left">
            <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-brand-50 text-base font-extrabold text-brand-700">
                    {member.avatar ? (
                        <img
                            src={member.avatar}
                            alt={member.name || ""}
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        initials
                    )}
                </div>

                <div>
                    <h3 className="text-base font-bold text-slate-900">{member.name}</h3>
                    {member.role && (
                        <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wider text-brand-600">
                            {member.role}
                        </p>
                    )}
                </div>
            </div>

            {member.bio && (
                <p className="mt-4 border-t border-slate-100 pt-4 text-sm leading-relaxed text-slate-600">
                    {member.bio}
                </p>
            )}
        </article>
    );
}
