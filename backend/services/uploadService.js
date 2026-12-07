// services/uploadService.js

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { AppError } = require("../utils/AppError");

const UPLOAD_ROOT = path.resolve(
    process.env.UPLOAD_DIR || path.join(__dirname, "..", "uploads")
);
const MAX_FILES_PER_USER = 200;

const TYPES = {
    "image/png": {
        ext: "png",
        magic: (b) =>
            b.length > 8 &&
            b
                .subarray(0, 8)
                .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    },
    "image/jpeg": {
        ext: "jpg",
        magic: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
    },
    "image/gif": {
        ext: "gif",
        magic: (b) =>
            b.length > 6 &&
            ["GIF87a", "GIF89a"].includes(b.subarray(0, 6).toString("ascii")),
    },
    "image/webp": {
        ext: "webp",
        magic: (b) =>
            b.length > 12 &&
            b.subarray(0, 4).toString("ascii") === "RIFF" &&
            b.subarray(8, 12).toString("ascii") === "WEBP",
    },
};

const userDir = (userId) => path.join(UPLOAD_ROOT, String(userId));

const fileUrl = (baseUrl, userId, file) =>
    `${baseUrl.replace(/\/$/, "")}/uploads/${userId}/${file}`;

/**
 * Validate MIME type, binary magic bytes, and per-user quota, then persist the uploaded image.
 */
const uploadImage = async ({ userId, contentType, body, baseUrl } = {}) => {
    const type = String(contentType || "").split(";")[0].trim().toLowerCase();
    const spec = TYPES[type];

    if (!spec) {
        throw new AppError(415, "Only PNG, JPEG, GIF or WebP images are allowed");
    }

    if (!Buffer.isBuffer(body) || body.length === 0) {
        throw new AppError(400, "No image received");
    }

    if (!spec.magic(body)) {
        throw new AppError(400, "That file does not look like a valid image");
    }

    const dir = userDir(userId);
    await fs.promises.mkdir(dir, { recursive: true });

    const existing = await fs.promises.readdir(dir);
    if (existing.length >= MAX_FILES_PER_USER) {
        throw new AppError(413, "Upload limit reached. Delete some images first.");
    }

    const name = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${spec.ext}`;
    await fs.promises.writeFile(path.join(dir, name), body);

    return {
        url: fileUrl(baseUrl, userId, name),
        name,
    };
};

/**
 * List uploaded images for a user, ordered newest first.
 */
const listImages = async ({ userId, baseUrl } = {}) => {
    const dir = userDir(userId);
    let files = [];

    try {
        files = await fs.promises.readdir(dir);
    } catch {
        files = [];
    }

    return files
        .filter((f) => /\.(png|jpe?g|gif|webp)$/i.test(f))
        .sort()
        .reverse()
        .slice(0, MAX_FILES_PER_USER)
        .map((name) => ({ name, url: fileUrl(baseUrl, userId, name) }));
};

/**
 * Delete a user's uploaded image by validated filename.
 */
const deleteImage = async ({ userId, name: rawName } = {}) => {
    const name = String(rawName || "");

    if (!/^[0-9]+-[a-f0-9]{12}\.(png|jpg|gif|webp)$/.test(name)) {
        throw new AppError(400, "Invalid file name");
    }

    try {
        await fs.promises.unlink(path.join(userDir(userId), name));
    } catch (error) {
        if (error.code === "ENOENT") {
            throw new AppError(404, "Image not found");
        }
        throw error;
    }
};

module.exports = {
    UPLOAD_ROOT,
    uploadImage,
    listImages,
    deleteImage,
};
