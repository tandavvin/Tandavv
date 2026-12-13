// services/googleAuthService.js

const crypto = require("crypto");
const User = require("../models/User");
const GoogleAuthCode = require("../models/GoogleAuthCode");
const authService = require("./authService");
const { AppError } = require("../utils/AppError");

/**
 * Create a short-lived one-time Google authorization code and build the frontend redirect URL.
 */
const createGoogleAuthRedirectUrl = async (user) => {
    if (!user) {
        return `${process.env.FRONTEND_URL}/login?error=google_auth_failed`;
    }

    if (!process.env.FRONTEND_URL) {
        throw new Error("FRONTEND_URL is missing in .env");
    }

    const authCode = crypto.randomBytes(32).toString("hex");
    const codeHash = crypto.createHash("sha256").update(authCode).digest("hex");

    await GoogleAuthCode.create({
        codeHash,
        userId: user._id,
        expiresAt: new Date(Date.now() + 2 * 60 * 1000),
    });

    const frontendUrl = process.env.FRONTEND_URL.replace(/\/$/, "");
    return `${frontendUrl}/auth/google/callback?code=${encodeURIComponent(authCode)}`;
};

/**
 * Exchange a one-time Google authorization code for a signed JWT and user profile.
 */
const exchangeGoogleCode = async (code) => {
    if (!code || typeof code !== "string") {
        throw new AppError(400, "Authorization code is required.");
    }

    const codeHash = crypto.createHash("sha256").update(code).digest("hex");

    const authCode = await GoogleAuthCode.findOneAndDelete({
        codeHash,
        expiresAt: { $gt: new Date() },
    });

    if (!authCode) {
        throw new AppError(401, "Invalid or expired Google authorization code.");
    }

    const user = await User.findById(authCode.userId).select("+refreshTokenHashes");

    if (!user) {
        throw new AppError(404, "User not found.");
    }

    const { token, refreshToken } = await authService.issueUserSessionTokens(user);

    return {
        token,
        refreshToken,
        user: {
            id: user._id,
            name: user.name,
            username: user.username,
            email: user.email,
            role: user.role || "user",
        },
    };
};

module.exports = {
    createGoogleAuthRedirectUrl,
    exchangeGoogleCode,
};
