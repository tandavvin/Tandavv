// controllers/authController.js

const authService = require("../services/authService");
const { setAuthCookie, clearAuthCookie } = require("../utils/authCookie");
const { handleServiceError } = require("../utils/AppError");

const verifySignupOTP = async (req, res) => {
    try {
        const { user, token } = await authService.verifySignupOTP(req.body || {});
        setAuthCookie(res, token);

        return res.status(201).json({
            success: true,
            message: "Email verified and account created successfully.",
            user,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Verify signup OTP error:",
            "Unable to verify your account. Please try again."
        );
    }
};

const sendSignupOTP = async (req, res) => {
    try {
        await authService.sendSignupOTP(req.body || {});

        return res.status(200).json({
            success: true,
            message: "Verification code sent to your email.",
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Send signup OTP error:",
            "Unable to send verification code. Please try again."
        );
    }
};

// POST /api/auth/signup
const signupUser = async (req, res) => {
    try {
        const { user, token } = await authService.signupUser(req.body || {});
        setAuthCookie(res, token);

        return res.status(201).json({
            success: true,
            message: "Account created successfully",
            user,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Signup error:",
            "Could not create your account"
        );
    }
};

// POST /api/auth/login
const loginUser = async (req, res) => {
    try {
        const { user, token } = await authService.loginUser(req.body || {});
        setAuthCookie(res, token);

        return res.status(200).json({
            success: true,
            message: "Login successful",
            user,
            data: token,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Login error:",
            "Could not log you in"
        );
    }
};

// GET /api/auth/me
const getMe = async (req, res) => {
    try {
        const user = await authService.getMe(req.user.id);

        return res.status(200).json({
            success: true,
            user,
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Get me error:",
            "Could not load your account"
        );
    }
};

// POST /api/auth/logout
const logoutUser = (req, res) => {
    clearAuthCookie(res);

    return res.status(200).json({
        success: true,
        message: "Logged out successfully",
    });
};

const forgotPassword = async (req, res) => {
    try {
        await authService.forgotPassword(req.body?.email);

        return res.status(200).json({
            success: true,
            message: "If this email is registered, a verification code will be sent.",
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Forgot password error:",
            "Unable to process your password reset request. Please try again."
        );
    }
};

const verifyResetCode = async (req, res) => {
    try {
        await authService.verifyResetCode({
            email: req.body?.email,
            code: req.body?.code ?? req.body?.otp,
        });

        return res.status(200).json({
            success: true,
            message: "Code verified.",
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Verify code error:",
            "Server error verifying code."
        );
    }
};

const resetPassword = async (req, res) => {
    try {
        await authService.resetPassword(req.body || {});

        return res.status(200).json({
            success: true,
            message: "Password updated successfully.",
        });
    } catch (error) {
        return handleServiceError(
            res,
            error,
            "Reset password error:",
            "Server error resetting password."
        );
    }
};

module.exports = {
    signupUser,
    sendSignupOTP,
    verifySignupOTP,
    loginUser,
    getMe,
    logoutUser,
    forgotPassword,
    verifyResetCode,
    resetPassword,
};
