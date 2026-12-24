// components/BusinessDashboard/Sidebar.jsx

import { useCallback, useEffect, useMemo, useState } from "react";
import { NavLink, Link, useLocation } from "react-router-dom";

import {
  LayoutDashboard,
  Globe,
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
  Sparkles,
  AlertTriangle,
} from "lucide-react";

import { apiFetch, getStoredUser } from "../../utils/api";
import { buildPortalUrl, isSubdomainPortalsEnabled } from "../../utils/portalHost";

const DEFAULT_PLAN_CAPABILITIES = {
  starter: {
    planId: "starter",
    planName: "Starter Plan",
    allowSubdomain: false,
    allowCustomDomain: false,
    allowTeamManagement: false,
    allowSeo: true,
    seoLevel: "basic",
    maxStores: 1,
    maxProducts: 10,
  },
  pro: {
    planId: "pro",
    planName: "Pro Storefront Plan",
    allowSubdomain: true,
    allowCustomDomain: false,
    allowTeamManagement: false,
    allowSeo: true,
    seoLevel: "advanced",
    maxStores: 1,
    maxProducts: null,
  },
  business_growth: {
    planId: "business_growth",
    planName: "Business Growth Plan",
    allowSubdomain: true,
    allowCustomDomain: true,
    allowTeamManagement: true,
    allowSeo: true,
    seoLevel: "advanced",
    maxStores: 3,
    maxProducts: null,
  },
};

const formatPlanName = (plan, customName = "") => {
  if (customName && String(customName).trim()) {
    const trimmed = String(customName).trim();
    return /plan$/i.test(trimmed) ? trimmed : `${trimmed} Plan`;
  }

  const plans = {
    starter: "Starter Plan",
    pro: "Pro Storefront Plan",
    business_growth: "Business Growth Plan",
    free: "Free Plan",
  };

  if (!plan) return "Starter Plan";

  return (
    plans[String(plan).toLowerCase()] ||
    `${String(plan).replace(/[_-]/g, " ")} Plan`
  );
};

const buildWorkspaceFromStore = (store, ent = null) => {
  if (!store?._id) {
    return {
      hasStore: false,
      storeId: "",
      name: "No Storefront Yet",
      slug: "",
      templateId: "modern-store",
      planId: "starter",
      planLabel: "No Template Selected",
      allowSubdomain: false,
      allowCustomDomain: false,
      allowTeamManagement: false,
      allowSeo: false,
      seoLevel: "none",
      maxStores: 0,
      maxProducts: 0,
      isInGracePeriod: false,
      graceDaysRemaining: 0,
      isDowngraded: false,
      isOwner: true,
      accessRole: "owner",
      accessPermissions: [],
    };
  }

  const normalizedPlan = String(
    ent?.effectivePlan || store.plan || "starter"
  ).toLowerCase();
  const fallback =
    DEFAULT_PLAN_CAPABILITIES[normalizedPlan] || DEFAULT_PLAN_CAPABILITIES.starter;

  return {
    hasStore: true,
    storeId: String(store._id),
    name: store.storeName || "My Storefront",
    slug: store.slug || "",
    templateId:
      store.templateId && store.templateId !== "default"
        ? store.templateId
        : "modern-store",
    planId: normalizedPlan,
    planLabel: formatPlanName(normalizedPlan, ent?.planName),
    allowSubdomain: ent ? Boolean(ent.allowSubdomain) : fallback.allowSubdomain,
    allowCustomDomain: ent
      ? Boolean(ent.allowCustomDomain)
      : fallback.allowCustomDomain,
    allowTeamManagement: ent
      ? Boolean(ent.allowTeamManagement)
      : fallback.allowTeamManagement,
    allowSeo: ent ? ent.allowSeo !== false : fallback.allowSeo,
    seoLevel: ent?.seoLevel || fallback.seoLevel,
    maxStores: Number(ent?.maxStores || fallback.maxStores || 1),
    maxProducts:
      ent && ent.maxProducts !== undefined
        ? ent.maxProducts
        : fallback.maxProducts,
    isInGracePeriod: Boolean(ent?.isInGracePeriod),
    graceDaysRemaining: Number(ent?.graceDaysRemaining || 0),
    isDowngraded: Boolean(ent?.isDowngraded),
    isOwner: store.isStoreOwner !== false,
    accessRole: store.accessRole || (store.isStoreOwner === false ? "employee" : "owner"),
    accessPermissions: Array.isArray(store.accessPermissions)
      ? store.accessPermissions
      : [],
  };
};

const hasWorkspacePerm = (workspace, ...perms) => {
  if (workspace.isOwner !== false) return true;
  const set = new Set(workspace.accessPermissions || []);
  return perms.some((p) => set.has(p));
};

export default function Sidebar({
  open,
  collapsible = false,
  onClose,
  onLogout,
}) {
  const location = useLocation();

  const [workspace, setWorkspace] = useState(() => buildWorkspaceFromStore(null));
  const [workspaceLoading, setWorkspaceLoading] = useState(true);

  const isWebsiteRoute = location.pathname.startsWith("/dashboard/website");
  const [websiteManualOpen, setWebsiteManualOpen] = useState(null);
  const websiteOpen =
    websiteManualOpen !== null ? websiteManualOpen : isWebsiteRoute;

  const refreshWorkspace = useCallback(async () => {
    try {
      const response = await apiFetch("/config");
      const store = response?.data || null;

      if (!store?._id) {
        setWorkspace(buildWorkspaceFromStore(null));
        return;
      }

      const entRes = await apiFetch(
        `/subscriptions/store/${encodeURIComponent(store._id)}/entitlements`
      ).catch(() => null);

      setWorkspace(buildWorkspaceFromStore(store, entRes?.data || null));
    } catch (error) {
      console.error("Failed to load workspace information:", error);
    } finally {
      setWorkspaceLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    apiFetch("/config")
      .then(async (response) => {
        if (!active) return;
        const store = response?.data || null;

        if (!store?._id) {
          setWorkspace(buildWorkspaceFromStore(null));
          return;
        }

        const entRes = await apiFetch(
          `/subscriptions/store/${encodeURIComponent(store._id)}/entitlements`
        ).catch(() => null);

        if (!active) return;
        setWorkspace(buildWorkspaceFromStore(store, entRes?.data || null));
      })
      .catch((error) => {
        console.error("Failed to load workspace information:", error);
      })
      .finally(() => {
        if (active) {
          setWorkspaceLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [location.pathname]);

  useEffect(() => {
    const onWorkspaceUpdated = () => {
      refreshWorkspace();
    };
    window.addEventListener("tandavv:workspace-updated", onWorkspaceUpdated);
    return () => {
      window.removeEventListener("tandavv:workspace-updated", onWorkspaceUpdated);
    };
  }, [refreshWorkspace]);

  const groups = useMemo(() => {
    const canUseInbox = getStoredUser()?.canUseInbox !== false;

    if (!workspaceLoading && !workspace.hasStore) {
      return [
        {
          label: "WORKSPACE",
          items: [
            { label: "Overview", to: "/dashboard", Icon: LayoutDashboard },
            ...(canUseInbox
              ? [{ label: "Inbox", to: "/dashboard/notifications", Icon: Inbox }]
              : []),
            { label: "Templates", to: "/dashboard/templates", Icon: LayoutTemplate },
            { label: "Purchases", to: "/dashboard/purchases", Icon: Receipt },
          ],
        },
        {
          label: "ACCOUNT",
          items: [
            { label: "Billing", to: "/dashboard/billing", Icon: CreditCard },
            { label: "Settings", to: "/dashboard/settings", Icon: Settings },
            { label: "Help & Support", to: "/dashboard/support", Icon: Headset },
          ],
        },
      ];
    }

    const domainChildLabel =
      workspace.allowSubdomain || workspace.allowCustomDomain
        ? "Domains"
        : "Site URL";

    const domainBadge = workspace.allowCustomDomain
      ? "Custom"
      : workspace.allowSubdomain
        ? "Subdomain"
        : "/s/:slug";

    const canViewDashboard = hasWorkspacePerm(workspace, "dashboard.view");
    const canViewWebsite = hasWorkspacePerm(
      workspace,
      "website.view",
      "website.edit",
      "pages.create",
      "pages.edit"
    );
    const canEditPages = hasWorkspacePerm(
      workspace,
      "pages.edit",
      "pages.create",
      "website.edit"
    );
    const canViewProducts = hasWorkspacePerm(
      workspace,
      "products.view",
      "products.create",
      "products.edit",
      "products.delete"
    );
    const canViewOrders = hasWorkspacePerm(workspace, "orders.view", "orders.update");
    const canViewCustomers = hasWorkspacePerm(
      workspace,
      "customers.view",
      "customers.manage"
    );
    const canManageMarketing = hasWorkspacePerm(workspace, "marketing.manage");
    const canViewReports = hasWorkspacePerm(workspace, "reports.view");
    const canViewTeam = workspace.isOwner || hasWorkspacePerm(workspace, "team.view");
    const canManageSettings = hasWorkspacePerm(workspace, "settings.manage");

    const websiteChildren = [
      ...(canViewWebsite
        ? [{ label: "Website Overview", to: "/dashboard/website" }]
        : []),
      ...(canEditPages ? [{ label: "Pages", to: "/dashboard/website/pages" }] : []),
      ...(workspace.isOwner || hasWorkspacePerm(workspace, "website.view", "website.edit")
        ? [{ label: domainChildLabel, to: "/dashboard/website/domain", badge: domainBadge }]
        : []),
      ...(workspace.allowSeo &&
      workspace.seoLevel !== "none" &&
      (workspace.isOwner || hasWorkspacePerm(workspace, "website.edit", "pages.edit"))
        ? [
            {
              label: "SEO Settings",
              to: "/dashboard/website/seo",
              badge: workspace.seoLevel === "advanced" ? "Advanced" : "Basic",
            },
          ]
        : []),
    ];

    const growBusinessItems = [
      ...(canManageMarketing
        ? [{ label: "Marketing", to: "/dashboard/marketing", Icon: Megaphone }]
        : []),
      ...(workspace.planId !== "starter" && canViewReports
        ? [
            {
              label: "Analytics",
              to: "/dashboard/analytics",
              Icon: ChartNoAxesCombined,
            },
          ]
        : []),
      ...(canViewTeam
        ? [
            {
              label: "Team Management",
              to: "/dashboard/team",
              Icon: UserRoundCog,
            },
          ]
        : []),
      ...(workspace.isOwner
        ? [{ label: "Billing", to: "/dashboard/billing", Icon: CreditCard }]
        : []),
    ];

    const workspaceItems = [
      ...(canViewDashboard
        ? [{ label: "Overview", to: "/dashboard", Icon: LayoutDashboard }]
        : []),
      ...(canUseInbox
        ? [{ label: "Inbox", to: "/dashboard/notifications", Icon: Inbox }]
        : []),
      ...(websiteChildren.length > 0
        ? [
            {
              label: "My Website",
              Icon: Globe,
              children: websiteChildren,
            },
          ]
        : []),
      ...(canViewProducts
        ? [
            {
              label: "Products",
              to: "/dashboard/products",
              Icon: Package,
              badge:
                workspace.maxProducts !== null && workspace.maxProducts > 0
                  ? `Max ${workspace.maxProducts}`
                  : null,
            },
          ]
        : []),
      ...(canViewOrders
        ? [{ label: "Orders", to: "/dashboard/orders", Icon: ShoppingCart }]
        : []),
      ...(canViewCustomers
        ? [{ label: "Customers", to: "/dashboard/customers", Icon: Users }]
        : []),
      ...(workspace.isOwner
        ? [
            { label: "Templates", to: "/dashboard/templates", Icon: LayoutTemplate },
            { label: "Purchases", to: "/dashboard/purchases", Icon: Receipt },
          ]
        : []),
    ];

    const sections = [
      {
        label: "WORKSPACE",
        items: workspaceItems,
      },
    ];

    if (growBusinessItems.length > 0) {
      sections.push({
        label: "GROW YOUR BUSINESS",
        items: growBusinessItems,
      });
    }

    sections.push({
      label: "PREFERENCES",
      items: [
        ...(canManageSettings
          ? [{ label: "Settings", to: "/dashboard/settings", Icon: Settings }]
          : []),
        { label: "Help & Support", to: "/dashboard/support", Icon: Headset },
      ],
    });

    return sections;
  }, [workspace, workspaceLoading]);

  const planSummaryText = useMemo(() => {
    if (!workspace.hasStore) return "";
    const parts = [];
    if (workspace.maxStores > 1) {
      parts.push(`Up to ${workspace.maxStores} stores`);
    }
    parts.push(
      workspace.maxProducts === null
        ? "Unlimited products"
        : `${workspace.maxProducts} products`
    );
    parts.push(
      workspace.allowCustomDomain
        ? "Custom domain"
        : workspace.allowSubdomain
          ? "Subdomain"
          : "/s/:slug URL"
    );
    return parts.join(" · ");
  }, [workspace]);

  const linkClass = ({ isActive }) =>
    `flex items-center justify-between gap-2 rounded-xl px-3 py-3 text-sm font-medium transition ${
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

        {/* Current Workspace & Template Plan */}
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
              {workspaceLoading ? "Loading workspace..." : workspace.name}
            </span>
          </div>

          <p className="mt-1 pl-6 text-xs font-medium text-gray-700">
            {workspaceLoading ? "Loading plan..." : workspace.planLabel}
          </p>

          {!workspaceLoading && workspace.hasStore && !workspace.isOwner && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 pl-6">
              <span className="inline-block rounded-full bg-orange-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                Team · {workspace.accessRole}
              </span>
              <span className="text-[10px] font-medium text-gray-500">
                {workspace.accessPermissions.length} perms
              </span>
            </div>
          )}

          {!workspaceLoading && workspace.hasStore && (
            <>
              <p className="mt-1 pl-6 text-[10px] leading-relaxed text-gray-500">
                {planSummaryText}
              </p>

              {workspace.isInGracePeriod && (
                <p className="mt-1.5 inline-flex items-center gap-1 pl-6 text-[10px] font-semibold text-amber-700">
                  <AlertTriangle size={11} />
                  Grace period ({workspace.graceDaysRemaining}d left)
                </p>
              )}

              {workspace.isOwner && !workspace.allowCustomDomain && (
                <div className="mt-2 pl-6">
                  <Link
                    to={`/dashboard/templates/${encodeURIComponent(
                      workspace.templateId
                    )}/checkout?storeId=${encodeURIComponent(
                      workspace.storeId
                    )}&mode=upgrade`}
                    onClick={onClose}
                    className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-[#EA580C] shadow-xs ring-1 ring-orange-200 transition hover:bg-orange-100"
                  >
                    <Sparkles size={11} />
                    Upgrade Plan
                  </Link>
                </div>
              )}
            </>
          )}

          {!workspaceLoading && !workspace.hasStore && (
            <div className="mt-2 pl-6">
              <Link
                to="/dashboard/templates"
                onClick={onClose}
                className="inline-flex items-center gap-1 rounded-lg bg-[#FF7200] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-orange-600"
              >
                Choose Template →
              </Link>
            </div>
          )}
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
                      location.pathname.startsWith("/dashboard/website");

                    return (
                      <div key={item.label}>
                        <button
                          type="button"
                          onClick={() => setWebsiteManualOpen(!websiteOpen)}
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
                                  `flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                                    isActive
                                      ? "bg-[#FF7200] text-white shadow-sm shadow-orange-200"
                                      : "text-gray-500 hover:bg-orange-50 hover:text-[#FF7200]"
                                  }`
                                }
                              >
                                {({ isActive }) => (
                                  <>
                                    <span className="truncate">{child.label}</span>
                                    {child.badge && (
                                      <span
                                        className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                                          isActive
                                            ? "bg-white/20 text-white"
                                            : "bg-gray-100 text-gray-500"
                                        }`}
                                      >
                                        {child.badge}
                                      </span>
                                    )}
                                  </>
                                )}
                              </NavLink>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  }

                  const Icon = item.Icon;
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
                      {({ isActive }) => (
                        <>
                          <span className="flex min-w-0 items-center gap-3">
                            <Icon size={18} className="shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </span>
                          {item.badge && (
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                isActive
                                  ? "bg-white/20 text-white"
                                  : "bg-orange-50 text-[#EA580C]"
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                        </>
                      )}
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
