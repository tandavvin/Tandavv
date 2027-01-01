# Frontend File Structure

```text
frontend/
├── .vscode/
│   └── settings.json
├── public/
│   ├── android-chrome-192x192.png
│   ├── android-chrome-512x512.png
│   ├── apple-touch-icon.png
│   ├── favicon.ico
│   ├── favicon-16x16.png
│   ├── favicon-32x32.png
│   ├── favicon-48x48.png
│   ├── googled503f0a8183950fc.html
│   ├── llms.txt
│   ├── logo.png
│   ├── logo192.png
│   ├── logo512.png
│   ├── logo-transparent.png
│   ├── og-image.png
│   ├── robots.txt
│   ├── site.webmanifest
│   └── sitemap.xml
├── src/
│   ├── admin/
│   │   ├── components/
│   │   │   ├── AdminHeader.jsx
│   │   │   ├── AdminSidebar.jsx
│   │   │   ├── RequireAdminPermission.jsx
│   │   │   └── StatCard.jsx
│   │   ├── constants/
│   │   │   └── permissions.js
│   │   ├── layouts/
│   │   │   └── SuperAdminLayout.jsx
│   │   └── pages/
│   │       ├── SubAdmins/
│   │       │   ├── SubAdminDetails.jsx
│   │       │   ├── SubAdminForm.jsx
│   │       │   └── SubAdminList.jsx
│   │       ├── Dashboard.jsx
│   │       ├── DomainManagement.jsx
│   │       ├── Notifications.jsx
│   │       ├── Payments.jsx
│   │       ├── Permissions.jsx
│   │       ├── Products.jsx
│   │       ├── Settings.jsx
│   │       ├── Stores.jsx
│   │       ├── Subscriptions.jsx
│   │       ├── Templates.jsx
│   │       └── Users.jsx
│   ├── components/
│   │   ├── BusinessDashboard/
│   │   │   ├── Billing/
│   │   │   │   ├── BillingNavTabs.jsx
│   │   │   │   ├── BillingProfileForm.jsx
│   │   │   │   ├── CancelSubscriptionModal.jsx
│   │   │   │   └── SubscriptionStatusBadge.jsx
│   │   │   ├── ConfirmModal.jsx
│   │   │   ├── DashboardChart.jsx
│   │   │   ├── DashboardLayout.jsx
│   │   │   ├── FormPage.jsx
│   │   │   ├── Header.jsx
│   │   │   ├── RecentActivity.jsx
│   │   │   ├── ResourcePage.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── StatCard.jsx
│   │   │   ├── TeamMemberCard.jsx
│   │   │   └── TeamPermissionMatrix.jsx
│   │   ├── Notifications/
│   │   │   └── InternalInbox.jsx
│   │   ├── StoreAuth/
│   │   │   └── StoreAuthModal.jsx
│   │   ├── ExternalRedirect.jsx
│   │   ├── OrganizationSchema.jsx
│   │   ├── RequireAuth.jsx
│   │   └── SEO.jsx
│   ├── features/
│   │   ├── admin-template-studio/
│   │   │   ├── add-panel/
│   │   │   │   ├── AddPanel.jsx
│   │   │   │   ├── ContainersTab.jsx
│   │   │   │   ├── ElementsTab.jsx
│   │   │   │   └── SectionsTab.jsx
│   │   │   ├── api-library/
│   │   │   │   ├── ApiLibraryPanel.jsx
│   │   │   │   ├── apiRegistryService.js
│   │   │   │   └── responseMapper.js
│   │   │   ├── canvas/
│   │   │   │   ├── CanvasElement.jsx
│   │   │   │   ├── CanvasRenderer.jsx
│   │   │   │   ├── DragDropManager.js
│   │   │   │   └── SelectionOverlay.jsx
│   │   │   ├── components/
│   │   │   │   ├── StudioCanvas.jsx
│   │   │   │   ├── StudioHeader.jsx
│   │   │   │   ├── StudioLayout.jsx
│   │   │   │   ├── StudioLeftPanel.jsx
│   │   │   │   ├── StudioRightPanel.jsx
│   │   │   │   └── StudioToolbar.jsx
│   │   │   ├── navigator/
│   │   │   │   ├── NavigatorNode.jsx
│   │   │   │   ├── NavigatorTree.jsx
│   │   │   │   └── navigatorUtils.js
│   │   │   ├── pages/
│   │   │   │   ├── CreateTemplate.jsx
│   │   │   │   ├── StudioDashboard.jsx
│   │   │   │   └── TemplateStudioPage.jsx
│   │   │   ├── properties/
│   │   │   │   ├── ActionProperties.jsx
│   │   │   │   ├── AdvancedProperties.jsx
│   │   │   │   ├── ContentProperties.jsx
│   │   │   │   ├── DataProperties.jsx
│   │   │   │   ├── DynamicFieldRenderer.jsx
│   │   │   │   ├── LayoutProperties.jsx
│   │   │   │   ├── PropertiesPanel.jsx
│   │   │   │   ├── ResponsiveProperties.jsx
│   │   │   │   └── StyleProperties.jsx
│   │   │   ├── registry/
│   │   │   │   ├── actionRegistry.js
│   │   │   │   ├── containerRegistry.js
│   │   │   │   ├── elementRegistry.js
│   │   │   │   ├── propertyRegistry.js
│   │   │   │   └── sectionRegistry.js
│   │   │   ├── services/
│   │   │   │   ├── studioService.js
│   │   │   │   └── templatePublishService.js
│   │   │   ├── state/
│   │   │   │   ├── historyStore.js
│   │   │   │   ├── selectionStore.js
│   │   │   │   └── studioStore.js
│   │   │   └── utils/
│   │   │       ├── elementUtils.js
│   │   │       ├── schemaValidator.js
│   │   │       └── treeUtils.js
│   │   ├── editor/
│   │   │   ├── components/
│   │   │   │   ├── modals.jsx
│   │   │   │   └── TopToolbar.jsx
│   │   │   ├── config/
│   │   │   │   ├── customSectionsConfig.js
│   │   │   │   ├── elementCatalog.js
│   │   │   │   ├── heroConfig.js
│   │   │   │   ├── navbarConfig.js
│   │   │   │   ├── sectionsConfig.js
│   │   │   │   ├── siteConfig.js
│   │   │   │   ├── starterTemplates.js
│   │   │   │   └── storeConfig.js
│   │   │   ├── inspector/
│   │   │   │   └── PropertiesInspector.jsx
│   │   │   ├── pages/
│   │   │   │   └── TemplateEditorPage.jsx
│   │   │   ├── panels/
│   │   │   │   ├── AboutPanel.jsx
│   │   │   │   ├── CustomSectionPanel.jsx
│   │   │   │   ├── FooterPanel.jsx
│   │   │   │   ├── HeroPanel.jsx
│   │   │   │   ├── NavbarPanel.jsx
│   │   │   │   ├── panelControls.jsx
│   │   │   │   ├── ProductsPanel.jsx
│   │   │   │   ├── SettingsPanel.jsx
│   │   │   │   ├── TestimonialsPanel.jsx
│   │   │   │   └── ThemePanel.jsx
│   │   │   ├── registry/
│   │   │   │   ├── componentRegistry.js
│   │   │   │   └── sectionRegistry.js
│   │   │   ├── services/
│   │   │   │   └── editorService.js
│   │   │   ├── sidebar/
│   │   │   │   ├── AddComponentTab.jsx
│   │   │   │   ├── EditorSidebar.jsx
│   │   │   │   ├── ElementCard.jsx
│   │   │   │   ├── LayersTab.jsx
│   │   │   │   ├── PagesTab.jsx
│   │   │   │   ├── SectionsTab.jsx
│   │   │   │   ├── SettingsTab.jsx
│   │   │   │   └── UpgradeElementModal.jsx
│   │   │   ├── state/
│   │   │   │   └── pageState.js
│   │   │   └── utils/
│   │   │       └── editorHelpers.js
│   │   └── templates/
│   │       ├── catalog/
│   │       │   ├── components/
│   │       │   │   ├── TemplateCard.jsx
│   │       │   │   ├── TemplateFilters.jsx
│   │       │   │   └── TemplateGallery.jsx
│   │       │   ├── hooks/
│   │       │   │   └── useTemplates.js
│   │       │   ├── pages/
│   │       │   │   ├── PublicTemplateDetailsPage.jsx
│   │       │   │   ├── TemplateDetailsPage.jsx
│   │       │   │   └── TemplatesPage.jsx
│   │       │   └── services/
│   │       │       └── catalogService.js
│   │       ├── definitions/
│   │       │   └── business-pro/
│   │       │       ├── components/
│   │       │       │   ├── FeatureCard.jsx
│   │       │       │   ├── ServiceCard.jsx
│   │       │       │   └── TeamCard.jsx
│   │       │       ├── defaults/
│   │       │       │   ├── pageConfig.js
│   │       │       │   └── siteConfig.js
│   │       │       ├── pages/
│   │       │       │   ├── AboutPage.jsx
│   │       │       │   ├── ContactPage.jsx
│   │       │       │   ├── HomePage.jsx
│   │       │       │   ├── PricingPage.jsx
│   │       │       │   └── ServicesPage.jsx
│   │       │       ├── sections/
│   │       │       │   ├── Features.jsx
│   │       │       │   ├── Hero.jsx
│   │       │       │   ├── sectionOverrides.js
│   │       │       │   ├── Services.jsx
│   │       │       │   └── Team.jsx
│   │       │       ├── styles/
│   │       │       │   └── business-pro.css
│   │       │       ├── versions/
│   │       │       │   ├── v1.js
│   │       │       │   └── v2.js
│   │       │       ├── index.js
│   │       │       ├── manifest.js
│   │       │       └── theme.js
│   │       ├── marketplace/
│   │       │   ├── components/
│   │       │   │   ├── PaymentStatus.jsx
│   │       │   │   ├── PurchaseSummary.jsx
│   │       │   │   ├── TemplateLoginModal.jsx
│   │       │   │   └── TemplatePricing.jsx
│   │       │   ├── pages/
│   │       │   │   ├── MarketplacePage.jsx
│   │       │   │   ├── PurchaseDetailsPage.jsx
│   │       │   │   ├── PurchaseHistoryPage.jsx
│   │       │   │   ├── PurchaseSuccessPage.jsx
│   │       │   │   ├── TemplateCheckoutPage.jsx
│   │       │   │   └── TemplatePreviewPage.jsx
│   │       │   └── services/
│   │       │       └── purchaseService.js
│   │       ├── runtime/
│   │       │   ├── registries/
│   │       │   │   ├── componentRegistry.js
│   │       │   │   ├── sectionRegistry.js
│   │       │   │   └── templateRegistry.js
│   │       │   ├── routing/
│   │       │   │   ├── resolveWebsitePage.js
│   │       │   │   └── resolveWebsiteRoute.js
│   │       │   ├── ComponentRenderer.jsx
│   │       │   ├── PageNotFound.jsx
│   │       │   ├── PageRenderer.jsx
│   │       │   ├── SectionRenderer.jsx
│   │       │   └── WebsiteRenderer.jsx
│   │       ├── services/
│   │       │   └── templateService.js
│   │       ├── shared/
│   │       │   ├── components/
│   │       │   │   ├── SectionHeader.jsx
│   │       │   │   └── SmartLink.jsx
│   │       │   ├── sections/
│   │       │   │   ├── Custom/
│   │       │   │   │   ├── CardsGrid.jsx
│   │       │   │   │   ├── ContainerBlock.jsx
│   │       │   │   │   ├── CountdownSection.jsx
│   │       │   │   │   ├── Cta.jsx
│   │       │   │   │   ├── ElementBlock.jsx
│   │       │   │   │   ├── ElementRenderer.jsx
│   │       │   │   │   ├── Faq.jsx
│   │       │   │   │   ├── Features.jsx
│   │       │   │   │   ├── FormSection.jsx
│   │       │   │   │   ├── Gallery.jsx
│   │       │   │   │   ├── LogosStrip.jsx
│   │       │   │   │   ├── Pricing.jsx
│   │       │   │   │   ├── StatsGrid.jsx
│   │       │   │   │   ├── TeamGrid.jsx
│   │       │   │   │   └── TextBlock.jsx
│   │       │   │   ├── Hero/
│   │       │   │   │   ├── Banner.jsx
│   │       │   │   │   ├── Centered.jsx
│   │       │   │   │   ├── Ecommerce.jsx
│   │       │   │   │   ├── Gradient.jsx
│   │       │   │   │   ├── HeroSection.jsx
│   │       │   │   │   ├── HeroShell.jsx
│   │       │   │   │   ├── Portfolio.jsx
│   │       │   │   │   ├── ProductShowCase.jsx
│   │       │   │   │   ├── Slider.jsx
│   │       │   │   │   ├── Split.jsx
│   │       │   │   │   └── Video.jsx
│   │       │   │   ├── About.jsx
│   │       │   │   ├── CustomSection.jsx
│   │       │   │   ├── Footer.jsx
│   │       │   │   ├── Navbar.jsx
│   │       │   │   ├── Products.jsx
│   │       │   │   └── Testimonials.jsx
│   │       │   └── utils/
│   │       │       ├── iconMap.js
│   │       │       ├── icons.jsx
│   │       │       ├── safeHref.js
│   │       │       ├── sectionStyles.js
│   │       │       └── socialIcons.jsx
│   │       └── utils/
│   │           ├── templateConstants.js
│   │           └── templateHelpers.js
│   ├── pages/
│   │   ├── BusinessDashboard/
│   │   │   ├── Analytics/
│   │   │   │   └── Analytics.jsx
│   │   │   ├── Billing/
│   │   │   │   ├── Billing.jsx
│   │   │   │   ├── InvoiceDetails.jsx
│   │   │   │   ├── InvoiceHistory.jsx
│   │   │   │   └── PaymentHistory.jsx
│   │   │   ├── Customers/
│   │   │   │   ├── CustomerDetails.jsx
│   │   │   │   └── Customers.jsx
│   │   │   ├── Marketing/
│   │   │   │   ├── Campaigns.jsx
│   │   │   │   ├── Coupons.jsx
│   │   │   │   └── Marketing.jsx
│   │   │   ├── Notifications/
│   │   │   │   └── Inbox.jsx
│   │   │   ├── Orders/
│   │   │   │   ├── OrderDetails.jsx
│   │   │   │   └── Orders.jsx
│   │   │   ├── Products/
│   │   │   │   ├── AddProduct.jsx
│   │   │   │   ├── EditProduct.jsx
│   │   │   │   └── Products.jsx
│   │   │   ├── Settings/
│   │   │   │   ├── GeneralSettings.jsx
│   │   │   │   ├── ProfileSettings.jsx
│   │   │   │   ├── SecuritySettings.jsx
│   │   │   │   └── Settings.jsx
│   │   │   ├── Support/
│   │   │   │   └── Support.jsx
│   │   │   ├── Team/
│   │   │   │   ├── EditMember.jsx
│   │   │   │   ├── InviteMember.jsx
│   │   │   │   └── TeamManagement.jsx
│   │   │   ├── Website/
│   │   │   │   ├── Domain.jsx
│   │   │   │   ├── DomainSettings.jsx
│   │   │   │   ├── ManagePages.jsx
│   │   │   │   ├── Pages.jsx
│   │   │   │   ├── SEOSettings.jsx
│   │   │   │   └── WebsiteOverview.jsx
│   │   │   └── Overview.jsx
│   │   ├── Components/
│   │   │   ├── Footer.jsx
│   │   │   └── Navbar.jsx
│   │   ├── About.jsx
│   │   ├── Dashboard.jsx
│   │   ├── ForgetPassword.jsx
│   │   ├── GoogleCallback.jsx
│   │   ├── InboxPortal.jsx
│   │   ├── LandingPage.jsx
│   │   ├── Login.jsx
│   │   ├── NotFound.jsx
│   │   ├── Pricing.jsx
│   │   ├── ProductDetails.jsx
│   │   ├── PublicStore.jsx
│   │   └── Signup.jsx
│   ├── utils/
│   │   ├── api.js
│   │   ├── authRedirect.js
│   │   ├── billingApi.js
│   │   ├── permissions.js
│   │   ├── portalHost.js
│   │   ├── socket.js
│   │   ├── storeUrl.js
│   │   ├── teamRbac.js
│   │   ├── theme.js
│   │   └── useHistoryState.js
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── tests/
│   └── templateArchitecture.test.js
├── .env
├── .env.example
├── .gitignore
├── eslint.config.js
├── index.html
├── package.json
├── package-lock.json
├── README.md
├── test.md
├── vercel.json
└── vite.config.js
```
