//src/App.jsx

import { Navigate, Route, Routes } from "react-router-dom";

import RequireAuth from "./components/RequireAuth";

import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import PublicStore from "./pages/PublicStore";
import Signup from "./pages/Signup";
import GoogleCallback from "./pages/GoogleCallback";

import TemplateEditor from "./Editor/TemplateEditor";
import LandingPage from "./pages/LandingPage";

// Business Dashboard
import DashboardLayout from "./components/BusinessDashboard/DashboardLayout";
import Overview from "./pages/BusinessDashboard/Overview";

import WebsiteOverview from "./pages/BusinessDashboard/Website/WebsiteOverview";
import Pages from "./pages/BusinessDashboard/Website/Pages";
import Domain from "./pages/BusinessDashboard/Website/Domain";
import DomainSettings from "./pages/BusinessDashboard/Website/DomainSettings";
import ManagePages from "./pages/BusinessDashboard/Website/ManagePages";

import Products from "./pages/BusinessDashboard/Products/Products";
import AddProduct from "./pages/BusinessDashboard/Products/AddProduct";
import EditProduct from "./pages/BusinessDashboard/Products/EditProduct";

import Orders from "./pages/BusinessDashboard/Orders/Orders";
import OrderDetails from "./pages/BusinessDashboard/Orders/OrderDetails";

import Customers from "./pages/BusinessDashboard/Customers/Customers";
import CustomerDetails from "./pages/BusinessDashboard/Customers/CustomerDetails";

import Marketing from "./pages/BusinessDashboard/Marketing/Marketing";
import Coupons from "./pages/BusinessDashboard/Marketing/Coupons";
import Campaigns from "./pages/BusinessDashboard/Marketing/Campaigns";

import TeamManagement from "./pages/BusinessDashboard/Team/TeamManagement";
import InviteMember from "./pages/BusinessDashboard/Team/InviteMember";
import EditMember from "./pages/BusinessDashboard/Team/EditMember";

import Analytics from "./pages/BusinessDashboard/Analytics/Analytics";
import Billing from "./pages/BusinessDashboard/Billing/Billing";
import InvoiceHistory from "./pages/BusinessDashboard/Billing/InvoiceHistory";
import InvoiceDetails from "./pages/BusinessDashboard/Billing/InvoiceDetails";
import PaymentHistory from "./pages/BusinessDashboard/Billing/PaymentHistory";

import Settings from "./pages/BusinessDashboard/Settings/Settings";
import GeneralSettings from "./pages/BusinessDashboard/Settings/GeneralSettings";
import ProfileSettings from "./pages/BusinessDashboard/Settings/ProfileSettings";
import SecuritySettings from "./pages/BusinessDashboard/Settings/SecuritySettings";

import Support from "./pages/BusinessDashboard/Support/Support";
import BusinessNotificationsInbox from "./pages/BusinessDashboard/Notifications/Inbox";
import TemplateMarketplace from "./pages/BusinessDashboard/Templates/TemplateMarketplace";
import TemplateDetails from "./pages/BusinessDashboard/Templates/TemplateDetails";
import DashboardTemplatePreview from "./pages/BusinessDashboard/Templates/TemplatePreview";
import TemplateCheckout from "./pages/BusinessDashboard/Templates/TemplateCheckout";
import PurchaseSuccess from "./pages/BusinessDashboard/Templates/PurchaseSuccess";
import PurchaseHistory from "./pages/BusinessDashboard/Templates/PurchaseHistory";
import PurchaseDetails from "./pages/BusinessDashboard/Templates/PurchaseDetails";

// Public Pages
import PublicTemplateDetails from "./pages/PublicTemplateDetails";
import Templates from "./pages/Templates";
import Pricing from "./pages/Pricing";
import About from "./pages/About";

// Super Admin
import SuperAdminLayout from "./admin/layouts/SuperAdminLayout";
import RequireAdminPermission from "./admin/components/RequireAdminPermission";
import Dashboard from "./admin/pages/Dashboard";
import SubAdminList from "./admin/pages/SubAdmins/SubAdminList";
import SubAdminForm from "./admin/pages/SubAdmins/SubAdminForm";
import Permissions from "./admin/pages/Permissions";
import SubAdminDetails from "./admin/pages/SubAdmins/SubAdminDetails";
import Users from "./admin/pages/Users";
import ForgotPassword from "./pages/ForgetPassword";
import Stores from "./admin/pages/Stores";
import AdminProducts from "./admin/pages/Products";
import DomainManagement from "./admin/pages/DomainManagement";
import AdminTemplates from "./admin/pages/Templates";
import AdminSubscriptions from "./admin/pages/Subscriptions";
import AdminPayments from "./admin/pages/Payments";
import AdminNotifications from "./admin/pages/Notifications";





//identify whether the visitor is on the main TANDAVV website or a tenant domain
const PLATFORM_HOSTS = new Set(
    (
        import.meta.env.VITE_PLATFORM_HOSTS ||
        "tandavv.in,www.tandavv.in,localhost,127.0.0.1"
    )
        .split(",")
        .map((host) => host.trim().toLowerCase())
        .filter(Boolean)
);

const RESERVED_SUBDOMAINS = new Set([
    "www",
    "api",
    "admin",
    "app",
    "dashboard",
    "mail",
    "support",
    "status",
    "cdn",
    "assets",
    "static",
]);

function isPlatformHost(hostname) {
    if (PLATFORM_HOSTS.has(hostname)) {
        return true;
    }

    if (hostname.endsWith(".tandavv.in")) {
        const subdomain = hostname.slice(
            0,
            -".tandavv.in".length
        );

        return RESERVED_SUBDOMAINS.has(subdomain);
    }

    return false;
}


export default function App() {

    const hostname = window.location.hostname.toLowerCase();
    const isMainWebsite = isPlatformHost(hostname);

    // Tenant storefront routing
    if (!isMainWebsite) {
        return (
            <Routes>
                {/* Product details on customer domains */}
                <Route
                    path="/product/:productId"
                    element={<PublicStore domainMode />}
                />

                {/* Store homepage and future nested pages */}
                <Route
                    path="*"
                    element={<PublicStore domainMode />}
                />
            </Routes>
        );
    }


    return (
        <Routes>

            {/* Public Landing Page */}
            <Route path="/" element={<LandingPage />} />

            {/* Public Marketing & Discovery Pages */}
            <Route path="/templates" element={<Templates />} />
            <Route path="/templates/:templateId" element={<PublicTemplateDetails />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/about" element={<About />} />

            {/* Public Template Preview */}
            <Route
                path="/templates/preview/:templateId"
                element={<DashboardTemplatePreview mode="public" />}
            />

            <Route
                path="/templates/:templateId/preview"
                element={<DashboardTemplatePreview mode="public" />}
            />

            {/* Authentication */}
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />

            {/* Google OAuth Callback */}
            <Route
                path="/auth/google/callback"
                element={<GoogleCallback />}
            />

            {/* Super Admin / Sub Admin Routes */}
            <Route
                path="/admin"
                element={
                    <RequireAuth allowedRoles={["superadmin", "subadmin"]}>
                        <SuperAdminLayout />
                    </RequireAuth>
                }
            >
                <Route index element={<Navigate to="dashboard" replace />} />

                <Route path="dashboard" element={<Dashboard />} />

                <Route
                    path="sub-admins"
                    element={
                        <RequireAdminPermission superAdminOnly>
                            <SubAdminList />
                        </RequireAdminPermission>
                    }
                />

                <Route
                    path="sub-admins/create"
                    element={
                        <RequireAdminPermission superAdminOnly>
                            <SubAdminForm />
                        </RequireAdminPermission>
                    }
                />

                <Route
                    path="sub-admins/view/:subAdminId"
                    element={
                        <RequireAdminPermission superAdminOnly>
                            <SubAdminDetails />
                        </RequireAdminPermission>
                    }
                />

                <Route
                    path="sub-admins/edit/:subAdminId"
                    element={
                        <RequireAdminPermission superAdminOnly>
                            <SubAdminForm />
                        </RequireAdminPermission>
                    }
                />

                <Route
                    path="permissions"
                    element={
                        <RequireAdminPermission superAdminOnly>
                            <Permissions />
                        </RequireAdminPermission>
                    }
                />

                <Route
                    path="users"
                    element={
                        <RequireAdminPermission permission="View Users">
                            <Users />
                        </RequireAdminPermission>
                    }
                />

                <Route
                    path="stores"
                    element={
                        <RequireAdminPermission permission="View Stores">
                            <Stores />
                        </RequireAdminPermission>
                    }
                />

                <Route
                    path="domains"
                    element={
                        <RequireAdminPermission superAdminOnly>
                            <DomainManagement />
                        </RequireAdminPermission>
                    }
                />

                <Route
                    path="templates"
                    element={
                        <RequireAdminPermission permission="View Templates">
                            <AdminTemplates />
                        </RequireAdminPermission>
                    }
                />

                <Route
                    path="products"
                    element={
                        <RequireAdminPermission permission="View Products">
                            <AdminProducts />
                        </RequireAdminPermission>
                    }
                />

                <Route
                    path="subscriptions"
                    element={
                        <RequireAdminPermission permission="View Subscriptions">
                            <AdminSubscriptions />
                        </RequireAdminPermission>
                    }
                />

                <Route
                    path="payments"
                    element={
                        <RequireAdminPermission permission="View Payments">
                            <AdminPayments />
                        </RequireAdminPermission>
                    }
                />

                <Route
                    path="notifications"
                    element={<AdminNotifications />}
                />

            </Route>

            {/* Full-Page Dashboard Template Preview (Read-Only) */}
            <Route
                path="/dashboard/templates/:templateId/preview"
                element={
                    <RequireAuth>
                        <DashboardTemplatePreview />
                    </RequireAuth>
                }
            />

            {/* Protected Business Dashboard */}
            <Route
                path="/dashboard"
                element={
                    <RequireAuth>
                        <DashboardLayout />
                    </RequireAuth>
                }
            >
                <Route index element={<Overview />} />

                {/* Website */}
                <Route path="website" element={<WebsiteOverview />} />
                <Route path="website/pages" element={<Pages />} />
                <Route path="website/domain" element={<Domain />} />
                <Route
                    path="website/domain/settings"
                    element={<DomainSettings />}
                />
                <Route
                    path="website/manage-pages"
                    element={<ManagePages />}
                />

                {/* Products */}
                <Route path="products" element={<Products />} />
                <Route path="products/new" element={<AddProduct />} />
                <Route path="products/:id/edit" element={<EditProduct />} />

                {/* Orders */}
                <Route path="orders" element={<Orders />} />
                <Route path="orders/:id" element={<OrderDetails />} />

                {/* Customers */}
                <Route path="customers" element={<Customers />} />
                <Route
                    path="customers/:id"
                    element={<CustomerDetails />}
                />

                {/* Marketing */}
                <Route path="marketing" element={<Marketing />} />
                <Route path="marketing/coupons" element={<Coupons />} />
                <Route
                    path="marketing/campaigns"
                    element={<Campaigns />}
                />

                {/* Team Management */}
                <Route path="team" element={<TeamManagement />} />
                <Route path="team/invite" element={<InviteMember />} />
                <Route path="team/:id/edit" element={<EditMember />} />

                {/* Analytics */}
                <Route path="analytics" element={<Analytics />} />

                {/* Billing */}
                <Route path="billing" element={<Billing />} />
                <Route path="billing/invoices" element={<InvoiceHistory />} />
                <Route path="billing/invoices/:invoiceId" element={<InvoiceDetails />} />
                <Route path="billing/payment-history" element={<PaymentHistory />} />

                {/* Notification Inbox */}
                <Route path="notifications" element={<BusinessNotificationsInbox />} />

                {/* Settings */}
                <Route path="settings" element={<Settings />} />
                <Route
                    path="settings/general"
                    element={<GeneralSettings />}
                />
                <Route
                    path="settings/profile"
                    element={<ProfileSettings />}
                />
                <Route
                    path="settings/security"
                    element={<SecuritySettings />}
                />

                {/* Templates Marketplace */}
                <Route path="templates" element={<TemplateMarketplace />} />
                <Route path="templates/:templateId" element={<TemplateDetails />} />
                <Route path="templates/:templateId/checkout" element={<TemplateCheckout />} />
                <Route path="purchases" element={<PurchaseHistory />} />
                <Route path="purchases/success/:purchaseId" element={<PurchaseSuccess />} />
                <Route path="purchases/:purchaseId" element={<PurchaseDetails />} />

                {/* Support */}
                <Route path="support" element={<Support />} />

                {/* Dashboard Fallback */}
                <Route
                    path="*"
                    element={<Navigate to="/dashboard" replace />}
                />
            </Route>

            {/* Template Editor */}
            <Route
                path="/editor"
                element={<Navigate to="/dashboard" replace />}
            />

            <Route
                path="/editor/:storeId"
                element={
                    <RequireAuth>
                        <TemplateEditor />
                    </RequireAuth>
                }
            />

            {/* Public Customer Store */}
            <Route path="/s/:slug" element={<PublicStore />} />
            <Route path="/s/:slug/product/:productId" element={<PublicStore />} />

            {/* Not Found */}
            <Route path="*" element={<NotFound />} />

        </Routes>
    );
}
