// src/features/templates/services/templateService.js

export {
    fetchMarketplaceTemplates,
    fetchTemplateDetails,
    fetchTemplatePreview,
} from "../catalog/services/catalogService";
export {
    initiateTemplateCheckout,
    activateFreeTemplate,
    verifyTemplatePurchase,
    fetchPurchaseDetails,
    fetchUserPurchases,
    formatPaiseToINR,
    loadRazorpayScript,
} from "../marketplace/services/purchaseService";
