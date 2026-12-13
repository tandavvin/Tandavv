// controllers/storeAuthController.js

const storeAuthService = require("../services/storeAuthService");
const { handleServiceError } = require("../utils/AppError");

// POST /api/store-auth/signup
const signupStoreCustomer = async (req, res) => {
    try {
        const { accessToken, refreshToken, storeId, customer } =
            await storeAuthService.signupStoreCustomer(req.body || {});

        storeAuthService.setStoreCustomerCookies(
            res,
            storeId,
            accessToken,
            refreshToken
        );

        return res.status(201).json({
            success: true,
            message: "Account created for this website",
            customer,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Store customer signup error:",
            "Failed to create website account"
        );
    }
};

// POST /api/store-auth/login
const loginStoreCustomer = async (req, res) => {
    try {
        const { accessToken, refreshToken, storeId, customer } =
            await storeAuthService.loginStoreCustomer(req.body || {});

        storeAuthService.setStoreCustomerCookies(
            res,
            storeId,
            accessToken,
            refreshToken
        );

        return res.status(200).json({
            success: true,
            message: "Signed in successfully",
            customer,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Store customer login error:",
            "Failed to sign in"
        );
    }
};

// POST /api/store-auth/refresh
const refreshStoreCustomer = async (req, res) => {
    try {
        const storeIdHint =
            req.body?.storeId || req.query?.storeId || "";
        const { accessToken, refreshToken, storeId, customer } =
            await storeAuthService.refreshStoreCustomerSession(req, {
                storeId: storeIdHint,
                slug: req.body?.slug || req.query?.slug,
                domain: req.body?.domain || req.query?.domain,
            });

        storeAuthService.setStoreCustomerCookies(
            res,
            storeId,
            accessToken,
            refreshToken
        );

        return res.status(200).json({
            success: true,
            customer,
        });
    } catch (error) {
        const storeIdHint = req.body?.storeId || req.query?.storeId || "";
        if (storeIdHint) {
            storeAuthService.clearStoreCustomerCookies(res, storeIdHint);
        }
        return handleServiceError(
            res,
            error,
            "Refresh store customer error:",
            "Failed to refresh website session"
        );
    }
};

// GET /api/store-auth/me
const getStoreCustomerMe = async (req, res) => {
    try {
        const customerDoc = await storeAuthService.verifyStoreCustomerSession(req, {
            storeId: req.query?.storeId,
            slug: req.query?.slug,
            domain: req.query?.domain,
        });

        return res.status(200).json({
            success: true,
            customer: storeAuthService.serializeCustomer(customerDoc),
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get store customer profile error:",
            "Failed to load customer session"
        );
    }
};

// PATCH /api/store-auth/me
const updateStoreCustomerMe = async (req, res) => {
    try {
        const customerDoc = await storeAuthService.verifyStoreCustomerSession(req, {
            storeId: req.body?.storeId || req.query?.storeId,
            slug: req.body?.slug || req.query?.slug,
            domain: req.body?.domain || req.query?.domain,
        });

        const customer = await storeAuthService.updateStoreCustomerProfile(
            customerDoc,
            req.body || {}
        );

        return res.status(200).json({
            success: true,
            message: "Profile updated",
            customer,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Update store customer profile error:",
            "Failed to update profile"
        );
    }
};

// POST /api/store-auth/logout
const logoutStoreCustomer = async (req, res) => {
    try {
        const { storeId } = await storeAuthService.logoutStoreCustomerSession(req, {
            storeId: req.body?.storeId || req.query?.storeId,
            slug: req.body?.slug || req.query?.slug,
            domain: req.body?.domain || req.query?.domain,
        });

        if (storeId) {
            storeAuthService.clearStoreCustomerCookies(res, storeId);
        }

        return res.status(200).json({
            success: true,
            message: "Signed out successfully",
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Store customer logout error:",
            "Failed to sign out"
        );
    }
};

// ---------------- MERCHANT / OWNER ENDPOINTS ----------------

// GET /api/store-auth/customers
const listMerchantCustomers = async (req, res) => {
    try {
        const data = await storeAuthService.listMerchantStoreCustomers(
            req.user.id,
            {
                storeId: req.query?.storeId || "",
                templateSlug: req.query?.templateSlug || "",
                search: req.query?.search || "",
            }
        );

        return res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "List merchant customers error:",
            "Failed to fetch storefront customers"
        );
    }
};

// POST /api/store-auth/customers
const createMerchantCustomer = async (req, res) => {
    try {
        const customer = await storeAuthService.createMerchantStoreCustomer(
            req.user.id,
            req.body || {}
        );

        return res.status(201).json({
            success: true,
            message: "Customer added to website database",
            data: customer,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Create merchant customer error:",
            "Failed to add customer"
        );
    }
};

// PATCH /api/store-auth/customers/:customerId/status
const updateMerchantCustomerStatus = async (req, res) => {
    try {
        const customer = await storeAuthService.updateMerchantCustomerStatus(
            req.user.id,
            req.params.customerId,
            req.body || {}
        );

        return res.status(200).json({
            success: true,
            message: "Customer status updated",
            data: customer,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Update merchant customer status error:",
            "Failed to update customer"
        );
    }
};

// DELETE /api/store-auth/customers/:customerId
const deleteMerchantCustomer = async (req, res) => {
    try {
        const result = await storeAuthService.deleteMerchantStoreCustomer(
            req.user.id,
            req.params.customerId
        );

        return res.status(200).json({
            success: true,
            message: "Customer removed from website",
            ...result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Delete merchant customer error:",
            "Failed to delete customer"
        );
    }
};

module.exports = {
    signupStoreCustomer,
    loginStoreCustomer,
    refreshStoreCustomer,
    getStoreCustomerMe,
    updateStoreCustomerMe,
    logoutStoreCustomer,
    listMerchantCustomers,
    createMerchantCustomer,
    updateMerchantCustomerStatus,
    deleteMerchantCustomer,
};
