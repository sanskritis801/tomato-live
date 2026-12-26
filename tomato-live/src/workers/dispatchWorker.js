require("dotenv").config();
const { Worker } = require("bullmq");
const redis = require("../config/redis");
const Order = require("../models/Order");
const Rider = require("../models/Rider");
const Offer = require("../models/Offer");
const { nearbyRiders } = require("../services/locationService");
const connectDB = require("../config/db");

async function dispatch(orderId) {
  const order = await Order.findById(orderId);
  if (!order || order.status !== "READY" || order.riderId) return;

  const radius = Number(process.env.DISPATCH_RADIUS_METERS || 5000);
  const candidates = await nearbyRiders(order.deliveryLocation.lat, order.deliveryLocation.lng, radius);
  for (const riderId of candidates) {
    const rider = await Rider.findOne({
      userId: riderId, isAvailable: true,
      $expr: { $lt: ["$activeOrders", "$capacity"] }
    });
    if (!rider) continue;
    const existing = await Offer.findOne({ orderId, riderId, status: "PENDING", expiresAt: { $gt: new Date() } });
    if (existing) return;
    await Offer.create({
      orderId, riderId,
      expiresAt: new Date(Date.now() + Number(process.env.OFFER_TIMEOUT_SECONDS || 30) * 1000)
    });
    console.log(`Offer created for order ${orderId} and rider ${riderId}`);
    return;
  }
  console.log(`No available rider found for order ${orderId}; job may be retried`);
}

async function start() {
  await connectDB();
  const worker = new Worker("dispatch", async job => dispatch(job.data.orderId), {
    connection: redis,
    concurrency: 20
  });
  worker.on("failed", (job, err) => console.error("Dispatch job failed:", err.message));
  console.log("Dispatch worker started");
}
start().catch(err => { console.error(err); process.exit(1); });
