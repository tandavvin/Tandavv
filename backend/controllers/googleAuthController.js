// controllers/googleAuthController.js

const googleAuthService = require("../services/googleAuthService");
const { setAuthCookies } = require("../utils/authCookie");
const { handleServiceError } = require("../utils/AppError");

// Step 1: Google authentication callback
const googleAuthCallback = async (req, res) => {
    try {
        const redirectUrl = await googleAuthService.createGoogleAuthRedirectUrl(
            req.user
        );

        return res.redirect(redirectUrl);
    } catch (error) {
        console.error("Google callback error:", error);

        return res.redirect(
            `${process.env.FRONTEND_URL}/login?error=google_auth_failed`
        );
    }
};

// Step 2: Exchange authorization code for JWT
const exchangeGoogleCode = async (req, res) => {
    try {
        const { token, refreshToken, user } = await googleAuthService.exchangeGoogleCode(
            req.body?.code
        );

        setAuthCookies(res, token, refreshToken);

        return res.status(200).json({
            success: true,
            message: "Google login successful.",
            user,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Google code exchange error:",
            "Google login failed."
        );
    }
};

module.exports = {
    googleAuthCallback,
    exchangeGoogleCode,
};
