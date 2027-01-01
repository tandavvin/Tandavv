// tests/phase3.test.js
//
// Phase 3 — Step 1: Subscription lifecycle verification suite.

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const http = require("node:http");
const mongoose = require("mongoose");

process.env.JWT_SECRET = "phase3-test-secret-phase3-test-secret";
process.env.API_KEY_RESEND = "re_test_dummy";
process.env.RAZORPAY_KEY_ID = "rzp_test_tandavv_123";
process.env.RAZORPAY_KEY_SECRET = "rzp_secret_tandavv_456";
process.env.RAZORPAY_WEBHOOK_SECRET = "rzp_webhook_secret_789";
process.env.SUBSCRIPTION_GRACE_DAYS = "7";

const { setRazorpayClient } = require("../config/paymentGateway");
const Subscription = require("../models/Subscription");
const StoreConfig = require("../models/StoreConfig");
const StoreDomain = require("../models/StoreDomain");
const Payment = require("../models/Payment");
const TemplatePurchase = require("../models/TemplatePurchase");
const User = require("../models/User");
const Invoice = require("../models/Invoice");
const Counter = require("../models/Counter");
const subscriptionService = require("../services/subscriptionService");
const entitlementService = require("../services/entitlementService");
const domainService = require("../services/domainService");
const publicService = require("../services/publicService");
const adminProductService = require("../services/adminProductService");
const configService = require("../services/configService");
const invoiceService = require("../services/invoiceService");
const subscriptionController = require("../controllers/subscriptionController");
const invoiceController = require("../controllers/invoiceController");
const paymentController = require("../controllers/paymentController");
const billingController = require("../controllers/billingController");
const app = require("../app");

const oid = () => new mongoose.Types.ObjectId();

const mockRes = () => {
    const r = { code: 200, body: null, headers: {} };
    r.status = (c) => {
        r.code = c;
        return r;
    };
    r.json = (b) => {
        r.body = b;
        return r;
    };
    r.send = (b) => {
        r.body = b;
        return r;
    };
    r.setHeader = (k, v) => {
        r.headers[k] = v;
    };
    return r;
};

function installSubscriptionFakeDb() {
    const stores = [];
    const subscriptions = [];
    const payments = [];
    const domains = [];
    const users = [];
    const invoices = [];
    const counters = [];

    const clone = (doc) => JSON.parse(JSON.stringify(doc));

    const getVal = (doc, path) =>
        String(path)
            .split(".")
            .reduce((acc, part) => (acc == null ? undefined : acc[part]), doc);

    const matches = (doc, filter = {}) => {
        for (const [k, v] of Object.entries(filter)) {
            if (k === "$or") {
                if (!v.some((sub) => matches(doc, sub))) return false;
                continue;
            }
            const actual = getVal(doc, k);
            if (v && typeof v === "object" && !mongoose.isValidObjectId(v) && !(v instanceof Date)) {
                if ("$in" in v && !v.$in.map(String).includes(String(actual))) return false;
                if ("$ne" in v) {
                    if (Array.isArray(actual)) {
                        if (actual.map(String).includes(String(v.$ne))) return false;
                    } else if (String(actual) === String(v.$ne)) {
                        return false;
                    }
                }
            } else if (String(actual) !== String(v)) {
                return false;
            }
        }
        return true;
    };

    const wrap = (col, raw) => ({
        ...raw,
        toObject() {
            return clone(raw);
        },
        set(k, v) {
            this[k] = v;
            raw[k] = v;
        },
        markModified() {},
        async save() {
            this.updatedAt = new Date();
            Object.assign(raw, clone(this));
            return this;
        },
    });

    const makeQuery = (rows, single = false) => {
        let sortDir = -1;
        let skipN = 0;
        let limitN = null;
        const populates = [];
        let useLean = false;
        const q = {
            select() {
                return q;
            },
            sort(spec) {
                if (spec?.createdAt) sortDir = spec.createdAt;
                return q;
            },
            skip(n) {
                skipN = n;
                return q;
            },
            limit(n) {
                limitN = n;
                return q;
            },
            populate(field) {
                populates.push(field);
                return q;
            },
            lean() {
                useLean = true;
                return resolve();
            },
            then(a, b) {
                return resolve().then(a, b);
            },
            catch(b) {
                return resolve().catch(b);
            },
        };

        const resolve = async () => {
            if (single) {
                if (!rows) return null;
                if (!useLean && populates.length === 0) return rows;
                let out = useLean ? clone(rows) : rows;
                for (const p of populates) {
                    if (p === "storeId" && out.storeId) {
                        const s = stores.find((x) => String(x._id) === String(out.storeId));
                        if (s) out = { ...out, storeId: clone(s) };
                    }
                }
                return out;
            }
            const sorted = [...rows].sort((a, b) => {
                const ta = new Date(a.createdAt || 0).getTime();
                const tb = new Date(b.createdAt || 0).getTime();
                return sortDir === -1 ? tb - ta : ta - tb;
            });
            const sliced = sorted.slice(skipN, limitN !== null ? skipN + limitN : undefined);
            return sliced.map((r) => {
                const out = clone(r);
                for (const p of populates) {
                    if (p === "storeId" && out.storeId) {
                        const s = stores.find((x) => String(x._id) === String(out.storeId));
                        if (s) out.storeId = clone(s);
                    }
                }
                return out;
            });
        };
        return q;
    };

    StoreConfig.create = async (d) => {
        const doc = wrap(stores, {
            _id: oid(),
            plan: "starter",
            status: "active",
            createdAt: new Date(),
            ...clone(d),
        });
        stores.push(doc);
        return doc;
    };
    StoreConfig.find = (f = {}) => makeQuery(stores.filter((d) => matches(d, f)), false);
    StoreConfig.findOne = (f) => makeQuery(stores.find((d) => matches(d, f)) || null, true);
    StoreConfig.findById = (id) => makeQuery(stores.find((d) => String(d._id) === String(id)) || null, true);
    StoreConfig.findOneAndUpdate = async (f, upd) => {
        const d = stores.find((x) => matches(x, f));
        if (!d) return null;
        if (upd.$set) Object.assign(d, clone(upd.$set));
        return d;
    };

    const applyUpdate = (d, upd) => {
        if (upd.$set) Object.assign(d, clone(upd.$set));
        if (upd.$inc) {
            for (const [k, v] of Object.entries(upd.$inc)) {
                d[k] = Number(d[k] || 0) + v;
            }
        }
        if (upd.$addToSet) {
            for (const [k, v] of Object.entries(upd.$addToSet)) {
                d[k] = d[k] || [];
                if (!d[k].map(String).includes(String(v))) d[k].push(clone(v));
            }
        }
        d.updatedAt = new Date();
        return d;
    };

    Payment.create = async (input) => {
        const inst = new Payment(input);
        await inst.validate();
        const doc = wrap(payments, {
            _id: oid(),
            createdAt: new Date(),
            updatedAt: new Date(),
            status: "created",
            webhookEvents: [],
            ...clone(input),
        });
        payments.push(doc);
        return doc;
    };
    Payment.find = (f = {}) => makeQuery(payments.filter((d) => matches(d, f)), false);
    Payment.countDocuments = async (f = {}) => payments.filter((d) => matches(d, f)).length;
    Payment.findOne = (f = {}) => makeQuery(payments.find((d) => matches(d, f)) || null, true);
    Payment.findById = (id) => makeQuery(payments.find((d) => String(d._id) === String(id)) || null, true);
    Payment.findOneAndUpdate = async (f, upd) => {
        const d = payments.find((x) => matches(x, f));
        return d ? applyUpdate(d, upd) : null;
    };

    TemplatePurchase.find = () => makeQuery([], false);

    Subscription.create = async (input) => {
        const isArr = Array.isArray(input);
        const items = isArr ? input : [input];
        const out = [];
        for (const item of items) {
            const inst = new Subscription(item);
            await inst.validate();
            const doc = wrap(subscriptions, {
                _id: oid(),
                createdAt: new Date(Date.now() + subscriptions.length),
                updatedAt: new Date(),
                status: "active",
                graceUntil: null,
                cancelAtPeriodEnd: false,
                expiredAt: null,
                cancelledAt: null,
                renewalCount: 0,
                renewalPaymentIds: [],
                ...clone(item),
            });
            subscriptions.push(doc);
            out.push(doc);
        }
        return isArr ? out : out[0];
    };
    Subscription.find = (f = {}) => makeQuery(subscriptions.filter((d) => matches(d, f)), false);
    Subscription.findOne = (f = {}) => makeQuery(subscriptions.find((d) => matches(d, f)) || null, true);
    Subscription.findById = (id) => makeQuery(subscriptions.find((d) => String(d._id) === String(id)) || null, true);
    Subscription.findOneAndUpdate = async (f, upd) => {
        const d = subscriptions.find((x) => matches(x, f));
        return d ? applyUpdate(d, upd) : null;
    };
    Subscription.updateMany = async (f, upd) => {
        let count = 0;
        for (const d of subscriptions) {
            if (matches(d, f)) {
                if (upd.$set) Object.assign(d, clone(upd.$set));
                count += 1;
            }
        }
        return { modifiedCount: count };
    };

    StoreDomain.create = async (input) => {
        const doc = wrap(domains, {
            _id: oid(),
            createdAt: new Date(),
            updatedAt: new Date(),
            ...clone(input),
        });
        domains.push(doc);
        return doc;
    };
    StoreDomain.findOne = (f = {}) => makeQuery(domains.find((d) => matches(d, f)) || null, true);

    User.findById = (id) => makeQuery(users.find((u) => String(u._id) === String(id)) || null, true);
    User.findByIdAndUpdate = (id, upd) => {
        const u = users.find((x) => String(x._id) === String(id)) || null;
        if (!u) return makeQuery(null, true);
        if (upd.$set) Object.assign(u, clone(upd.$set));
        return makeQuery(u, true);
    };
    User.create = async (d) => {
        const doc = wrap(users, { _id: d._id || oid(), ...clone(d) });
        users.push(doc);
        return doc;
    };

    Invoice.create = async (input) => {
        const isArr = Array.isArray(input);
        const items = isArr ? input : [input];
        const out = [];
        for (const item of items) {
            const inst = new Invoice(item);
            await inst.validate();
            if (invoices.some((inv) => String(inv.paymentId) === String(item.paymentId))) {
                const dupErr = new Error("Duplicate paymentId");
                dupErr.code = 11000;
                throw dupErr;
            }
            const doc = wrap(invoices, {
                _id: oid(),
                createdAt: new Date(Date.now() + invoices.length),
                updatedAt: new Date(),
                ...clone(item),
            });
            invoices.push(doc);
            out.push(doc);
        }
        return isArr ? out : out[0];
    };
    Invoice.find = (f = {}) => makeQuery(invoices.filter((d) => matches(d, f)), false);
    Invoice.findOne = (f = {}) => makeQuery(invoices.find((d) => matches(d, f)) || null, true);
    Invoice.countDocuments = async (f = {}) => invoices.filter((d) => matches(d, f)).length;

    Counter.findOneAndUpdate = async (f, upd, opts = {}) => {
        let c = counters.find((x) => String(x._id) === String(f._id));
        if (!c && opts.upsert) {
            c = { _id: f._id, seq: 0 };
            counters.push(c);
        }
        if (!c) return null;
        if (upd.$inc) {
            for (const [k, v] of Object.entries(upd.$inc)) {
                c[k] = Number(c[k] || 0) + v;
            }
        }
        return clone(c);
    };

    return { stores, subscriptions, payments, domains, users, invoices, counters };
}

const results = [];
let passed = 0;
async function test(name, fn) {
    try {
        await fn();
        passed += 1;
        results.push(`  ok   ${name}`);
    } catch (err) {
        results.push(`  FAIL ${name}\n       ${err.stack || err.message}`);
        process.exitCode = 1;
    }
}

(async () => {
    const db = installSubscriptionFakeDb();

    let orderSeq = 0;
    setRazorpayClient({
        orders: {
            create: async (opts) => {
                orderSeq += 1;
                return {
                    id: `order_renew_${orderSeq}`,
                    amount: opts.amount,
                    currency: opts.currency,
                    receipt: opts.receipt,
                    notes: opts.notes,
                    status: "created",
                };
            },
        },
    });

    await test("Subscription schema accepts lifecycle fields and grace_period status", async () => {
        const sub = new Subscription({
            userId: oid(),
            storeId: oid(),
            plan: "pro",
            billingCycle: "monthly",
            amount: 49900,
            status: "grace_period",
            cancelAtPeriodEnd: true,
            graceUntil: new Date(Date.now() + 86400000),
            renewalCount: 1,
        });
        await sub.validate();
    });

    await test("computeSubscriptionWindow sets null expiry for starter and +30/+365 days for paid plans", () => {
        const start = new Date("2026-01-01T00:00:00.000Z");
        const starterWin = subscriptionService.computeSubscriptionWindow({
            planId: "starter",
            billingCycle: "monthly",
            startDate: start,
        });
        assert.equal(starterWin.expiryDate, null);
        assert.equal(starterWin.isLifetime, true);

        const proWin = subscriptionService.computeSubscriptionWindow({
            planId: "pro",
            billingCycle: "monthly",
            startDate: start,
            durationDays: 30,
        });
        assert.equal(proWin.isLifetime, false);
        assert.equal(proWin.expiryDate.toISOString(), "2026-01-31T00:00:00.000Z");

        const bizWin = subscriptionService.computeSubscriptionWindow({
            planId: "business_growth",
            billingCycle: "yearly",
            startDate: start,
            durationDays: 365,
        });
        assert.equal(bizWin.expiryDate.toISOString(), "2027-01-01T00:00:00.000Z");
    });

    await test("evaluateSubscriptionLifecycle detects 7-day grace period, final expiry, and cancel-at-period-end without grace", () => {
        const now = new Date("2026-06-15T00:00:00.000Z");

        // Expired 5 days ago -> enters 7-day grace_period (June 17)
        const withinGrace = subscriptionService.evaluateSubscriptionLifecycle(
            {
                plan: "pro",
                status: "active",
                expiryDate: new Date("2026-06-10T00:00:00.000Z"),
                cancelAtPeriodEnd: false,
            },
            now
        );
        assert.equal(withinGrace.effectiveStatus, "grace_period");
        assert.equal(withinGrace.isInGracePeriod, true);
        assert.equal(withinGrace.shouldDowngradeStore, false);
        assert.equal(withinGrace.needsSync, true);

        // Expired 10 days ago -> grace period elapsed -> expired + downgrade
        const pastGrace = subscriptionService.evaluateSubscriptionLifecycle(
            {
                plan: "pro",
                status: "active",
                expiryDate: new Date("2026-06-05T00:00:00.000Z"),
                cancelAtPeriodEnd: false,
            },
            now
        );
        assert.equal(pastGrace.effectiveStatus, "expired");
        assert.equal(pastGrace.isExpired, true);
        assert.equal(pastGrace.shouldDowngradeStore, true);

        // Cancelled at period end -> cancelled immediately at expiry, NO grace period
        const cancelAtEnd = subscriptionService.evaluateSubscriptionLifecycle(
            {
                plan: "pro",
                status: "active",
                expiryDate: new Date("2026-06-10T00:00:00.000Z"),
                cancelAtPeriodEnd: true,
            },
            now
        );
        assert.equal(cancelAtEnd.effectiveStatus, "cancelled");
        assert.equal(cancelAtEnd.shouldDowngradeStore, true);

        // Grace period whose graceUntil is still in the future stays grace_period
        const inGrace = subscriptionService.evaluateSubscriptionLifecycle(
            {
                plan: "pro",
                status: "active",
                expiryDate: new Date("2026-06-10T00:00:00.000Z"),
                graceUntil: new Date("2026-06-18T00:00:00.000Z"),
            },
            now
        );
        assert.equal(inGrace.effectiveStatus, "grace_period");
        assert.equal(inGrace.isInGracePeriod, true);
    });

    const userA = String(oid());
    const userB = String(oid());
    await User.create({
        _id: userA,
        name: "Bikas Gupta",
        username: "bikas_inv",
        email: "bikas.inv@example.com",
    });
    let storeA;

    await test("activateStoreSubscription supersedes prior active subscription and syncs StoreConfig.plan", async () => {
        storeA = await StoreConfig.create({ userId: userA, storeName: "Alpha Store", plan: "starter" });

        const sub1 = await subscriptionService.activateStoreSubscription({
            userId: userA,
            storeId: storeA._id,
            planId: "starter",
            billingCycle: "monthly",
        });
        assert.equal(sub1.status, "active");
        assert.equal(sub1.expiryDate, null);

        const sub2 = await subscriptionService.activateStoreSubscription({
            userId: userA,
            storeId: storeA._id,
            planId: "pro",
            billingCycle: "monthly",
        });
        assert.equal(sub2.status, "active");
        assert.equal(sub2.amount, 49900);
        assert.equal(storeA.plan, "pro");

        const firstInDb = db.subscriptions.find((s) => String(s._id) === String(sub1._id));
        assert.equal(firstInDb.status, "cancelled");
    });

    await test("subscription endpoints sync stale expiry, enforce ownership, and return lifecycle metadata", async () => {
        // Insert an expired active subscription for a second store
        const storeA2 = await StoreConfig.create({ userId: userA, storeName: "Old Store", plan: "pro" });
        const staleSub = await Subscription.create({
            userId: userA,
            storeId: storeA2._id,
            plan: "pro",
            billingCycle: "monthly",
            amount: 49900,
            status: "active",
            startDate: new Date("2025-01-01T00:00:00.000Z"),
            expiryDate: new Date("2025-02-01T00:00:00.000Z"),
        });

        const rList = mockRes();
        await subscriptionController.getUserSubscriptions(
            { user: { id: userA }, query: { status: "expired" } },
            rList
        );
        assert.equal(rList.code, 200);
        assert.equal(rList.body.data.length, 1);
        assert.equal(String(rList.body.data[0]._id), String(staleSub._id));
        assert.equal(rList.body.data[0].lifecycle.isExpired, true);

        const rStore = mockRes();
        await subscriptionController.getStoreSubscription(
            { user: { id: userA }, params: { storeId: String(storeA._id) } },
            rStore
        );
        assert.equal(rStore.code, 200);
        assert.equal(rStore.body.data.subscription.plan, "pro");
        assert.equal(rStore.body.data.subscription.lifecycle.isActive, true);

        const rOtherUser = mockRes();
        await subscriptionController.getSubscriptionDetails(
            { user: { id: userB }, params: { subscriptionId: String(staleSub._id) } },
            rOtherUser
        );
        assert.equal(rOtherUser.code, 404);
    });

    await test("calculateRenewalWindow extends from max(now, currentExpiryDate)", () => {
        const now = new Date("2026-06-15T00:00:00.000Z");

        // Before expiry: extends from currentExpiryDate (June 25 -> July 25)
        const activeRenew = subscriptionService.calculateRenewalWindow({
            currentExpiryDate: new Date("2026-06-25T00:00:00.000Z"),
            durationDays: 30,
            now,
        });
        assert.equal(activeRenew.newExpiryDate.toISOString(), "2026-07-25T00:00:00.000Z");

        // After expiry / during grace: extends from now (June 15 -> July 15)
        const expiredRenew = subscriptionService.calculateRenewalWindow({
            currentExpiryDate: new Date("2026-06-10T00:00:00.000Z"),
            durationDays: 30,
            now,
        });
        assert.equal(expiredRenew.newExpiryDate.toISOString(), "2026-07-15T00:00:00.000Z");
    });

    await test("renewal checkout & verify extend active subscription without creating duplicates and are idempotent", async () => {
        const activeProSub = db.subscriptions.find(
            (s) => String(s.storeId) === String(storeA._id) && s.status === "active"
        );
        const subCountBefore = db.subscriptions.length;
        const originalExpiryMs = new Date(activeProSub.expiryDate).getTime();

        const rCheckout = mockRes();
        await subscriptionController.initiateRenewalCheckout(
            {
                user: { id: userA },
                params: { subscriptionId: String(activeProSub._id) },
                body: { billingCycle: "yearly", amount: 1 }, // tampered amount ignored
            },
            rCheckout
        );
        assert.equal(rCheckout.code, 200);
        assert.equal(rCheckout.body.data.amount, 478800);
        const orderId = rCheckout.body.data.orderId;

        const sig = crypto
            .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
            .update(`${orderId}|pay_renew_1`)
            .digest("hex");

        // Invalid signature rejected
        const rBad = mockRes();
        await subscriptionController.verifyRenewalPayment(
            {
                user: { id: userA },
                params: { subscriptionId: String(activeProSub._id) },
                body: { razorpay_order_id: orderId, razorpay_payment_id: "pay_renew_1", razorpay_signature: "0".repeat(64) },
            },
            rBad
        );
        assert.equal(rBad.code, 400);

        // Valid verification extends existing subscription
        const rVerify = mockRes();
        await subscriptionController.verifyRenewalPayment(
            {
                user: { id: userA },
                params: { subscriptionId: String(activeProSub._id) },
                body: { razorpay_order_id: orderId, razorpay_payment_id: "pay_renew_1", razorpay_signature: sig },
            },
            rVerify
        );
        assert.equal(rVerify.code, 200);
        assert.equal(rVerify.body.data.alreadyRenewed, false);
        assert.equal(rVerify.body.data.subscription.renewalCount, 1);
        assert.equal(db.subscriptions.length, subCountBefore);
        const extendedMs = new Date(rVerify.body.data.subscription.expiryDate).getTime();
        assert.ok(extendedMs - originalExpiryMs >= 364 * 86400000);

        // Duplicate verify call does not double-extend
        const rDup = mockRes();
        await subscriptionController.verifyRenewalPayment(
            {
                user: { id: userA },
                params: { subscriptionId: String(activeProSub._id) },
                body: { razorpay_order_id: orderId, razorpay_payment_id: "pay_renew_1", razorpay_signature: sig },
            },
            rDup
        );
        assert.equal(rDup.code, 200);
        assert.equal(rDup.body.data.alreadyRenewed, true);
        assert.equal(rDup.body.data.subscription.renewalCount, 1);
        assert.equal(new Date(rDup.body.data.subscription.expiryDate).getTime(), extendedMs);
    });

    await test("grace_period subscription is restored to active via Razorpay webhook idempotently", async () => {
        const graceStore = await StoreConfig.create({ userId: userA, storeName: "Grace Store", plan: "pro" });
        const graceSub = await Subscription.create({
            userId: userA,
            storeId: graceStore._id,
            plan: "pro",
            billingCycle: "monthly",
            amount: 49900,
            status: "grace_period",
            startDate: new Date(Date.now() - 32 * 86400000),
            expiryDate: new Date(Date.now() - 2 * 86400000),
            graceUntil: new Date(Date.now() + 5 * 86400000),
            cancelAtPeriodEnd: true,
        });

        const rCheckout = mockRes();
        await subscriptionController.initiateRenewalCheckout(
            {
                user: { id: userA },
                params: { subscriptionId: String(graceSub._id) },
                body: { plan: "business_growth", billingCycle: "monthly" },
            },
            rCheckout
        );
        assert.equal(rCheckout.code, 200);
        assert.equal(rCheckout.body.data.amount, 149900);
        const webhookOrderId = rCheckout.body.data.orderId;

        const server = http.createServer(app);
        await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
        const { port } = server.address();

        try {
            const payload = JSON.stringify({
                event: "payment.captured",
                payload: {
                    payment: {
                        entity: {
                            id: "pay_wh_renew_1",
                            order_id: webhookOrderId,
                            amount: 149900,
                            currency: "INR",
                            status: "captured",
                        },
                    },
                },
            });
            const sig = crypto
                .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET)
                .update(Buffer.from(payload, "utf8"))
                .digest("hex");

            const res1 = await fetch(`http://127.0.0.1:${port}/api/payments/webhook/razorpay`, {
                method: "POST",
                headers: { "Content-Type": "application/json", "x-razorpay-signature": sig },
                body: payload,
            });
            assert.equal(res1.status, 200);
            const json1 = await res1.json();
            assert.equal(json1.captured, true);
            assert.equal(json1.renewal.alreadyRenewed, false);
            assert.equal(json1.renewal.subscription.status, "active");
            assert.equal(json1.renewal.subscription.plan, "business_growth");
            assert.equal(json1.renewal.subscription.cancelAtPeriodEnd, false);
            assert.equal(graceStore.plan, "business_growth");

            // Duplicate webhook delivery must be idempotent
            const res2 = await fetch(`http://127.0.0.1:${port}/api/payments/webhook/razorpay`, {
                method: "POST",
                headers: { "Content-Type": "application/json", "x-razorpay-signature": sig },
                body: payload,
            });
            assert.equal(res2.status, 200);
            const json2 = await res2.json();
            assert.equal(json2.duplicate, true);
            assert.equal(graceSub.renewalCount, 1);
        } finally {
            await new Promise((resolve) => server.close(resolve));
        }
    });

    await test("grace_period retains paid entitlements while expired downgrades to Starter and preserves store data", async () => {
        const existingProducts = Array.from({ length: 12 }, (_, idx) => ({
            _id: `prod_${idx + 1}`,
            name: `Item ${idx + 1}`,
            price: "199",
            description: "Kept on expiry",
        }));

        const bizStore = await StoreConfig.create({
            userId: userA,
            storeName: "Biz Storefront",
            slug: "biz-storefront",
            published: true,
            plan: "business_growth",
            products: { items: existingProducts },
            hero: { title: "Important Content" },
        });

        await StoreDomain.create({
            storeId: bizStore._id,
            userId: userA,
            domain: "shop.bizexample.com",
            plan: "business_growth",
            domainType: "custom",
            isVerified: true,
            isRoutingReady: true,
            status: "active",
        });

        // 1. Within 7-day grace period (expired 2 days ago) -> retains Business Growth features
        const bizSub = await Subscription.create({
            userId: userA,
            storeId: bizStore._id,
            plan: "business_growth",
            billingCycle: "monthly",
            amount: 149900,
            status: "active",
            startDate: new Date(Date.now() - 32 * 86400000),
            expiryDate: new Date(Date.now() - 2 * 86400000),
        });

        const graceEnt = await entitlementService.getStoreEntitlements(bizStore._id);
        assert.equal(graceEnt.effectivePlan, "business_growth");
        assert.equal(graceEnt.isInGracePeriod, true);
        assert.equal(graceEnt.allowCustomDomain, true);
        assert.equal(graceEnt.maxProducts, null);
        assert.equal(bizSub.status, "grace_period");
        assert.equal(bizStore.plan, "business_growth");

        // Custom domain still resolves during grace period
        const resolvedDuringGrace = await publicService.resolvePublicStore("shop.bizexample.com");
        assert.equal(resolvedDuringGrace.storeName, "Biz Storefront");

        // 2. Move graceUntil into the past -> final expiry triggers Starter downgrade without losing data
        bizSub.graceUntil = new Date(Date.now() - 60000);
        const expiredEnt = await entitlementService.getStoreEntitlements(bizStore._id);
        assert.equal(expiredEnt.effectivePlan, "starter");
        assert.equal(expiredEnt.subscriptionStatus, "expired");
        assert.equal(expiredEnt.isDowngraded, true);
        assert.equal(expiredEnt.allowCustomDomain, false);
        assert.equal(expiredEnt.maxProducts, 10);
        assert.equal(bizStore.plan, "starter");
        assert.equal(bizStore.published, true);
        assert.equal(bizStore.products.items.length, 12);
        assert.equal(bizStore.hero.title, "Important Content");

        // Public /s/:slug storefront still works, while custom domain routing is restricted
        const slugPublic = await publicService.getPublicStore("biz-storefront");
        assert.equal(slugPublic.storeName, "Biz Storefront");

        await assert.rejects(
            () => publicService.resolvePublicStore("shop.bizexample.com"),
            (err) => err.status === 403 && err.extra?.code === "SUBSCRIPTION_DOMAIN_RESTRICTED"
        );

        await assert.rejects(
            () =>
                domainService.checkDomainAvailability(userA, {
                    domain: "newshop.bizexample.com",
                    domainType: "custom",
                    storeId: String(bizStore._id),
                }),
            (err) => err.status === 403 && err.extra?.code === "DOMAIN_NOT_INCLUDED"
        );

        // Adding a new product above Starter limit (10) is blocked, while editing existing 12 items works
        await assert.rejects(
            () =>
                adminProductService.createProduct({
                    storeId: String(bizStore._id),
                    name: "Blocked 13th Product",
                    price: 499,
                }),
            (err) => err.status === 403 && err.extra?.code === "PLAN_PRODUCT_LIMIT_REACHED"
        );

        const updatedExisting = await configService.updateConfig(
            userA,
            String(bizStore._id),
            { products: { items: existingProducts } }
        );
        assert.equal(updatedExisting.products.items.length, 12);

        await assert.rejects(
            () =>
                configService.updateConfig(userA, String(bizStore._id), {
                    products: {
                        items: [
                            ...existingProducts,
                            { name: "13th Item", price: "299" },
                        ],
                    },
                }),
            (err) => err.status === 403 && err.extra?.code === "PLAN_PRODUCT_LIMIT_REACHED"
        );

        // Entitlements HTTP endpoint returns downgraded state
        const rEnt = mockRes();
        await subscriptionController.getStoreEntitlements(
            { user: { id: userA }, params: { storeId: String(bizStore._id) } },
            rEnt
        );
        assert.equal(rEnt.code, 200);
        assert.equal(rEnt.body.data.effectivePlan, "starter");
        assert.equal(rEnt.body.data.isDowngraded, true);
    });

    await test("processExpiredSubscriptions handles grace, expiry, cancellation, Starter, and repeated sweeps", async () => {
        const now = new Date("2026-12-08T12:00:00.000Z");

        // Active subscription: expired 2 days ago.
        // Expected: grace_period.
        const graceStore = await StoreConfig.create({
            userId: userB,
            storeName: "Scheduler Grace Store",
            plan: "pro",
        });

        const graceSub = await Subscription.create({
            userId: userB,
            storeId: graceStore._id,
            plan: "pro",
            billingCycle: "monthly",
            amount: 49900,
            status: "active",
            startDate: new Date("2026-10-01T00:00:00.000Z"),
            expiryDate: new Date("2026-12-06T12:00:00.000Z"),
        });

        // Active subscription: expired 10 days ago.
        // Expected: expired + Starter downgrade.
        const expiredStore = await StoreConfig.create({
            userId: userB,
            storeName: "Scheduler Expired Store",
            plan: "pro",
        });

        const expiredSub = await Subscription.create({
            userId: userB,
            storeId: expiredStore._id,
            plan: "pro",
            billingCycle: "monthly",
            amount: 49900,
            status: "active",
            startDate: new Date("2026-10-01T00:00:00.000Z"),
            expiryDate: new Date("2026-11-28T12:00:00.000Z"),
        });

        // Active subscription with cancellation scheduled.
        // Expected: cancelled directly, without grace.
        const cancelledStore = await StoreConfig.create({
            userId: userB,
            storeName: "Scheduler Cancelled Store",
            plan: "business_growth",
        });

        const cancelledSub = await Subscription.create({
            userId: userB,
            storeId: cancelledStore._id,
            plan: "business_growth",
            billingCycle: "monthly",
            amount: 149900,
            status: "active",
            cancelAtPeriodEnd: true,
            startDate: new Date("2026-10-01T00:00:00.000Z"),
            expiryDate: new Date("2026-12-07T12:00:00.000Z"),
        });

        // Already in grace period, but grace has elapsed.
        // Expected: expired + Starter downgrade.
        const graceExpiredStore = await StoreConfig.create({
            userId: userB,
            storeName: "Scheduler Grace Expired Store",
            plan: "pro",
        });

        const graceExpiredSub = await Subscription.create({
            userId: userB,
            storeId: graceExpiredStore._id,
            plan: "pro",
            billingCycle: "monthly",
            amount: 49900,
            status: "grace_period",
            startDate: new Date("2026-10-01T00:00:00.000Z"),
            expiryDate: new Date("2026-11-28T12:00:00.000Z"),
            graceUntil: new Date("2026-12-07T12:00:00.000Z"),
        });

        // Future expiry: must remain active.
        const futureStore = await StoreConfig.create({
            userId: userB,
            storeName: "Scheduler Future Store",
            plan: "pro",
        });

        const futureSub = await Subscription.create({
            userId: userB,
            storeId: futureStore._id,
            plan: "pro",
            billingCycle: "monthly",
            amount: 49900,
            status: "active",
            startDate: new Date("2026-12-01T00:00:00.000Z"),
            expiryDate: new Date("2026-12-20T00:00:00.000Z"),
        });

        // Starter lifetime subscription: must remain active.
        const starterStore = await StoreConfig.create({
            userId: userB,
            storeName: "Scheduler Starter Store",
            plan: "starter",
        });

        const starterSub = await Subscription.create({
            userId: userB,
            storeId: starterStore._id,
            plan: "starter",
            billingCycle: "monthly",
            amount: 0,
            status: "active",
            startDate: new Date("2026-10-01T00:00:00.000Z"),
            expiryDate: null,
        });

        // Run the first sweep using a fixed date.
        const firstSweep =
            await subscriptionService.processExpiredSubscriptions(now);

        // Verify each targeted subscription in the fake DB store.
        const stored = (id) =>
            db.subscriptions.find((s) => String(s._id) === String(id));

        assert.equal(stored(graceSub._id).status, "grace_period");
        assert.equal(stored(expiredSub._id).status, "expired");
        assert.equal(stored(cancelledSub._id).status, "cancelled");
        assert.equal(stored(graceExpiredSub._id).status, "expired");
        assert.equal(stored(futureSub._id).status, "active");
        assert.equal(stored(starterSub._id).status, "active");

        // Verify paid stores are downgraded only when their subscriptions end.
        assert.equal(graceStore.plan, "pro");
        assert.equal(expiredStore.plan, "starter");
        assert.equal(cancelledStore.plan, "starter");
        assert.equal(graceExpiredStore.plan, "starter");
        assert.equal(futureStore.plan, "pro");
        assert.equal(starterStore.plan, "starter");

        // The first sweep must have processed the expected transitions.
        assert.ok(firstSweep.transitionedToGrace >= 1);
        assert.ok(firstSweep.transitionedToExpired >= 2);
        assert.ok(firstSweep.transitionedToCancelled >= 1);

        // Run a second sweep at the same time.
        const secondSweep =
            await subscriptionService.processExpiredSubscriptions(now);

        // The already-transitioned records must not transition again.
        assert.equal(stored(graceSub._id).status, "grace_period");
        assert.equal(stored(expiredSub._id).status, "expired");
        assert.equal(stored(cancelledSub._id).status, "cancelled");
        assert.equal(stored(graceExpiredSub._id).status, "expired");

        // Second sweep at the exact same timestamp must perform zero additional transitions.
        assert.equal(secondSweep.transitionedToGrace, 0);
        assert.equal(secondSweep.transitionedToExpired, 0);
        assert.equal(secondSweep.transitionedToCancelled, 0);
    });

    await test("cancel at period end preserves access until expiry, supports resume, and skips grace period on expiry", async () => {
        const cStore = await StoreConfig.create({
            userId: userA,
            storeName: "Cancel Period End Store",
            plan: "business_growth",
            published: true,
        });
        const cSub = await Subscription.create({
            userId: userA,
            storeId: cStore._id,
            plan: "business_growth",
            billingCycle: "monthly",
            amount: 149900,
            status: "active",
            startDate: new Date(Date.now() - 5 * 86400000),
            expiryDate: new Date(Date.now() + 25 * 86400000),
        });

        // Cross-user cancel/resume blocked
        const rOther = mockRes();
        await subscriptionController.cancelSubscription(
            { user: { id: userB }, params: { subscriptionId: String(cSub._id) }, body: {} },
            rOther
        );
        assert.equal(rOther.code, 404);

        // Default cancel (at period end)
        const rCancel = mockRes();
        await subscriptionController.cancelSubscription(
            {
                user: { id: userA },
                params: { subscriptionId: String(cSub._id) },
                body: { reason: "Seasonal pause" },
            },
            rCancel
        );
        assert.equal(rCancel.code, 200);
        assert.equal(rCancel.body.data.subscription.status, "active");
        assert.equal(rCancel.body.data.subscription.cancelAtPeriodEnd, true);
        assert.equal(rCancel.body.data.subscription.cancellationReason, "Seasonal pause");

        // Paid entitlements remain active before expiry
        const entBeforeExpiry = await entitlementService.getStoreEntitlements(cStore._id);
        assert.equal(entBeforeExpiry.effectivePlan, "business_growth");

        // Repeated cancel at period end is idempotent
        const rRepeat = mockRes();
        await subscriptionController.cancelSubscription(
            { user: { id: userA }, params: { subscriptionId: String(cSub._id) }, body: {} },
            rRepeat
        );
        assert.equal(rRepeat.code, 200);
        assert.equal(rRepeat.body.data.alreadyScheduled, true);

        // Resume clears cancelAtPeriodEnd and reason
        const rResume = mockRes();
        await subscriptionController.resumeSubscription(
            { user: { id: userA }, params: { subscriptionId: String(cSub._id) } },
            rResume
        );
        assert.equal(rResume.code, 200);
        assert.equal(rResume.body.data.subscription.cancelAtPeriodEnd, false);
        assert.equal(rResume.body.data.subscription.cancellationReason, "");

        // Re-schedule cancel and move expiry into past -> transitions directly to cancelled (NO grace period)
        await subscriptionController.cancelSubscription(
            { user: { id: userA }, params: { subscriptionId: String(cSub._id) }, body: {} },
            mockRes()
        );
        cSub.expiryDate = new Date(Date.now() - 60000);
        const entAfterExpiry = await entitlementService.getStoreEntitlements(cStore._id);
        assert.equal(entAfterExpiry.subscriptionStatus, "cancelled");
        assert.equal(entAfterExpiry.isInGracePeriod, false);
        assert.equal(entAfterExpiry.effectivePlan, "starter");
        assert.equal(cStore.published, true);

        // Cannot resume once period-end cancellation has taken effect
        const rResumeAfter = mockRes();
        await subscriptionController.resumeSubscription(
            { user: { id: userA }, params: { subscriptionId: String(cSub._id) } },
            rResumeAfter
        );
        assert.equal(rResumeAfter.code, 409);
    });

    await test("immediate cancellation downgrades to Starter right away, preserves store data, and blocks resume", async () => {
        const immStore = await StoreConfig.create({
            userId: userA,
            storeName: "Immediate Cancel Store",
            plan: "pro",
            published: true,
            hero: { title: "Keep Me" },
        });
        const immSub = await Subscription.create({
            userId: userA,
            storeId: immStore._id,
            plan: "pro",
            billingCycle: "monthly",
            amount: 49900,
            status: "active",
            startDate: new Date(Date.now() - 2 * 86400000),
            expiryDate: new Date(Date.now() + 28 * 86400000),
        });

        const rImm = mockRes();
        await subscriptionController.cancelSubscription(
            {
                user: { id: userA },
                params: { subscriptionId: String(immSub._id) },
                body: { immediate: true, reason: "No longer needed" },
            },
            rImm
        );
        assert.equal(rImm.code, 200);
        assert.equal(rImm.body.data.subscription.status, "cancelled");
        assert.equal(rImm.body.data.subscription.cancelAtPeriodEnd, false);
        assert.equal(rImm.body.data.subscription.graceUntil, null);
        assert.equal(immStore.plan, "starter");
        assert.equal(immStore.published, true);
        assert.equal(immStore.hero.title, "Keep Me");

        // Repeated immediate cancel is idempotent
        const rImmDup = mockRes();
        await subscriptionController.cancelSubscription(
            {
                user: { id: userA },
                params: { subscriptionId: String(immSub._id) },
                body: { immediate: true },
            },
            rImmDup
        );
        assert.equal(rImmDup.code, 200);
        assert.equal(rImmDup.body.data.alreadyCancelled, true);

        // Resume blocked
        const rImmResume = mockRes();
        await subscriptionController.resumeSubscription(
            { user: { id: userA }, params: { subscriptionId: String(immSub._id) } },
            rImmResume
        );
        assert.equal(rImmResume.code, 409);
    });

    await test("calculateTaxBreakdown computes exact integer-paise GST breakdown summing to totalAmount", () => {
        const noTax = invoiceService.calculateTaxBreakdown(49900, { taxRatePercent: 0 });
        assert.equal(noTax.taxableAmount, 49900);
        assert.equal(noTax.taxAmount, 0);
        assert.equal(noTax.totalAmount, 49900);

        const intraGst = invoiceService.calculateTaxBreakdown(118000, {
            taxRatePercent: 18,
            taxType: "intra",
        });
        assert.equal(intraGst.taxableAmount, 100000);
        assert.equal(intraGst.taxAmount, 18000);
        assert.equal(intraGst.gstBreakdown.cgst, 9000);
        assert.equal(intraGst.gstBreakdown.sgst, 9000);
        assert.equal(intraGst.gstBreakdown.igst, 0);
        assert.equal(intraGst.taxableAmount + intraGst.taxAmount, 118000);

        const interGst = invoiceService.calculateTaxBreakdown(118000, {
            taxRatePercent: 18,
            taxType: "inter",
        });
        assert.equal(interGst.gstBreakdown.igst, 18000);
        assert.equal(interGst.gstBreakdown.cgst, 0);
    });

    await test("generateNextInvoiceNumber allocates sequential INV-YYYY-XXXX numbers safely under concurrency", async () => {
        const testYear = new Date().getUTCFullYear() + 5;
        const testDate = new Date(`${testYear}-03-01T00:00:00.000Z`);
        const prevCount = db.counters.find((c) => c._id === `invoice_${testYear}`)?.seq || 0;
        const numbers = await Promise.all([
            invoiceService.generateNextInvoiceNumber(testDate),
            invoiceService.generateNextInvoiceNumber(testDate),
            invoiceService.generateNextInvoiceNumber(testDate),
        ]);
        assert.equal(prevCount, 0);
        assert.equal(new Set(numbers).size, 3);
        assert.deepEqual(
            numbers.sort(),
            [`INV-${testYear}-0001`, `INV-${testYear}-0002`, `INV-${testYear}-0003`]
        );
    });

    await test("invoices are created idempotently for captured paid renewals, skipped for free/failed, and downloadable as PDF/HTML", async () => {
        // Earlier renewal tests in this suite already created 2 captured renewal payments for userA!
        assert.equal(db.invoices.length, 2);
        const firstInv = db.invoices[0];
        assert.match(firstInv.invoiceNumber, /^INV-\d{4}-\d{4}$/);
        assert.equal(firstInv.invoiceType, "subscription_renewal");
        assert.equal(firstInv.buyerSnapshot.name, "Bikas Gupta");

        // Free or pending/failed payment must NOT create an invoice
        assert.equal(await invoiceService.createInvoiceForCapturedPayment({ payment: null }), null);
        assert.equal(
            await invoiceService.createInvoiceForCapturedPayment({
                payment: { _id: oid(), userId: userA, status: "pending", amount: 49900 },
            }),
            null
        );
        assert.equal(
            await invoiceService.createInvoiceForCapturedPayment({
                payment: { _id: oid(), userId: userA, status: "captured", amount: 0 },
            }),
            null
        );
        assert.equal(db.invoices.length, 2);

        // Idempotent re-invocation for an already invoiced payment returns existing invoice
        const existingPayment = db.payments[0];
        const dupInv = await invoiceService.createInvoiceForCapturedPayment({
            payment: existingPayment,
        });
        assert.equal(dupInv.alreadyExisted, true);
        assert.equal(db.invoices.length, 2);

        // API endpoints enforce owner-only access and download PDF/HTML
        const rList = mockRes();
        await invoiceController.getUserInvoices({ user: { id: userA }, query: {} }, rList);
        assert.equal(rList.code, 200);
        assert.equal(rList.body.data.length, 2);

        const rOther = mockRes();
        await invoiceController.getInvoiceDetails(
            { user: { id: userB }, params: { invoiceId: String(firstInv._id) } },
            rOther
        );
        assert.equal(rOther.code, 404);

        const rByNum = mockRes();
        await invoiceController.getInvoiceDetails(
            { user: { id: userA }, params: { invoiceId: firstInv.invoiceNumber } },
            rByNum
        );
        assert.equal(rByNum.code, 200);
        assert.equal(rByNum.body.data.invoiceNumber, firstInv.invoiceNumber);

        const rPdf = mockRes();
        await invoiceController.downloadInvoice(
            { user: { id: userA }, params: { invoiceId: String(firstInv._id) }, query: { format: "pdf" } },
            rPdf
        );
        assert.equal(rPdf.code, 200);
        assert.equal(rPdf.headers["Content-Type"], "application/pdf");
        assert.match(rPdf.headers["Content-Disposition"], new RegExp(`${firstInv.invoiceNumber}\\.pdf`));
        assert.ok(Buffer.isBuffer(rPdf.body));
        assert.equal(rPdf.body.subarray(0, 5).toString("ascii"), "%PDF-");

        const rHtml = mockRes();
        await invoiceController.downloadInvoice(
            { user: { id: userA }, params: { invoiceId: String(firstInv._id) }, query: { format: "html" } },
            rHtml
        );
        assert.equal(rHtml.code, 200);
        assert.match(rHtml.headers["Content-Type"], /text\/html/);
        assert.ok(String(rHtml.body).includes(firstInv.invoiceNumber));
        assert.ok(String(rHtml.body).includes("Bikas Gupta"));
    });

    await test("editable billing profile validates GSTIN, populates future invoices, and keeps past snapshots unchanged", async () => {
        const priorInvoice = db.invoices[0];
        const priorBuyerName = priorInvoice.buyerSnapshot.name;
        const priorBuyerGstin = priorInvoice.buyerSnapshot.gstin;

        // Invalid GSTIN must be rejected
        const rBad = mockRes();
        await billingController.updateBillingProfile(
            {
                user: { id: userA },
                body: {
                    legalName: "Bikas Retail Pvt Ltd",
                    gstin: "BADGSTIN123",
                },
            },
            rBad
        );
        assert.equal(rBad.code, 400);

        // Valid GSTIN & billing address saves cleanly
        const rSave = mockRes();
        await billingController.updateBillingProfile(
            {
                user: { id: userA },
                body: {
                    legalName: "Bikas Retail Pvt Ltd",
                    gstin: "29abcde1234f1z5",
                    billingAddress: {
                        addressLine1: "42 MG Road",
                        addressLine2: "Suite 300",
                        city: "Bengaluru",
                        state: "Karnataka",
                        postalCode: "560001",
                        country: "India",
                    },
                },
            },
            rSave
        );
        assert.equal(rSave.code, 200);
        assert.equal(rSave.body.data.billingDetails.gstin, "29ABCDE1234F1Z5");
        assert.equal(rSave.body.data.billingDetails.legalName, "Bikas Retail Pvt Ltd");

        const rGet = mockRes();
        await billingController.getBillingProfile({ user: { id: userA } }, rGet);
        assert.equal(rGet.code, 200);
        assert.equal(rGet.body.data.email, "bikas.inv@example.com");
        assert.equal(rGet.body.data.billingDetails.billingAddress.city, "Bengaluru");

        // Create a second store and capture a payment so we can verify future snapshots AND store filters
        const storeOther = await StoreConfig.create({ userId: userA, storeName: "Beta Store", plan: "business_growth" });
        const subOther = await subscriptionService.activateStoreSubscription({
            userId: userA,
            storeId: storeOther._id,
            planId: "business_growth",
            billingCycle: "yearly",
        });

        const futurePay = await Payment.create({
            userId: userA,
            orderId: "order_profile_snapshot_1",
            gatewayPaymentId: "pay_profile_snapshot_1",
            amount: 999000,
            planAmount: 999000,
            currency: "INR",
            status: "captured",
            purpose: "subscription",
            verifiedAt: new Date(),
            metadata: {
                type: "subscription_renewal",
                subscriptionId: String(subOther._id),
                storeId: String(storeOther._id),
                plan: "business_growth",
                billingCycle: "yearly",
            },
        });

        const newInvRes = await invoiceService.createInvoiceForCapturedPayment({
            payment: futurePay,
            subscription: subOther,
            store: storeOther,
        });
        assert.equal(newInvRes.alreadyExisted, false);
        assert.equal(newInvRes.invoice.buyerSnapshot.name, "Bikas Retail Pvt Ltd");
        assert.equal(newInvRes.invoice.buyerSnapshot.gstin, "29ABCDE1234F1Z5");
        assert.match(newInvRes.invoice.buyerSnapshot.billingAddress, /Bengaluru/);

        // Historical invoice snapshot must remain unchanged
        assert.equal(priorInvoice.buyerSnapshot.name, priorBuyerName);
        assert.equal(priorInvoice.buyerSnapshot.gstin, priorBuyerGstin);

        // Store filter works for both invoices and payments
        const rInvFiltered = mockRes();
        await invoiceController.getUserInvoices(
            { user: { id: userA }, query: { storeId: String(storeOther._id) } },
            rInvFiltered
        );
        assert.equal(rInvFiltered.code, 200);
        assert.equal(rInvFiltered.body.data.length, 1);
        assert.equal(rInvFiltered.body.data[0].invoiceNumber, newInvRes.invoice.invoiceNumber);

        const rPayFiltered = mockRes();
        await paymentController.getUserPayments(
            { user: { id: userA }, query: { storeId: String(storeOther._id) } },
            rPayFiltered
        );
        assert.equal(rPayFiltered.code, 200);
        assert.equal(rPayFiltered.body.data.length, 1);
        assert.equal(rPayFiltered.body.data[0].orderId, "order_profile_snapshot_1");
        assert.equal(rPayFiltered.body.data[0].invoice.invoiceNumber, newInvRes.invoice.invoiceNumber);
    });

    console.log(results.join("\n"));
    console.log(`\n${passed}/${results.length} Phase 3 checks passed`);
})();
