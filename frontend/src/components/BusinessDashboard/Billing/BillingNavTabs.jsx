// src/components/BusinessDashboard/Billing/BillingNavTabs.jsx

import { NavLink } from "react-router-dom";
import { CreditCard, FileText, Receipt } from "lucide-react";

const TABS = [
    {
        label: "Billing Overview",
        to: "/dashboard/billing",
        end: true,
        Icon: CreditCard,
    },
    {
        label: "Invoices",
        to: "/dashboard/billing/invoices",
        end: false,
        Icon: FileText,
    },
    {
        label: "Payment History",
        to: "/dashboard/billing/payment-history",
        end: true,
        Icon: Receipt,
    },
];

export default function BillingNavTabs() {
    return (
        <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 pb-3">
            {TABS.map(({ label, to, end, Icon }) => (
                <NavLink
                    key={to}
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                        `inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                            isActive
                                ? "bg-[#FF7200] text-white shadow-sm shadow-orange-200"
                                : "bg-white text-gray-600 ring-1 ring-gray-200 hover:bg-orange-50 hover:text-[#FF7200]"
                        }`
                    }
                >
                    <Icon size={16} />
                    <span>{label}</span>
                </NavLink>
            ))}
        </div>
    );
}
