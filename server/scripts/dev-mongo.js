/**
 * Starts a real local MongoDB instance (via mongodb-memory-server, which
 * downloads and runs an actual mongod binary) on a fixed port, for local
 * development/testing without installing MongoDB system-wide. Data is
 * ephemeral — this is a dev convenience, not for production use.
 *
 * Run: node scripts/dev-mongo.js
 */
import { MongoMemoryServer } from "mongodb-memory-server";

const PORT = 27117;
const DB_NAME = "ops_analytics";

const mongod = await MongoMemoryServer.create({
  instance: { port: PORT, dbName: DB_NAME },
});

const uri = mongod.getUri(DB_NAME);
console.log(`Local MongoDB running at ${uri}`);
console.log("Press Ctrl+C to stop.");

process.on("SIGINT", async () => {
  await mongod.stop();
  process.exit(0);
});
