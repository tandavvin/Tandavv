// utils/sendEmail.js

const fs = require("fs/promises");
const path = require("path");
const { Resend } = require("resend");

let resendClient = null;
let cachedApiKey = null;

const getResendClient = () => {
  const apiKey = (
    process.env.API_KEY_RESEND ||
    process.env.RESEND_API_KEY ||
    ""
  ).trim();

  if (!apiKey) {
    throw new Error("API_KEY_RESEND is missing in environment variables");
  }

  if (!resendClient || cachedApiKey !== apiKey) {
    resendClient = new Resend(apiKey);
    cachedApiKey = apiKey;
  }

  return resendClient;
};

const getFromAddress = () => {
  const rawFrom = (
    process.env.RESEND_FROM ||
    process.env.EMAIL_FROM ||
    "onboarding@resend.dev"
  ).trim();

  if (rawFrom.includes("<")) {
    return rawFrom;
  }

  return `Tandav Support <${rawFrom}>`;
};

const formatAttachments = async (attachments) => {
  if (!Array.isArray(attachments) || attachments.length === 0) {
    return undefined;
  }

  return Promise.all(
    attachments.map(async (att) => {
      const formatted = {};

      if (att.content !== undefined) {
        formatted.content = att.content;
      } else if (att.path) {
        if (/^https?:\/\//i.test(att.path)) {
          formatted.path = att.path;
        } else {
          // Resend expects file content (Buffer/base64) for local files rather than a local path.
          formatted.content = await fs.readFile(att.path);
        }
      }

      const filename =
        att.filename !== undefined
          ? att.filename
          : att.path
            ? path.basename(att.path)
            : undefined;
      if (filename !== undefined) {
        formatted.filename = filename;
      }

      const contentType = att.contentType || att.content_type;
      if (contentType) {
        formatted.contentType = contentType;
      }

      const contentId = att.contentId || att.content_id || att.cid;
      if (contentId) {
        formatted.contentId = contentId;
      }

      return formatted;
    })
  );
};

const sendEmail = async ({ to, subject, html, text, attachments }) => {
  const resend = getResendClient();
  const formattedAttachments = await formatAttachments(attachments);

  const payload = {
    from: getFromAddress(),
    to,
    subject,
    ...(html !== undefined ? { html } : {}),
    ...(text !== undefined ? { text } : {}),
    ...(formattedAttachments ? { attachments: formattedAttachments } : {}),
  };

  const { data, error } = await resend.emails.send(payload);

  if (error) {
    const err = new Error(error.message || "Failed to send email via Resend");
    err.name = error.name || "ResendError";
    err.statusCode = error.statusCode ?? null;
    throw err;
  }

  return data;
};

module.exports = sendEmail;
