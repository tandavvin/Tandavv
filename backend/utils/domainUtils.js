// utils/domainUtils.js


const { domainToASCII } = require("node:url");
const { isIP } = require("node:net");

const PLATFORM_DOMAIN = "tandavv.in";

const RESERVED_SUBDOMAINS = new Set([
  "www",
  "api",
  "admin",
  "app",
  "dashboard",
  "inbox",
  "mail",
  "support",
  "status",
  "cdn",
  "assets",
  "static",
]);

/**
 * Normalize a domain into lowercase ASCII format.
 * Reject URLs, paths, ports, IP addresses and invalid hostnames.
 */
const normalizeDomain = (input) => {
  if (typeof input !== "string" || !input.trim()) {
    throw new Error("Please enter a valid domain.");
  }

  let domain = input.trim().toLowerCase();

  // Customers must enter a hostname, not a complete URL.
  if (
    domain.includes("://") ||
    domain.includes("/") ||
    domain.includes("?") ||
    domain.includes("#") ||
    domain.includes("@") ||
    domain.includes(":")
  ) {
    throw new Error("Enter only the domain name, without https:// or paths.");
  }

  // Remove a trailing DNS dot.
  domain = domain.replace(/\.$/, "");

  // Convert internationalized domains to ASCII.
  domain = domainToASCII(domain);

  if (!domain || domain.length > 253 || isIP(domain)) {
    throw new Error("Please enter a valid domain name.");
  }

  const labels = domain.split(".");

  if (
    labels.length < 2 ||
    labels.some(
      (label) =>
        !label ||
        label.length > 63 ||
        !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label)
    )
  ) {
    throw new Error("Please enter a valid domain name.");
  }

  return domain;
};

/**
 * Validate a domain according to its type.
 *
 * subdomain: shop.tandavv.in
 * custom: example.com
 */
const validateDomain = (input, domainType) => {
  const domain = normalizeDomain(input);

  if (!["subdomain", "custom"].includes(domainType)) {
    throw new Error("Invalid domain type.");
  }

  const isPlatformDomain =
    domain === PLATFORM_DOMAIN ||
    domain.endsWith(`.${PLATFORM_DOMAIN}`);

  if (domainType === "subdomain") {
    const suffix = `.${PLATFORM_DOMAIN}`;

    if (!domain.endsWith(suffix)) {
      throw new Error(`TANDAVV subdomains must end with ${suffix}.`);
    }

    const subdomain = domain.slice(0, -suffix.length);

    // Only allow one customer subdomain level.
    if (!subdomain || subdomain.includes(".")) {
      throw new Error("Enter a single TANDAVV subdomain.");
    }

    if (RESERVED_SUBDOMAINS.has(subdomain)) {
      throw new Error("This TANDAVV subdomain is reserved.");
    }
  }

  if (domainType === "custom" && isPlatformDomain) {
    throw new Error("TANDAVV platform domains cannot be added as custom domains.");
  }

  return domain;
};

module.exports = {
  PLATFORM_DOMAIN,
  RESERVED_SUBDOMAINS,
  normalizeDomain,
  validateDomain,
};
