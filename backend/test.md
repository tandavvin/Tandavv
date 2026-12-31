# Backend File Structure

```text
backend/
├── config/
│   ├── db.js
│   ├── invoice.js
│   ├── passport.js
│   ├── paymentGateway.js
│   ├── planFeatures.js
│   ├── plans.js
│   └── socket.js
├── controllers/
│   ├── adminDomainController.js
│   ├── adminNotificationController.js
│   ├── adminPaymentController.js
│   ├── adminProductController.js
│   ├── adminStoreController.js
│   ├── adminSubAdminController.js
│   ├── adminSubscriptionController.js
│   ├── adminTemplateController.js
│   ├── adminUserController.js
│   ├── authController.js
│   ├── billingController.js
│   ├── configController.js
│   ├── domainController.js
│   ├── googleAuthController.js
│   ├── invoiceController.js
│   ├── notificationController.js
│   ├── paymentController.js
│   ├── publicController.js
│   ├── storeAuthController.js
│   ├── subscriptionController.js
│   ├── teamController.js
│   ├── templateController.js
│   ├── templatePurchaseController.js
│   └── uploadController.js
├── middleware/
│   ├── authMiddleware.js
│   ├── errorHandler.js
│   └── rbacMiddleware.js
├── models/
│   ├── ActivityLog.js
│   ├── Counter.js
│   ├── EmailOTP.js
│   ├── GoogleAuthCode.js
│   ├── Invoice.js
│   ├── Notification.js
│   ├── Payment.js
│   ├── PlanConfig.js
│   ├── Product.js
│   ├── StoreConfig.js
│   ├── StoreCustomer.js
│   ├── StoreDomain.js
│   ├── StoreMember.js
│   ├── Subscription.js
│   ├── Template.js
│   ├── TemplatePurchase.js
│   └── User.js
├── public/
│   └── logo.png
├── routes/
│   ├── adminProductRoutes.js
│   ├── adminRoutes.js
│   ├── authRoutes.js
│   ├── billingRoutes.js
│   ├── configRoutes.js
│   ├── domainRoutes.js
│   ├── invoiceRoutes.js
│   ├── notificationRoutes.js
│   ├── paymentRoutes.js
│   ├── publicRoutes.js
│   ├── storeAuthRoutes.js
│   ├── subscriptionRoutes.js
│   ├── teamRoutes.js
│   ├── templatePurchaseRoutes.js
│   ├── templateRoutes.js
│   └── uploadRoutes.js
├── scripts/
│   ├── migrateStoreProducts.js
│   ├── seedTemplates.js
│   └── seoBot.js
├── services/
│   ├── adminDomainService.js
│   ├── adminNotificationService.js
│   ├── adminPaymentService.js
│   ├── adminProductService.js
│   ├── adminStoreService.js
│   ├── adminSubAdminService.js
│   ├── adminSubscriptionService.js
│   ├── adminTemplateService.js
│   ├── adminUserService.js
│   ├── authService.js
│   ├── billingService.js
│   ├── configService.js
│   ├── domainService.js
│   ├── entitlementService.js
│   ├── googleAuthService.js
│   ├── invoiceService.js
│   ├── notificationService.js
│   ├── paymentService.js
│   ├── publicService.js
│   ├── purchaseService.js
│   ├── seoBotService.js
│   ├── storeAuthService.js
│   ├── subscriptionService.js
│   ├── teamService.js
│   ├── templateService.js
│   └── uploadService.js
├── tests/
│   ├── fakeDb.js
│   ├── phase1.test.js
│   ├── phase3.test.js
│   └── run.js
├── uploads/
├── utils/
│   ├── templateSeeds/
│   │   ├── agencyAndPortfolio.js
│   │   ├── commerceAndBrand.js
│   │   ├── helpers.js
│   │   └── servicesAndHub.js
│   ├── AppError.js
│   ├── authCookie.js
│   ├── dnsVerification.js
│   ├── domainUtils.js
│   ├── rateLimit.js
│   ├── sanitize.js
│   ├── seedTemplates.js
│   └── sendEmail.js
├── .env
├── .env.example
├── .gitignore
├── app.js
├── package.json
├── package-lock.json
├── server.js
├── test.md
└── testmail.js
```
