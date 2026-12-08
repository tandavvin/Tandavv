// utils/authCookie.js

const isProduction = process.env.NODE_ENV === "production";

const cookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
};

// Cookie clearing must match the original cookie's scope.
const clearCookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
};

const setAuthCookie = (res, token) => {
    res.cookie("token", token, cookieOptions);
};

const clearAuthCookie = (res) => {
    res.clearCookie("token", clearCookieOptions);
};

module.exports = {
    setAuthCookie,
    clearAuthCookie,
};
