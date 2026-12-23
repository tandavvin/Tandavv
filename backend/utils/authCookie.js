// utils/authCookie.js

const isProduction = process.env.NODE_ENV === "production";

const ACCESS_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const REFRESH_COOKIE_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;

const baseCookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
};

const accessCookieOptions = {
    ...baseCookieOptions,
    maxAge: ACCESS_COOKIE_MAX_AGE_MS,
};

const refreshCookieOptions = {
    ...baseCookieOptions,
    maxAge: REFRESH_COOKIE_MAX_AGE_MS,
};

// Cookie clearing must match the original cookie's scope.
const clearCookieOptions = {
    ...baseCookieOptions,
};

const setAuthCookie = (res, token) => {
    res.cookie("token", token, accessCookieOptions);
};

const setAuthCookies = (res, accessToken, refreshToken) => {
    res.cookie("token", accessToken, accessCookieOptions);
    if (refreshToken) {
        res.cookie("refresh_token", refreshToken, refreshCookieOptions);
    }
};

const clearAuthCookie = (res) => {
    res.clearCookie("token", clearCookieOptions);
    res.clearCookie("refresh_token", clearCookieOptions);
};

module.exports = {
    ACCESS_COOKIE_MAX_AGE_MS,
    REFRESH_COOKIE_MAX_AGE_MS,
    setAuthCookie,
    setAuthCookies,
    clearAuthCookie,
};
