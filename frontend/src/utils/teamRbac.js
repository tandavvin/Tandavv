// utils/teamRbac.js

export const FALLBACK_TEAM_ROLES = [
  {
    id: "admin",
    label: "Store Admin",
    summary: "Full store & operations access (excluding billing & team authorization edits)",
  },
  {
    id: "manager",
    label: "Store Manager",
    summary: "Manage products, orders, website pages, marketing & analytics",
  },
  {
    id: "employee",
    label: "Employee",
    summary: "Handle daily catalog viewing, orders & customer lookups",
  },
  {
    id: "viewer",
    label: "Viewer",
    summary: "Read-only visibility across dashboard, store, orders & reports",
  },
];

export const FALLBACK_ROLE_PERMISSIONS = {
  admin: [
    "dashboard.view",
    "website.view",
    "website.edit",
    "pages.create",
    "pages.edit",
    "products.view",
    "products.create",
    "products.edit",
    "products.delete",
    "orders.view",
    "orders.update",
    "customers.view",
    "customers.manage",
    "marketing.manage",
    "team.view",
    "reports.view",
    "settings.manage",
  ],
  manager: [
    "dashboard.view",
    "website.view",
    "website.edit",
    "pages.edit",
    "products.view",
    "products.create",
    "products.edit",
    "orders.view",
    "orders.update",
    "customers.view",
    "marketing.manage",
    "reports.view",
  ],
  employee: [
    "dashboard.view",
    "products.view",
    "orders.view",
    "orders.update",
    "customers.view",
  ],
  viewer: [
    "dashboard.view",
    "website.view",
    "products.view",
    "orders.view",
    "customers.view",
    "reports.view",
  ],
};

export const FALLBACK_PERMISSION_CATALOG = [
  {
    category: "Dashboard",
    permissions: [{ key: "dashboard.view", label: "View Business Dashboard" }],
  },
  {
    category: "Website & Pages",
    permissions: [
      { key: "website.view", label: "View Website & Domain Status" },
      { key: "website.edit", label: "Edit Website Theme, Sections & Publish" },
      { key: "pages.create", label: "Create Store Pages" },
      { key: "pages.edit", label: "Edit Store Pages & SEO" },
    ],
  },
  {
    category: "Products",
    permissions: [
      { key: "products.view", label: "View Products" },
      { key: "products.create", label: "Add Products" },
      { key: "products.edit", label: "Edit Products" },
      { key: "products.delete", label: "Delete Products" },
    ],
  },
  {
    category: "Orders & Customers",
    permissions: [
      { key: "orders.view", label: "View Orders" },
      { key: "orders.update", label: "Update Orders" },
      { key: "customers.view", label: "View Storefront Customers" },
      { key: "customers.manage", label: "Create, Disable & Remove Store Customers" },
    ],
  },
  {
    category: "Marketing & Analytics",
    permissions: [
      { key: "marketing.manage", label: "Manage Marketing & Coupons" },
      { key: "reports.view", label: "View Analytics & Reports" },
    ],
  },
  {
    category: "Team & Settings",
    permissions: [
      { key: "team.view", label: "View Team Directory (Read-Only)" },
      { key: "settings.manage", label: "Manage Store Settings" },
    ],
  },
];
