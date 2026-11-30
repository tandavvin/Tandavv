// utils/dnsVerification.js

const dns = require("node:dns").promises;

const getVerificationRecord = async (domain) => {
  const verificationHost = `_tandavv-verification.${domain}`;

  try {
    const records = await dns.resolveTxt(verificationHost);

    return records
      .map((record) => record.join(""))
      .filter((record) => record.startsWith("tandavv-verification="));
  } catch (error) {
    if (
      error.code === "ENODATA" ||
      error.code === "ENOTFOUND" ||
      error.code === "ESERVFAIL"
    ) {
      return [];
    }

    throw error;
  }
};

module.exports = { getVerificationRecord };
