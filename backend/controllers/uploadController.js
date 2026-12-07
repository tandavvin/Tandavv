// controllers/uploadController.js

const uploadService = require("../services/uploadService");
const { handleServiceError } = require("../utils/AppError");

const publicBase = (req) =>
    (process.env.PUBLIC_URL || `${req.protocol}://${req.get("host")}`).replace(
        /\/$/,
        ""
    );

// POST /api/upload
const uploadImage = async (req, res) => {
    try {
        const result = await uploadService.uploadImage({
            userId: req.user.id,
            contentType: req.headers["content-type"],
            body: req.body,
            baseUrl: publicBase(req),
        });

        return res.status(201).json({
            success: true,
            ...result,
        });
    } catch (error) {
        return handleServiceError(res, error, "Upload error:", "Upload failed");
    }
};

// GET /api/upload
const listImages = async (req, res) => {
    try {
        const items = await uploadService.listImages({
            userId: req.user.id,
            baseUrl: publicBase(req),
        });

        return res.status(200).json({
            success: true,
            data: items,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "List images error:",
            "Could not list images"
        );
    }
};

// DELETE /api/upload/:name
const deleteImage = async (req, res) => {
    try {
        await uploadService.deleteImage({
            userId: req.user.id,
            name: req.params.name,
        });

        return res.status(200).json({ success: true });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Delete image error:",
            "Could not delete image"
        );
    }
};

module.exports = {
    uploadImage,
    listImages,
    deleteImage,
    UPLOAD_ROOT: uploadService.UPLOAD_ROOT,
};
