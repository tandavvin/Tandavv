// services/authService.js

const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const EmailOTP = require("../models/EmailOTP");
const User = require("../models/User");
const sendEmail = require("../utils/sendEmail");
const { AppError } = require("../utils/AppError");

const LOGO_PATH = path.join(__dirname, "..", "public", "logo.png");

const LOGO_ATTACHMENT = {
    filename: "logo.png",
    content: fs.readFileSync(LOGO_PATH).toString("base64"),
    contentType: "image/png",
    contentId: "tandav-logo",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_RE = /^[a-z0-9_]{3,30}$/;
const ACCESS_TOKEN_TTL = "15m";
const REFRESH_TOKEN_TTL = "30d";
const MAX_REFRESH_SESSIONS = 10;

const generateToken = (userId) =>
    jwt.sign({ id: userId, scope: "platform_access" }, process.env.JWT_SECRET, {
        expiresIn: ACCESS_TOKEN_TTL,
    });

const generateRefreshToken = (userId) =>
    jwt.sign(
        {
            id: userId,
            scope: "platform_refresh",
            jti: crypto.randomUUID(),
        },
        process.env.JWT_SECRET,
        { expiresIn: REFRESH_TOKEN_TTL }
    );

const hashRefreshToken = (token) =>
    crypto.createHash("sha256").update(String(token)).digest("hex");

const issueUserSessionTokens = async (userDoc, replaceHash = null) => {
    const token = generateToken(userDoc._id);
    const refreshToken = generateRefreshToken(userDoc._id);
    const nextHash = hashRefreshToken(refreshToken);

    const existingHashes = Array.isArray(userDoc.refreshTokenHashes)
        ? userDoc.refreshTokenHashes.filter((h) => h && h !== replaceHash)
        : [];

    userDoc.refreshTokenHashes = [...existingHashes, nextHash].slice(
        -MAX_REFRESH_SESSIONS
    );
    await userDoc.save();

    return { token, refreshToken };
};

const hashOtp = (otp) =>
    crypto.createHash("sha256").update(String(otp)).digest("hex");

const hashSignupOtp = (otp) =>
    crypto
        .createHmac("sha256", process.env.JWT_SECRET)
        .update(String(otp))
        .digest("hex");

const publicUser = (user) => ({
    id: user._id,
    name: user.name,
    username: user.username,
    email: user.email,
    role: user.role || "user",
    adminTitle: user.adminTitle || "",
    permissions: user.permissions || [],
    canUseInbox: user.canUseInbox !== false,
    inboxStorageLimitMb: Number(user.inboxStorageLimitMb || 2048),
});

const buildSignupOtpEmailHtml = (otp) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light" />
  <title>Verify your tandavv account</title>
</head>
<body style="margin:0; padding:0; background-color:#f3f4f6; font-family:Arial, Helvetica, sans-serif; color:#111827;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f3f4f6;">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:520px; background-color:#ffffff; border:1px solid #e5e7eb; border-radius:12px; overflow:hidden;">
          <tr>
            <td height="5" style="height:5px; background-color:#ea580c; font-size:0; line-height:0;">&nbsp;</td>
          </tr>
          <tr>
            <td style="padding:24px 32px; border-bottom:1px solid #f3f4f6;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td valign="middle" style="padding-right:12px;">
                    <img
                      src="cid:tandav-logo"
                      alt="tandavv"
                      width="36"
                      height="36"
                      style="display:block; width:36px; height:36px; border:0; border-radius:8px; object-fit:contain;"
                    />
                  </td>
                  <td valign="middle">
                    <span style="font-size:18px; line-height:24px; font-weight:700; letter-spacing:1px; color:#111827; text-transform:uppercase;">
                      tandavv
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 10px; font-size:12px; line-height:18px; font-weight:700; letter-spacing:1px; color:#ea580c; text-transform:uppercase;">
                Account verification
              </p>
              <h1 style="margin:0 0 12px; font-size:24px; line-height:32px; font-weight:700; color:#111827;">
                Verify your tandavv account
              </h1>
              <p style="margin:0 0 24px; font-size:15px; line-height:24px; color:#4b5563;">
                Enter the code below to complete your registration. This code expires in <strong style="color:#111827;">5 minutes</strong>.
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 24px;">
                <tr>
                  <td align="center" style="padding:22px 16px; background-color:#fff7ed; border:1px solid #fed7aa; border-radius:8px;">
                    <span style="font-family:'Courier New', Courier, monospace; font-size:32px; line-height:40px; font-weight:700; letter-spacing:8px; color:#ea580c;">
                      ${otp}
                    </span>
                  </td>
                </tr>
              </table>
              <p style="margin:0; font-size:13px; line-height:21px; color:#6b7280;">
                If you didn’t request this code, you can safely ignore this email.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px; background-color:#f9fafb; border-top:1px solid #e5e7eb;">
              <p style="margin:0; font-size:12px; line-height:18px; color:#9ca3af; text-align:center;">
                &copy; ${new Date().getFullYear()} tandavv. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;

const buildResetPasswordEmailHtml = (otp) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light" />
  <title>Your tandavv password reset code</title>
</head>
<body style="margin:0; padding:0; background-color:#f3f4f6; font-family:Arial, Helvetica, sans-serif; color:#111827;">

  <!-- Preheader text -->
  <div style="display:none; max-height:0; overflow:hidden; opacity:0; color:transparent;">
    Your tandavv password reset code expires in 10 minutes.
  </div>

  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f3f4f6;">
    <tr>
      <td align="center" style="padding:40px 16px;">

        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:520px; background-color:#ffffff; border:1px solid #e5e7eb; border-radius:12px; overflow:hidden;">

          <!-- Orange brand accent -->
          <tr>
            <td height="5" style="height:5px; background-color:#ea580c; font-size:0; line-height:0;">&nbsp;</td>
          </tr>

          <!-- Brand header -->
          <tr>
            <td style="padding:24px 32px; border-bottom:1px solid #f3f4f6;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td valign="middle" style="padding-right:12px;">
                    <img
                      src="cid:tandav-logo"
                      alt="tandavv"
                      width="36"
                      height="36"
                      style="display:block; width:36px; height:36px; border:0; border-radius:8px; object-fit:contain;"
                    />
                  </td>
                  <td valign="middle">
                    <span style="font-size:18px; line-height:24px; font-weight:700; letter-spacing:1px; color:#111827; text-transform:uppercase;">
                      tandavv
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main message -->
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 10px; font-size:12px; line-height:18px; font-weight:700; letter-spacing:1px; color:#ea580c; text-transform:uppercase;">
                Password reset
              </p>

              <h1 style="margin:0 0 12px; font-size:24px; line-height:32px; font-weight:700; color:#111827;">
                Your verification code
              </h1>

              <p style="margin:0 0 24px; font-size:15px; line-height:24px; color:#4b5563;">
                Enter the code below to continue resetting your tandavv password. For your security, this code expires in <strong style="color:#111827;">10 minutes</strong>.
              </p>

              <!-- Verification code -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 24px;">
                <tr>
                  <td align="center" style="padding:22px 16px; background-color:#fff7ed; border:1px solid #fed7aa; border-radius:8px;">
                    <span style="font-family:'Courier New', Courier, monospace; font-size:32px; line-height:40px; font-weight:700; letter-spacing:8px; color:#ea580c;">
                      ${otp}
                    </span>
                  </td>
                </tr>
              </table>

              <p style="margin:0; font-size:13px; line-height:21px; color:#6b7280;">
                If you didn’t request a password reset, you can safely ignore this email. Your password will remain unchanged.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:18px 32px; background-color:#f9fafb; border-top:1px solid #e5e7eb;">
              <p style="margin:0; font-size:12px; line-height:18px; color:#9ca3af; text-align:center;">
                This is an automated security email. Please don’t reply.
              </p>
              <p style="margin:6px 0 0; font-size:12px; line-height:18px; color:#9ca3af; text-align:center;">
                &copy; ${new Date().getFullYear()} tandavv. All rights reserved.
              </p>
            </td>
          </tr>

        </table>

      </td>
    </tr>
  </table>
</body>
</html>
`;

/**
 * Verify signup OTP, create the user and their initial store, and issue a JWT token.
 */
const verifySignupOTP = async ({ name, username, email, password, otp } = {}) => {
    const cleanName = String(name || "").trim().slice(0, 80);
    const cleanUsername = String(username || "").trim().toLowerCase();
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanOTP = String(otp || "").trim();

    if (!cleanName || !cleanUsername || !cleanEmail || !password || !cleanOTP) {
        throw new AppError(400, "All fields and verification code are required.");
    }

    if (
        !USERNAME_RE.test(cleanUsername) ||
        !EMAIL_RE.test(cleanEmail) ||
        String(password).length < 6 ||
        !/^\d{6}$/.test(cleanOTP)
    ) {
        throw new AppError(400, "Invalid signup details or verification code.");
    }

    const otpRecord = await EmailOTP.findOne({ email: cleanEmail });

    if (!otpRecord || new Date(otpRecord.expiresAt).getTime() <= Date.now()) {
        throw new AppError(400, "OTP has expired. Please request a new one.");
    }

    if ((otpRecord.attempts || 0) >= 5) {
        await EmailOTP.deleteOne({ _id: otpRecord._id });
        throw new AppError(429, "Too many incorrect attempts. Please request a new OTP.");
    }

    const submittedHash = hashSignupOtp(cleanOTP);
    const submittedBuf = Buffer.from(submittedHash, "hex");
    const storedBuf = Buffer.from(String(otpRecord.otpHash || ""), "hex");

    const isMatch =
        submittedBuf.length === storedBuf.length &&
        crypto.timingSafeEqual(submittedBuf, storedBuf);

    if (!isMatch) {
        otpRecord.attempts = (otpRecord.attempts || 0) + 1;

        if (otpRecord.attempts >= 5) {
            await EmailOTP.deleteOne({ _id: otpRecord._id });
            throw new AppError(429, "Too many incorrect attempts. Please request a new OTP.");
        }

        await otpRecord.save();
        throw new AppError(400, "Incorrect verification code.");
    }

    const existingUser = await User.findOne({
        $or: [{ email: cleanEmail }, { username: cleanUsername }],
    });

    if (existingUser) {
        await EmailOTP.deleteOne({ _id: otpRecord._id });
        throw new AppError(409, "Email or username is already registered.");
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);

    let user;
    try {
        user = await User.create({
            name: cleanName,
            username: cleanUsername,
            email: cleanEmail,
            password: hashedPassword,
            role: "user",
        });
    } catch (creationError) {
        if (user) {
            await User.deleteOne({ _id: user._id });
        }
        throw creationError;
    }

    await EmailOTP.deleteOne({ _id: otpRecord._id });

    const { token, refreshToken } = await issueUserSessionTokens(user);

    return {
        user: publicUser(user),
        token,
        refreshToken,
    };
};

/**
 * Generate and email a 6-digit signup verification OTP with rate limiting.
 */
const sendSignupOTP = async ({ name, username, email, password } = {}) => {
    if (!name || !username || !email || !password) {
        throw new AppError(400, "Please fill all fields.");
    }

    const cleanName = String(name).trim().slice(0, 80);
    const cleanUsername = String(username).trim().toLowerCase();
    const cleanEmail = String(email).trim().toLowerCase();

    if (!cleanName || !USERNAME_RE.test(cleanUsername)) {
        throw new AppError(400, "Please provide a valid name and username.");
    }

    if (!EMAIL_RE.test(cleanEmail)) {
        throw new AppError(400, "Please enter a valid email address.");
    }

    if (String(password).length < 6) {
        throw new AppError(400, "Password must be at least 6 characters.");
    }

    const existingUser = await User.findOne({
        $or: [{ email: cleanEmail }, { username: cleanUsername }],
    });

    if (existingUser) {
        throw new AppError(409, "Email or username is already registered.");
    }

    const existingOTP = await EmailOTP.findOne({ email: cleanEmail });

    if (
        existingOTP &&
        existingOTP.lastSentAt &&
        Date.now() - new Date(existingOTP.lastSentAt).getTime() < 60 * 1000
    ) {
        throw new AppError(429, "Please wait 60 seconds before requesting another OTP.");
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = hashSignupOtp(otp);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    if (existingOTP) {
        existingOTP.otpHash = otpHash;
        existingOTP.expiresAt = expiresAt;
        existingOTP.attempts = 0;
        existingOTP.lastSentAt = new Date();
        await existingOTP.save();
    } else {
        await EmailOTP.create({
            email: cleanEmail,
            otpHash,
            expiresAt,
            attempts: 0,
            lastSentAt: new Date(),
        });
    }

    await sendEmail({
        to: cleanEmail,
        subject: "Verify your tandavv account",
        text: `Your tandavv verification code is ${otp}. It expires in 5 minutes.`,
        attachments: [LOGO_ATTACHMENT],
        html: buildSignupOtpEmailHtml(otp),
    });
};

/**
 * Register a new user directly, create their first storefront, and issue a JWT token.
 */
const signupUser = async ({ name, username, email, password } = {}) => {
    if (!name || !username || !email || !password) {
        throw new AppError(400, "Please fill all fields");
    }

    const cleanName = String(name).trim().slice(0, 80);
    const cleanUsername = String(username).trim().toLowerCase();
    const cleanEmail = String(email).trim().toLowerCase();

    if (!cleanName) {
        throw new AppError(400, "Please enter your name");
    }

    if (!USERNAME_RE.test(cleanUsername)) {
        throw new AppError(
            400,
            "Username must be 3-30 characters: lowercase letters, numbers and underscores only"
        );
    }

    if (!EMAIL_RE.test(cleanEmail)) {
        throw new AppError(400, "Please enter a valid email address");
    }

    if (String(password).length < 6) {
        throw new AppError(400, "Password must be at least 6 characters");
    }

    const exists = await User.findOne({
        $or: [{ email: cleanEmail }, { username: cleanUsername }],
    });

    if (exists) {
        throw new AppError(409, "User with this email or username already exists");
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);

    let user;
    try {
        user = await User.create({
            name: cleanName,
            username: cleanUsername,
            email: cleanEmail,
            password: hashedPassword,
            role: "user",
        });
    } catch (error) {
        if (error.code === 11000) {
            throw new AppError(409, "User with this email or username already exists");
        }
        throw error;
    }

    const { token, refreshToken } = await issueUserSessionTokens(user);

    return {
        user: publicUser(user),
        token,
        refreshToken,
    };
};

/**
 * Authenticate a user by email and password and return their profile and JWT token.
 */
const loginUser = async ({ email, password } = {}) => {
    if (!email || !password) {
        throw new AppError(400, "Please provide email and password");
    }

    const user = await User.findOne({
        email: String(email).trim().toLowerCase(),
    }).select("+refreshTokenHashes");

    if (
        user &&
        user.password &&
        (await bcrypt.compare(String(password), user.password))
    ) {
        if (user.status === "suspended") {
            throw new AppError(403, "Your account has been suspended. Please contact support.");
        }
        if (user.status === "inactive") {
            throw new AppError(403, "Your account is inactive. Please contact support.");
        }

        const { token, refreshToken } = await issueUserSessionTokens(user);
        return {
            user: publicUser(user),
            token,
            refreshToken,
        };
    }

    throw new AppError(401, "Invalid email or password");
};

/**
 * Load the authenticated user's public profile.
 */
const getMe = async (userId) => {
    const user = await User.findById(userId);

    if (!user) {
        throw new AppError(401, "Account no longer exists");
    }

    return publicUser(user);
};

/**
 * Generate and send a password reset OTP if the email belongs to a registered user.
 */
const forgotPassword = async (emailInput) => {
    const email = String(emailInput || "").trim().toLowerCase();

    if (!email) {
        throw new AppError(400, "Email is required.");
    }

    const user = await User.findOne({ email });

    if (!user) {
        return;
    }

    const otp = crypto.randomInt(100000, 1000000).toString();

    user.resetOtpHash = hashOtp(otp);
    user.resetOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
    user.isResetOtpVerified = false;

    await user.save();

    await sendEmail({
        to: user.email,
        subject: "Your tandavv password reset code",
        text: `Your tandavv password reset code is ${otp}. It expires in 10 minutes. If you didn't request this code, you can ignore this email.`,
        attachments: [LOGO_ATTACHMENT],
        html: buildResetPasswordEmailHtml(otp),
    });
};

/**
 * Verify a password reset OTP and mark it as verified on the user document.
 */
const verifyResetCode = async ({ email: emailInput, code: codeInput } = {}) => {
    const email = emailInput?.trim().toLowerCase();
    const code = String(codeInput ?? "").trim();

    if (!email || !code) {
        throw new AppError(400, "Email and code are required.");
    }

    const user = await User.findOne({ email }).select(
        "+resetOtpHash +resetOtpExpires +isResetOtpVerified"
    );

    if (!user || !user.resetOtpHash || !user.resetOtpExpires) {
        throw new AppError(400, "Invalid or expired code.");
    }

    const isExpired = new Date(user.resetOtpExpires).getTime() <= Date.now();
    const isMatch = user.resetOtpHash === hashOtp(code);

    if (isExpired || !isMatch) {
        throw new AppError(400, "Invalid or expired code.");
    }

    user.isResetOtpVerified = true;
    await user.save();
};

/**
 * Reset the user's password after OTP verification and clear reset OTP fields.
 */
const resetPassword = async ({ email: emailInput, newPassword } = {}) => {
    const email = emailInput?.trim().toLowerCase();

    if (!email || !newPassword || newPassword.length < 6) {
        throw new AppError(
            400,
            "Valid email and password (at least 6 characters) are required."
        );
    }

    const user = await User.findOne({ email }).select(
        "+resetOtpHash +resetOtpExpires +isResetOtpVerified"
    );

    if (
        !user ||
        !user.isResetOtpVerified ||
        !user.resetOtpExpires ||
        new Date(user.resetOtpExpires).getTime() <= Date.now()
    ) {
        throw new AppError(
            400,
            "Verification expired or not completed. Please start again."
        );
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(String(newPassword), salt);
    user.resetOtpHash = undefined;
    user.resetOtpExpires = undefined;
    user.isResetOtpVerified = false;
    user.refreshTokenHashes = [];
    await user.save();
};

/**
 * Rotate platform user refresh token from HTTP-only cookie and issue a fresh token pair.
 */
const refreshUserSession = async (rawRefreshToken) => {
    if (!rawRefreshToken || typeof rawRefreshToken !== "string") {
        throw new AppError(401, "No refresh token provided. Please log in.");
    }

    let decoded;
    try {
        decoded = jwt.verify(rawRefreshToken, process.env.JWT_SECRET);
    } catch {
        throw new AppError(401, "Refresh session expired. Please log in again.");
    }

    if (decoded?.scope !== "platform_refresh" || !decoded?.id) {
        throw new AppError(401, "Invalid refresh token.");
    }

    const user = await User.findById(decoded.id).select("+refreshTokenHashes");
    if (!user) {
        throw new AppError(401, "Account no longer exists.");
    }

    if (user.status === "suspended" || user.status === "inactive") {
        user.refreshTokenHashes = [];
        await user.save();
        throw new AppError(403, "Your account is not active.");
    }

    const incomingHash = hashRefreshToken(rawRefreshToken);
    const activeHashes = Array.isArray(user.refreshTokenHashes)
        ? user.refreshTokenHashes
        : [];

    if (!activeHashes.includes(incomingHash)) {
        throw new AppError(401, "Refresh token has been revoked.");
    }

    const { token, refreshToken } = await issueUserSessionTokens(user, incomingHash);

    return {
        user: publicUser(user),
        token,
        refreshToken,
    };
};

/**
 * Revoke the caller's refresh token hash in DB upon logout.
 */
const logoutUserSession = async (rawRefreshToken) => {
    if (!rawRefreshToken || typeof rawRefreshToken !== "string") return;

    try {
        const decoded = jwt.verify(rawRefreshToken, process.env.JWT_SECRET);
        if (decoded?.id) {
            const user = await User.findById(decoded.id).select("+refreshTokenHashes");
            if (user) {
                const targetHash = hashRefreshToken(rawRefreshToken);
                user.refreshTokenHashes = (user.refreshTokenHashes || []).filter(
                    (h) => h !== targetHash
                );
                await user.save();
            }
        }
    } catch {
        // Token may already be expired; cookie clearing still proceeds
    }
};

module.exports = {
    verifySignupOTP,
    sendSignupOTP,
    signupUser,
    loginUser,
    getMe,
    issueUserSessionTokens,
    refreshUserSession,
    logoutUserSession,
    forgotPassword,
    verifyResetCode,
    resetPassword,
};
