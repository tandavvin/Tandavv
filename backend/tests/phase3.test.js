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

const { setRazorpayClient } = require("../config/paymentGateway");
const Subscription = require("../models/Subscription");
const StoreConfig = require("../models/StoreConfig");
const Payment = require("../models/Payment");
const subscriptionService = require("../services/subscriptionService");
const subscriptionController = require("../controllers/subscriptionController");
const app = require("../app");

const oid = () => new mongoose.Types.ObjectId();

const mockRes = () => {
    const r = { code: 200, body: null };
    r.status = (c) => {
        r.code = c;
        return r;
    };
    r.json = (b) => {
        r.body = b;
        return r;
    };
    return r;
};

function installSubscriptionFakeDb() {
    const stores = [];
    const subscriptions = [];
    const payments = [];

    const clone = (doc) => JSON.parse(JSON.stringify(doc));

    const matches = (doc, filter = {}) => {
        for (const [k, v] of Object.entries(filter)) {
            if (v && typeof v === "object" && !mongoose.isValidObjectId(v) && !(v instanceof Date)) {
                if ("$in" in v && !v.$in.map(String).includes(String(doc[k]))) return false;
                if ("$ne" in v) {
                    if (Array.isArray(doc[k])) {
                        if (doc[k].map(String).includes(String(v.$ne))) return false;
                    } else if (String(doc[k]) === String(v.$ne)) {
                        return false;
                    }
                }
            } else if (String(doc[k]) !== String(v)) {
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
        async save() {
            this.updatedAt = new Date();
            return this;
        },
    });

    const makeQuery = (rows, single = false) => {
        let sortDir = -1;
        const populates = [];
        const q = {
            select() {
                return q;
            },
            sort(spec) {
                if (spec?.createdAt) sortDir = spec.createdAt;
                return q;
            },
            populate(field) {
                populates.push(field);
                return q;
            },
            lean() {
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
                let out = clone(rows);
                for (const p of populates) {
                    if (p === "storeId" && out.storeId) {
                        const s = stores.find((x) => String(x._id) === String(out.storeId));
                        if (s) out.storeId = clone(s);
                    }
                }
                return out;
            }
            const sorted = [...rows].sort((a, b) => {
                const ta = new Date(a.createdAt || 0).getTime();
                const tb = new Date(b.createdAt || 0).getTime();
                return sortDir === -1 ? tb - ta : ta - tb;
            });
            return sorted.map((r) => {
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
    Payment.findOne = (f = {}) => makeQuery(payments.find((d) => matches(d, f)) || null, true);
    Payment.findById = (id) => makeQuery(payments.find((d) => String(d._id) === String(id)) || null, true);
    Payment.findOneAndUpdate = async (f, upd) => {
        const d = payments.find((x) => matches(x, f));
        return d ? applyUpdate(d, upd) : null;
    };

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

    return { stores, subscriptions, payments };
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

    await test("evaluateSubscriptionLifecycle detects expiry, grace period, and end-of-period cancellation", () => {
        const now = new Date("2026-06-15T00:00:00.000Z");

        const pastExpired = subscriptionService.evaluateSubscriptionLifecycle(
            {
                plan: "pro",
                status: "active",
                expiryDate: new Date("2026-06-10T00:00:00.000Z"),
                cancelAtPeriodEnd: false,
            },
            now
        );
        assert.equal(pastExpired.effectiveStatus, "expired");
        assert.equal(pastExpired.needsSync, true);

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

    console.log(results.join("\n"));
    console.log(`\n${passed}/${results.length} Phase 3 checks passed`);
})();
