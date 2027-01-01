// src/App.jsx

import { Navigate, Route, Routes, useLocation } from "react-router-dom";

import RequireAuth from "./components/RequireAuth";
import ExternalRedirect from "./components/ExternalRedirect";
import {
    buildPortalUrl,
    getHostType,
    isSubdomainPortalsEnabled,
} from "./utils/portalHost";

import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import PublicStore from "./pages/PublicStore";
import Signup from "./pages/Signup";
import GoogleCallback from "./pages/GoogleCallback";
import InboxPortal from "./pages/InboxPortal";

import TemplateEditor from "./features/editor/pages/TemplateEditorPage";
import LandingPage from "./pages/LandingPage";

// Business Dashboard
import DashboardLayout from "./components/BusinessDashboard/DashboardLayout";
import Overview from "./pages/BusinessDashboard/Overview";

import WebsiteOverview from "./pages/BusinessDashboard/Website/WebsiteOverview";
import Pages from "./pages/BusinessDashboard/Website/Pages";
import Domain from "./pages/BusinessDashboard/Website/Domain";
import DomainSettings from "./pages/BusinessDashboard/Website/DomainSettings";
import ManagePages from "./pages/BusinessDashboard/Website/ManagePages";
import SEOSettings from "./pages/BusinessDashboard/Website/SEOSettings";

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
import TemplateMarketplace from "./features/templates/marketplace/pages/MarketplacePage";
import TemplateDetails from "./features/templates/catalog/pages/TemplateDetailsPage";
import DashboardTemplatePreview from "./features/templates/marketplace/pages/TemplatePreviewPage";
import TemplateCheckout from "./features/templates/marketplace/pages/TemplateCheckoutPage";
import PurchaseSuccess from "./features/templates/marketplace/pages/PurchaseSuccessPage";
import PurchaseHistory from "./features/templates/marketplace/pages/PurchaseHistoryPage";
import PurchaseDetails from "./features/templates/marketplace/pages/PurchaseDetailsPage";

// Public Pages
import PublicTemplateDetails from "./features/templates/catalog/pages/PublicTemplateDetailsPage";
import Templates from "./features/templates/catalog/pages/TemplatesPage";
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
import StudioDashboard from "./features/admin-template-studio/pages/StudioDashboard";
import CreateStudioTemplate from "./features/admin-template-studio/pages/CreateTemplate";
import TemplateStudioPage from "./features/admin-template-studio/pages/TemplateStudioPage";

function PortalPathRedirect({ portal }) {
    const location = useLocation();
    const targetUrl = buildPortalUrl(
        portal,
        `${location.pathname}${location.search}${location.hash}`
    );
    return <ExternalRedirect to={targetUrl} />;
}

const renderAdminRoutes = ({ portalsEnabled }) => (
    <>
        <Route index element={<Dashboard />} />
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
            path="template-studio"
            element={
                portalsEnabled ? (
                    <ExternalRedirect to={buildPortalUrl("studio", "/")} />
                ) : (
                    <RequireAdminPermission permission="View Templates">
                        <StudioDashboard />
                    </RequireAdminPermission>
                )
            }
        />

        <Route
            path="template-studio/create"
            element={
                portalsEnabled ? (
                    <ExternalRedirect to={buildPortalUrl("studio", "/create")} />
                ) : (
                    <RequireAdminPermission permission="Create Templates">
                        <CreateStudioTemplate />
                    </RequireAdminPermission>
                )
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
            element={
                portalsEnabled ? (
                    <ExternalRedirect to={buildPortalUrl("inbox", "/")} />
                ) : (
                    <AdminNotifications />
                )
            }
        />
    </>
);

const renderBusinessRoutes = ({ portalsEnabled, fallbackTo = "/dashboard" }) => (
    <>
        <Route index element={<Overview />} />

        {/* Website */}
        <Route path="website" element={<WebsiteOverview />} />
        <Route path="website/pages" element={<Pages />} />
        <Route path="website/domain" element={<Domain />} />
        <Route path="website/domain/settings" element={<DomainSettings />} />
        <Route path="website/manage-pages" element={<ManagePages />} />
        <Route path="website/seo" element={<SEOSettings />} />

        {/* Products */}
        <Route path="products" element={<Products />} />
        <Route path="products/new" element={<AddProduct />} />
        <Route path="products/:id/edit" element={<EditProduct />} />

        {/* Orders */}
        <Route path="orders" element={<Orders />} />
        <Route path="orders/:id" element={<OrderDetails />} />

        {/* Customers */}
        <Route path="customers" element={<Customers />} />
        <Route path="customers/:id" element={<CustomerDetails />} />

        {/* Marketing */}
        <Route path="marketing" element={<Marketing />} />
        <Route path="marketing/coupons" element={<Coupons />} />
        <Route path="marketing/campaigns" element={<Campaigns />} />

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
        <Route
            path="notifications"
            element={
                portalsEnabled ? (
                    <ExternalRedirect to={buildPortalUrl("inbox", "/")} />
                ) : (
                    <BusinessNotificationsInbox />
                )
            }
        />

        {/* Settings */}
        <Route path="settings" element={<Settings />} />
        <Route path="settings/general" element={<GeneralSettings />} />
        <Route path="settings/profile" element={<ProfileSettings />} />
        <Route path="settings/security" element={<SecuritySettings />} />

        {/* Templates Marketplace */}
        <Route path="templates" element={<TemplateMarketplace />} />
        <Route path="templates/:templateId" element={<TemplateDetails />} />
        <Route
            path="templates/:templateId/checkout"
            element={<TemplateCheckout />}
        />
        <Route path="purchases" element={<PurchaseHistory />} />
        <Route
            path="purchases/success/:purchaseId"
            element={<PurchaseSuccess />}
        />
        <Route path="purchases/:purchaseId" element={<PurchaseDetails />} />

        {/* Support */}
        <Route path="support" element={<Support />} />

        {/* Dashboard Fallback */}
        <Route path="*" element={<Navigate to={fallbackTo} replace />} />
    </>
);

export default function App() {
    const hostname = window.location.hostname.toLowerCase();
    const hostType = getHostType(hostname);
    const portalsEnabled = isSubdomainPortalsEnabled(hostname);

    // 1. Tenant storefront routing (custom domains and <slug>.tandavv.in)
    if (hostType === "tenant") {
        return (
            <Routes>
                <Route
                    path="/product/:productId"
                    element={<PublicStore domainMode />}
                />
                <Route path="*" element={<PublicStore domainMode />} />
            </Routes>
        );
    }

    // 2. Notification Inbox Portal (inbox.tandavv.in — ONLY Notification Inbox)
    if (hostType === "inbox") {
        return (
            <Routes>
                <Route path="/login" element={<PortalPathRedirect portal="main" />} />
                <Route path="/signup" element={<PortalPathRedirect portal="main" />} />
                <Route path="/forgot-password" element={<PortalPathRedirect portal="main" />} />
                <Route path="/auth/google/callback" element={<PortalPathRedirect portal="main" />} />
                <Route
                    path="/"
                    element={
                        <RequireAuth>
                            <InboxPortal />
                        </RequireAuth>
                    }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        );
    }

    // 2.5 Admin Template Studio Portal (studio.tandavv.in)
    if (hostType === "studio") {
        return (
            <Routes>
                <Route path="/login" element={<PortalPathRedirect portal="main" />} />
                <Route path="/signup" element={<PortalPathRedirect portal="main" />} />
                <Route path="/forgot-password" element={<PortalPathRedirect portal="main" />} />
                <Route path="/auth/google/callback" element={<PortalPathRedirect portal="main" />} />

                <Route
                    path="/admin/template-studio"
                    element={<Navigate to="/" replace />}
                />
                <Route
                    path="/admin/template-studio/create"
                    element={<Navigate to="/create" replace />}
                />
                <Route
                    path="/"
                    element={
                        <RequireAuth allowedRoles={["superadmin", "subadmin"]}>
                            <RequireAdminPermission permission="View Templates">
                                <StudioDashboard />
                            </RequireAdminPermission>
                        </RequireAuth>
                    }
                />
                <Route
                    path="/create"
                    element={
                        <RequireAuth allowedRoles={["superadmin", "subadmin"]}>
                            <RequireAdminPermission permission="Create Templates">
                                <CreateStudioTemplate />
                            </RequireAdminPermission>
                        </RequireAuth>
                    }
                />
                <Route
                    path="/:templateId"
                    element={
                        <RequireAuth allowedRoles={["superadmin", "subadmin"]}>
                            <RequireAdminPermission permission="Edit Templates">
                                <TemplateStudioPage />
                            </RequireAdminPermission>
                        </RequireAuth>
                    }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        );
    }

    // 3. Super Admin & Sub-Admin Portal (admin.tandavv.in)
    if (hostType === "admin") {
        return (
            <Routes>
                <Route path="/login" element={<PortalPathRedirect portal="main" />} />
                <Route path="/signup" element={<PortalPathRedirect portal="main" />} />
                <Route path="/forgot-password" element={<PortalPathRedirect portal="main" />} />
                <Route path="/auth/google/callback" element={<PortalPathRedirect portal="main" />} />

                <Route
                    path="/admin/notifications"
                    element={<ExternalRedirect to={buildPortalUrl("inbox", "/")} />}
                />
                <Route
                    path="/notifications"
                    element={<ExternalRedirect to={buildPortalUrl("inbox", "/")} />}
                />
                <Route
                    path="/dashboard/*"
                    element={<PortalPathRedirect portal="dashboard" />}
                />

                <Route
                    path="/admin/template-studio"
                    element={<ExternalRedirect to={buildPortalUrl("studio", "/")} />}
                />
                <Route
                    path="/admin/template-studio/*"
                    element={<ExternalRedirect to={buildPortalUrl("studio", "/")} />}
                />
                <Route
                    path="/template-studio/*"
                    element={<ExternalRedirect to={buildPortalUrl("studio", "/")} />}
                />

                <Route
                    path="/admin"
                    element={
                        <RequireAuth allowedRoles={["superadmin", "subadmin"]}>
                            <SuperAdminLayout />
                        </RequireAuth>
                    }
                >
                    {renderAdminRoutes({ portalsEnabled: true })}
                </Route>

                <Route
                    path="/"
                    element={
                        <RequireAuth allowedRoles={["superadmin", "subadmin"]}>
                            <SuperAdminLayout />
                        </RequireAuth>
                    }
                >
                    {renderAdminRoutes({ portalsEnabled: true })}
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        );
    }

    // 4. Business Dashboard Portal (dashboard.tandavv.in)
    if (hostType === "dashboard") {
        return (
            <Routes>
                <Route path="/login" element={<PortalPathRedirect portal="main" />} />
                <Route path="/signup" element={<PortalPathRedirect portal="main" />} />
                <Route path="/forgot-password" element={<PortalPathRedirect portal="main" />} />
                <Route path="/auth/google/callback" element={<PortalPathRedirect portal="main" />} />

                <Route
                    path="/dashboard/notifications"
                    element={<ExternalRedirect to={buildPortalUrl("inbox", "/")} />}
                />
                <Route
                    path="/notifications"
                    element={<ExternalRedirect to={buildPortalUrl("inbox", "/")} />}
                />
                <Route
                    path="/admin/*"
                    element={<PortalPathRedirect portal="admin" />}
                />

                {/* Full-Page Dashboard Template Preview */}
                <Route
                    path="/dashboard/templates/:templateId/preview"
                    element={
                        <RequireAuth>
                            <DashboardTemplatePreview />
                        </RequireAuth>
                    }
                />

                {/* Template Editor */}
                <Route
                    path="/editor"
                    element={<Navigate to="/" replace />}
                />
                <Route
                    path="/editor/:storeId"
                    element={
                        <RequireAuth>
                            <TemplateEditor />
                        </RequireAuth>
                    }
                />

                {/* Business Dashboard mounted at /dashboard/* and root /* */}
                <Route
                    path="/dashboard"
                    element={
                        <RequireAuth>
                            <DashboardLayout />
                        </RequireAuth>
                    }
                >
                    {renderBusinessRoutes({
                        portalsEnabled: true,
                        fallbackTo: "/dashboard",
                    })}
                </Route>

                <Route
                    path="/"
                    element={
                        <RequireAuth>
                            <DashboardLayout />
                        </RequireAuth>
                    }
                >
                    {renderBusinessRoutes({
                        portalsEnabled: true,
                        fallbackTo: "/",
                    })}
                </Route>
            </Routes>
        );
    }

    // 5. Main Platform Host (tandavv.in / www.tandavv.in, or unified local dev on localhost)
    return (
        <Routes>
            {/* Public Landing Page */}
            <Route path="/" element={<LandingPage />} />

            {/* Public Marketing & Discovery Pages */}
            <Route path="/templates" element={<Templates />} />
            <Route
                path="/templates/:templateId"
                element={<PublicTemplateDetails />}
            />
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
            <Route path="/auth/google/callback" element={<GoogleCallback />} />

            {portalsEnabled ? (
                <>
                    {/* Redirect portal paths cleanly to dedicated subdomains */}
                    <Route
                        path="/dashboard/notifications"
                        element={
                            <ExternalRedirect to={buildPortalUrl("inbox", "/")} />
                        }
                    />
                    <Route
                        path="/admin/notifications"
                        element={
                            <ExternalRedirect to={buildPortalUrl("inbox", "/")} />
                        }
                    />
                    <Route
                        path="/admin/template-studio"
                        element={
                            <ExternalRedirect to={buildPortalUrl("studio", "/")} />
                        }
                    />
                    <Route
                        path="/admin/template-studio/*"
                        element={
                            <ExternalRedirect to={buildPortalUrl("studio", "/")} />
                        }
                    />
                    <Route
                        path="/dashboard/*"
                        element={<PortalPathRedirect portal="dashboard" />}
                    />
                    <Route
                        path="/admin/*"
                        element={<PortalPathRedirect portal="admin" />}
                    />
                </>
            ) : (
                <>
                    {/* Localhost Unified Admin & Dashboard Routes */}
                    <Route
                        path="/admin/template-studio/:templateId"
                        element={
                            <RequireAuth allowedRoles={["superadmin", "subadmin"]}>
                                <RequireAdminPermission permission="Edit Templates">
                                    <TemplateStudioPage />
                                </RequireAdminPermission>
                            </RequireAuth>
                        }
                    />
                    <Route
                        path="/admin"
                        element={
                            <RequireAuth allowedRoles={["superadmin", "subadmin"]}>
                                <SuperAdminLayout />
                            </RequireAuth>
                        }
                    >
                        {renderAdminRoutes({ portalsEnabled: false })}
                    </Route>

                    <Route
                        path="/dashboard/templates/:templateId/preview"
                        element={
                            <RequireAuth>
                                <DashboardTemplatePreview />
                            </RequireAuth>
                        }
                    />

                    <Route
                        path="/dashboard"
                        element={
                            <RequireAuth>
                                <DashboardLayout />
                            </RequireAuth>
                        }
                    >
                        {renderBusinessRoutes({
                            portalsEnabled: false,
                            fallbackTo: "/dashboard",
                        })}
                    </Route>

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
                </>
            )}

            {/* Public Customer Store (supports multi-page /s/:slug/*) */}
            <Route path="/s/:slug" element={<PublicStore />} />
            <Route path="/s/:slug/product/:productId" element={<PublicStore />} />
            <Route path="/s/:slug/*" element={<PublicStore />} />

            {/* Not Found */}
            <Route path="*" element={<NotFound />} />
        </Routes>
    );
}
