// utils/sendEmail.js

const { Resend } = require("resend");

const resend = new Resend(process.env.API_KEY_RESEND);

const sendEmail = async ({
    to,
    subject,
    html,
    text,
    attachments = [],
}) => {
    if (!process.env.API_KEY_RESEND) {
        throw new Error("API_KEY_RESEND is missing");
    }

    const payload = {
        from: process.env.SMTP_FROM,
        to: Array.isArray(to) ? to : [to],
        subject,
        html,
        text,
    };

    if (attachments.length > 0) {
        payload.attachments = attachments;
    }

    const { data, error } = await resend.emails.send(payload);

    if (error) {
        console.error("Resend email error:", error);
        throw new Error(error.message || "Email sending failed");
    }

    return data;
};

module.exports = sendEmail;
