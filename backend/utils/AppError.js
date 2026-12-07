// utils/AppError.js

class AppError extends Error {
    constructor(status, message, extra = {}) {
        super(message);
        this.name = "AppError";
        this.status = status;
        this.extra = extra;
    }
}

const handleServiceError = (res, error, logLabel, fallbackMessage) => {
    if (error instanceof AppError) {
        return res.status(error.status).json({
            success: false,
            ...error.extra,
            message: error.message,
        });
    }

    console.error(logLabel, error);

    return res.status(500).json({
        success: false,
        message: fallbackMessage,
    });
};

module.exports = {
    AppError,
    handleServiceError,
};
