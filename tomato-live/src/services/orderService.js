const Order = require("../models/Order");
const { dispatchQueue } = require("../config/queue");

const transitions = {
  PLACED: ["ACCEPTED", "CANCELLED"],
  ACCEPTED: ["READY", "CANCELLED"],
  READY: ["CANCELLED"],
  PICKED_UP: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
  PAYMENT_PENDING: ["PLACED", "CANCELLED"]
};

async function createOrder({ customerId, restaurantId, items, deliveryLocation, idempotencyKey }) {
  const existing = await Order.findOne({ customerId, idempotencyKey });
  if (existing) return existing;

  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  try {
    return await Order.create({
      customerId, restaurantId, items, total, deliveryLocation,
      idempotencyKey, status: "PAYMENT_PENDING"
    });
  } catch (err) {
    if (err.code === 11000) return Order.findOne({ customerId, idempotencyKey });
    throw err;
  }
}

async function changeStatus(order, nextStatus) {
  if (!(transitions[order.status] || []).includes(nextStatus)) {
    const err = new Error(`Illegal transition: ${order.status} -> ${nextStatus}`);
    err.status = 409;
    err.code = "ILLEGAL_ORDER_TRANSITION";
    throw err;
  }
  order.status = nextStatus;
  await order.save();
  if (nextStatus === "READY") {
    await dispatchQueue.add("dispatch-order", { orderId: String(order._id) }, {
      jobId: `dispatch-${order._id}`,
      attempts: 5,
      backoff: { type: "exponential", delay: 1000 },
      removeOnComplete: true
    });
  }
  return order;
}

module.exports = { createOrder, changeStatus };
