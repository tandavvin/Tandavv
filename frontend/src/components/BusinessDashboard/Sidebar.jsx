// components/BusinessDashboard/Sidebar.jsx


import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";

import {
  LayoutDashboard,
  Globe,
  FileText,
  Files,
  Package,
  ShoppingCart,
  Users,
  Megaphone,
  ChartNoAxesCombined,
  UserRoundCog,
  CreditCard,
  Settings,
  Headset,
  X,
  Store,
  LayoutTemplate,
  Receipt,
  Inbox,
} from "lucide-react";

import { apiFetch, getStoredUser } from "../../utils/api";
import { buildPortalUrl, isSubdomainPortalsEnabled } from "../../utils/portalHost";

const groups = [
  {
    label: "WORKSPACE",
    items: [
      {
        label: "Overview",
        to: "/dashboard",
        Icon: LayoutDashboard,
      },
      {
        label: "Notification Inbox",
        to: "/dashboard/notifications",
        Icon: Inbox,
      },
      {
        label: "My Website",
        Icon: Globe,
        children: [
          {
            label: "Website Overview",
            to: "/dashboard/website",
          },
          {
            label: "Pages",
            to: "/dashboard/website/pages",
          },
          {
            label: "Domains",
            to: "/dashboard/website/domain",
          },
          {
            label: "SEO Settings",
            to: "/dashboard/website/seo"
          }
        ],
      },
      {
        label: "Products",
        to: "/dashboard/products",
        Icon: Package,
      },
      {
        label: "Orders",
        to: "/dashboard/orders",
        Icon: ShoppingCart,
      },
      {
        label: "Customers",
        to: "/dashboard/customers",
        Icon: Users,
      },
      {
        label: "Templates",
        to: "/dashboard/templates",
        Icon: LayoutTemplate,
      },
      {
        label: "Purchases",
        to: "/dashboard/purchases",
        Icon: Receipt,
      },
    ],
  },
  {
    label: "GROW YOUR BUSINESS",
    items: [
      {
        label: "Marketing",
        to: "/dashboard/marketing",
        Icon: Megaphone,
      },
      {
        label: "Analytics",
        to: "/dashboard/analytics",
        Icon: ChartNoAxesCombined,
      },
      {
        label: "Team Management",
        to: "/dashboard/team",
        Icon: UserRoundCog,
      },
      {
        label: "Billing",
        to: "/dashboard/billing",
        Icon: CreditCard,
      },
    ],
  },
  {
    label: "PREFERENCES",
    items: [
      {
        label: "Settings",
        to: "/dashboard/settings",
        Icon: Settings,
      },
      {
        label: "Help & Support",
        to: "/dashboard/support",
        Icon: Headset,
      },
    ],
  },
];

const formatPlanName = (plan) => {
  const plans = {
    starter: "Starter Plan",
    pro: "Pro Plan",
    business_growth: "Business Growth Plan",
    free: "Free Plan",
  };

  if (!plan) return "Free Plan";

  return (
    plans[plan.toLowerCase()] ||
    `${plan.replace(/[_-]/g, " ")} Plan`
  );
};

export default function Sidebar({
  open,
  collapsible = false,
  onClose,
  onLogout,
}) {
  const location = useLocation();

  const [workspace, setWorkspace] = useState({
    name: "My Business",
    plan: "Free Plan",
  });

  const [workspaceLoading, setWorkspaceLoading] = useState(true);

  // Automatically expand My Website on its routes.
  const [websiteOpen, setWebsiteOpen] = useState(
    location.pathname.startsWith("/dashboard/website")
  );

  useEffect(() => {
    if (location.pathname.startsWith("/dashboard/website")) {
      setWebsiteOpen(true);
    }
  }, [location.pathname]);

  useEffect(() => {
    let mounted = true;

    const loadWorkspace = async () => {
      try {
        const response = await apiFetch("/config");
        const store = response?.data;

        if (mounted && store) {
          setWorkspace({
            name: store.storeName || "My Business",
            plan: formatPlanName(store.plan),
          });
        }
      } catch (error) {
        console.error(
          "Failed to load workspace information:",
          error
        );
      } finally {
        if (mounted) {
          setWorkspaceLoading(false);
        }
      }
    };

    loadWorkspace();

    return () => {
      mounted = false;
    };
  }, []);

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
      isActive
        ? "bg-[#FF7200] text-white shadow-md shadow-orange-200"
        : "text-gray-600 hover:bg-orange-50 hover:text-[#FF7200]"
    }`;

  return (
    <>
      {/* Overlay */}
      {open && (
        <button
          aria-label="Close menu overlay"
          onClick={onClose}
          className={`fixed inset-0 z-40 bg-black/40 ${
            collapsible ? "" : "lg:hidden"
          }`}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-gray-200 bg-white transition-transform ${
          collapsible ? "" : "lg:translate-x-0"
        } ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        {/* Logo */}
        <div className="flex h-20 items-center justify-between border-b border-gray-100 px-6">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl text-xl font-black text-white">
              <img src="/logo.png" alt="logo" />
            </div>

            <span className="text-2xl font-bold tracking-tight text-[#171717]">
              Tandavv
            </span>
          </div>

          <button
            onClick={onClose}
            className={`rounded-lg p-2 text-gray-500 hover:bg-gray-100 ${
              collapsible ? "" : "lg:hidden"
            }`}
          >
            <X size={20} />
          </button>
        </div>

        {/* Current Workspace */}
        <div className="mx-4 mt-5 rounded-xl border border-orange-100 bg-orange-50 p-3">
          <p className="text-[10px] font-bold tracking-widest text-gray-500">
            CURRENT WORKSPACE
          </p>

          <div className="mt-2 flex items-center gap-2">
            <Store size={17} className="shrink-0 text-[#FF7200]" />

            <span
              className="truncate text-sm font-semibold text-gray-900"
              title={workspace.name}
            >
              {workspaceLoading
                ? "Loading workspace..."
                : workspace.name}
            </span>
          </div>

          <p className="mt-1 pl-6 text-xs text-gray-500">
            {workspaceLoading
              ? "Loading plan..."
              : workspace.plan}
          </p>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-6 overflow-y-auto px-4 py-6">
          {groups.map((group) => (
            <section key={group.label}>
              <p className="mb-3 px-3 text-[10px] font-bold tracking-widest text-gray-400">
                {group.label}
              </p>

              <div className="space-y-1">
                {group.items.map((item) => {
                  // Expandable My Website section
                  if (item.children) {
                    const Icon = item.Icon;
                    const isWebsiteActive =
                      location.pathname.startsWith(
                        "/dashboard/website"
                      );

                    return (
                      <div key={item.label}>
                        <button
                          type="button"
                          onClick={() =>
                            setWebsiteOpen((prev) => !prev)
                          }
                          className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition ${
                            isWebsiteActive
                              ? "bg-orange-50 text-[#FF7200]"
                              : "text-gray-600 hover:bg-orange-50 hover:text-[#FF7200]"
                          }`}
                        >
                          <Icon size={18} />
                          <span>{item.label}</span>
                        </button>

                        {websiteOpen && (
                          <div className="ml-5 mt-1 space-y-1 border-l border-orange-100 pl-3">
                            {item.children.map((child) => (
                              <NavLink
                                key={child.to}
                                to={child.to}
                                end
                                onClick={onClose}
                                className={({ isActive }) =>
                                  `block rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                                    isActive
                                      ? "bg-[#FF7200] text-white shadow-sm shadow-orange-200"
                                      : "text-gray-500 hover:bg-orange-50 hover:text-[#FF7200]"
                                  }`
                                }
                              >
                                {child.label}
                              </NavLink>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  }

                  // Normal sidebar links
                  const Icon = item.Icon;
                  if (
                    item.to === "/dashboard/notifications" &&
                    getStoredUser()?.canUseInbox === false
                  ) {
                    return null;
                  }
                  const openExternalInbox =
                    item.to === "/dashboard/notifications" &&
                    isSubdomainPortalsEnabled();

                  if (openExternalInbox) {
                    return (
                      <a
                        key={item.to}
                        href={buildPortalUrl("inbox", "/")}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={onClose}
                        className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-gray-600 transition hover:bg-orange-50 hover:text-[#FF7200]"
                      >
                        <Icon size={18} />
                        <span>{item.label}</span>
                      </a>
                    );
                  }

                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === "/dashboard"}
                      onClick={onClose}
                      className={linkClass}
                    >
                      <Icon size={18} />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </section>
          ))}
        </nav>

        {/* Logout */}
        <button
          onClick={onLogout}
          className="flex w-full items-center border-t border-gray-100 px-7 py-4 text-left text-sm font-medium text-gray-600 transition-colors duration-150 hover:bg-red-50 hover:text-red-600"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className="mr-3 h-5 w-5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9"
            />
          </svg>

          Log out
        </button>
      </aside>
    </>
  );
}
