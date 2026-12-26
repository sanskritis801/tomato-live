const crypto = require("crypto");
const Payment = require("../models/Payment");
const Order = require("../models/Order");

function safeEqualHex(a, b) {
  const aa = Buffer.from(a, "hex");
  const bb = Buffer.from(b, "hex");
  return aa.length === bb.length && crypto.timingSafeEqual(aa, bb);
}

async function webhook(req, res, next) {
  try {
    const header = req.get("X-Signature") || "";
    const match = /^t=(\d+),v1=([a-f0-9]+)$/i.exec(header);
    if (!match) return res.status(401).json({ error: { code: "INVALID_SIGNATURE", message: "Invalid signature header" } });
    const [, timestamp, signature] = match;
    if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) {
      return res.status(401).json({ error: { code: "STALE_SIGNATURE", message: "Webhook timestamp outside tolerance" } });
    }
    const expected = crypto.createHmac("sha256", process.env.WEBHOOK_SECRET)
      .update(`${timestamp}.${req.rawBody.toString("utf8")}`).digest("hex");
    if (!safeEqualHex(signature, expected)) {
      return res.status(401).json({ error: { code: "INVALID_SIGNATURE", message: "Signature verification failed" } });
    }

    const event = req.body;
    if (event.type !== "payment.succeeded" || !event.data?.order_id || !Number.isFinite(event.data.amount)) {
      return res.status(400).json({ error: { code: "INVALID_EVENT", message: "Unsupported or invalid payment event" } });
    }
    const order = await Order.findById(event.data.order_id);
    if (!order) return res.status(404).json({ error: { code: "ORDER_NOT_FOUND", message: "Order not found" } });
    if (Number(order.total) !== Number(event.data.amount)) {
      return res.status(400).json({ error: { code: "AMOUNT_MISMATCH", message: "Payment amount does not match order total" } });
    }
    try {
      await Payment.create({ eventId: event.id, orderId: order._id, amount: event.data.amount });
    } catch (e) {
      if (e.code === 11000) return res.json({ received: true, duplicate: true });
      throw e;
    }
    if (order.status === "PAYMENT_PENDING") {
      order.status = "PLACED";
      await order.save();
    }
    res.json({ received: true });
  } catch (e) { next(e); }
}
module.exports = { webhook };
