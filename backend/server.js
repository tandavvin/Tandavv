// server.js 

const http = require("http");
const dotenv = require("dotenv");
const dns = require("dns");

// Load environment variables first (other modules read process.env)
dotenv.config({ quiet: true });

const connectDB = require("./config/db");
const { initSocketServer } = require("./config/socket");
const StoreConfig = require("./models/StoreConfig");
const {
  processExpiredSubscriptions,
} = require("./services/subscriptionService");
const { seedDefaultTemplates } = require("./utils/seedTemplates");
const { loadPlanOverrides } = require("./config/plans");

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  console.error("JWT_SECRET is missing or too short. Set a long random value in backend/.env");
  process.exit(1);
}
if (!process.env.MONGO_URI) {
  console.error("MONGO_URI is missing. Set it in backend/.env");
  process.exit(1);
}

// Force Node.js to use reliable public DNS servers (helps with MongoDB Atlas SRV lookups)
dns.setServers(["8.8.8.8", "8.8.4.4", "1.1.1.1"]);

const app = require("./app");
const PORT = process.env.PORT || 5000;

const startSubscriptionExpiryScheduler = () => {
  const DEFAULT_INTERVAL_MS = 60 * 60 * 1000; // 1 hour
  const MIN_INTERVAL_MS = 60 * 1000; // 1 minute

  const configuredInterval = Number.parseInt(
    process.env.SUBSCRIPTION_EXPIRY_SWEEP_INTERVAL_MS || "",
    10
  );

  const intervalMs =
    Number.isFinite(configuredInterval) &&
    configuredInterval >= MIN_INTERVAL_MS
      ? configuredInterval
      : DEFAULT_INTERVAL_MS;

  let isRunning = false;

  const runExpirySweep = async () => {
    if (isRunning) {
      console.log(
        "[Subscription Scheduler] Previous expiry sweep is still running. Skipping this cycle."
      );
      return;
    }

    isRunning = true;

    try {
      const result = await processExpiredSubscriptions();

      console.log(
        "[Subscription Scheduler] Expiry sweep completed:",
        result
      );
    } catch (error) {
      console.error(
        "[Subscription Scheduler] Expiry sweep failed:",
        error
      );
    } finally {
      isRunning = false;
    }
  };

  // Run once immediately after the database connection is established.
  void runExpirySweep();

  // Continue running at the configured interval.
  const scheduler = setInterval(() => {
    void runExpirySweep();
  }, intervalMs);

  // Do not keep the Node.js process alive solely because of this timer.
  scheduler.unref?.();

  console.log(
    `[Subscription Scheduler] Started. Interval: ${intervalMs / 60000} minutes`
  );
};

connectDB()
  .then(async () => {
    try {
      const storeIndexes = await StoreConfig.collection.indexes();
      const legacyUniqueUserIdx = storeIndexes.find(
        (idx) => idx.name === "userId_1" && idx.unique
      );
      if (legacyUniqueUserIdx) {
        await StoreConfig.collection.dropIndex("userId_1");
        await StoreConfig.createIndexes();
        console.log("[Schema Migration] Replaced legacy unique StoreConfig.userId_1 index with non-unique index.");
      }
    } catch (error) {
      console.error("[Schema Migration] StoreConfig index check failed:", error);
    }

    try {
      await loadPlanOverrides();
      console.log("[Plan Config] Loaded subscription plan settings.");
    } catch (error) {
      console.error("[Plan Config] Startup load failed:", error);
    }

    try {
      const seeded = await seedDefaultTemplates({ force: false });
      console.log(`[Template Seeder] Verified ${seeded.length} default marketplace templates.`);
    } catch (error) {
      console.error("[Template Seeder] Startup seed failed:", error);
    }

    startSubscriptionExpiryScheduler();

    const server = http.createServer(app);
    initSocketServer(server, { corsOrigin: app.corsOriginValidator });

    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT} (with Socket.IO)`);
    });
  })
  .catch((error) => {
    console.error("Server startup failed:", error);
    process.exit(1);
  });
