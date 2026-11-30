// models/StoreDomain.js


const mongoose = require("mongoose");

const { Schema } = mongoose;

const storeDomainSchema = new Schema(
  {
    // Store associated with this domain
    storeId: {
      type: Schema.Types.ObjectId,
      ref: "StoreConfig",
      required: true,
      index: true,
    },

    // Owner of the storefront
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // Normalized domain, e.g. shop.tandavv.in or example.com
    domain: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },

    // Subscription plan associated with this domain
    plan: {
      type: String,
      enum: ["starter", "pro", "business_growth"],
      required: true,
    },

    // Type of domain
    domainType: {
      type: String,
      enum: ["subdomain", "custom"],
      required: true,
    },

    // Domain verification
    isVerified: {
      type: Boolean,
      default: false,
    },

    // Whether DNS routing and SSL are ready to serve this storefront
    isRoutingReady: {
      type: Boolean,
      default: false,
    },


    verificationTokenHash: {
      type: String,
      default: null,
    },

    verifiedAt: {
      type: Date,
      default: null,
    },

    lastCheckedAt: {
      type: Date,
      default: null,
    },

    // Primary domain for this storefront
    isPrimary: {
      type: Boolean,
      default: false,
    },

    // Domain lifecycle
    status: {
      type: String,
      enum: ["pending", "active", "disabled"],
      default: "pending",
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// A storefront can have only one primary domain.
storeDomainSchema.index(
  { storeId: 1 },
  {
    unique: true,
    partialFilterExpression: { isPrimary: true },
  }
);

module.exports = mongoose.model("StoreDomain", storeDomainSchema);
