const Order = require("../models/Order");
const { createOrder, changeStatus } = require("../services/orderService");

async function postOrder(req, res, next) {
  try {
    const key = req.get("Idempotency-Key");
    if (!key) return res.status(400).json({ error: { code: "MISSING_IDEMPOTENCY_KEY", message: "Idempotency-Key header required" } });
    const { restaurantId, items, deliveryLocation } = req.body;
    if (!restaurantId || !Array.isArray(items) || !items.length || !deliveryLocation ||
        !Number.isFinite(deliveryLocation.lat) || !Number.isFinite(deliveryLocation.lng) ||
        items.some(i => !i.name || !Number.isInteger(i.quantity) || i.quantity < 1 || !Number.isFinite(i.price) || i.price < 0)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid order payload" } });
    }
    const order = await createOrder({
      customerId: req.user.id, restaurantId, items, deliveryLocation, idempotencyKey: key
    });
    res.status(201).json({ id: order.id, status: order.status, total: order.total });
  } catch (e) { next(e); }
}

async function postStatus(req, res, next) {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: { code: "ORDER_NOT_FOUND", message: "Order not found" } });
    const updated = await changeStatus(order, req.body.status);
    res.json({ id: updated.id, status: updated.status, total: updated.total });
  } catch (e) { next(e); }
}

async function getOrder(req, res, next) {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: { code: "ORDER_NOT_FOUND", message: "Order not found" } });
    res.json({ id: order.id, status: order.status, total: order.total, riderId: order.riderId });
  } catch (e) { next(e); }
}
module.exports = { postOrder, postStatus, getOrder };
