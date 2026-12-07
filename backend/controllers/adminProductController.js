// controllers/adminProductController.js

const adminProductService = require("../services/adminProductService");
const { handleServiceError } = require("../utils/AppError");

// GET ALL PRODUCTS
const getAllProducts = async (req, res) => {
    try {
        const result = await adminProductService.getAllProducts(req.query);

        return res.status(200).json({
            success: true,
            ...result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get all products error:",
            "Failed to fetch products."
        );
    }
};

// CREATE PRODUCT
const createProduct = async (req, res) => {
    try {
        const data = await adminProductService.createProduct(req.body);

        return res.status(201).json({
            success: true,
            message: "Product created successfully.",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Create product error:",
            "Failed to create product."
        );
    }
};

// GET SINGLE PRODUCT
const getProductDetails = async (req, res) => {
    try {
        const { storeId, productId } = req.params;
        const data = await adminProductService.getProductDetails(storeId, productId);

        return res.status(200).json({
            success: true,
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get product details error:",
            "Failed to fetch product details."
        );
    }
};

// UPDATE PRODUCT
const updateProduct = async (req, res) => {
    try {
        const { storeId, productId } = req.params;
        const data = await adminProductService.updateProduct(
            storeId,
            productId,
            req.body
        );

        return res.status(200).json({
            success: true,
            message: "Product updated successfully.",
            data,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Update product error:",
            "Failed to update product."
        );
    }
};

// UPDATE PRODUCT STATUS
const updateProductStatus = async (req, res) => {
    try {
        const { storeId, productId } = req.params;
        const result = await adminProductService.updateProductStatus(
            storeId,
            productId,
            req.body?.status
        );

        return res.status(200).json({
            success: true,
            ...result,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Update product status error:",
            "Failed to update product status."
        );
    }
};

// DELETE PRODUCT
const deleteProduct = async (req, res) => {
    try {
        const { storeId, productId } = req.params;
        await adminProductService.deleteProduct(storeId, productId);

        return res.status(200).json({
            success: true,
            message: "Product deleted successfully.",
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Delete product error:",
            "Failed to delete product."
        );
    }
};

module.exports = {
    getAllProducts,
    getProductDetails,
    createProduct,
    updateProduct,
    updateProductStatus,
    deleteProduct,
};
