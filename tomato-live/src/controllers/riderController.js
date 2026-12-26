const Offer = require("../models/Offer");
const Rider = require("../models/Rider");
const { updateLocation } = require("../services/locationService");

async function postLocation(req, res, next) {
  try {
    const { lat, lng } = req.body;
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Valid lat and lng are required" } });
    }
    await updateLocation(req.user.id, lat, lng);
    res.json({ success: true });
  } catch (e) { next(e); }
}

async function getOffers(req, res, next) {
  try {
    const offers = await Offer.find({ riderId: req.params.id, status: "PENDING", expiresAt: { $gt: new Date() } });
    res.json({ offers: offers.map(o => ({ offer_id: String(o._id), order_id: String(o.orderId) })) });
  } catch (e) { next(e); }
}

async function acceptOffer(req, res, next) {
  try {
    const offer = await Offer.findOneAndUpdate(
      { _id: req.params.offerId, riderId: req.user.id, status: "PENDING", expiresAt: { $gt: new Date() } },
      { $set: { status: "ACCEPTED" } }, { new: true }
    );
    if (!offer) return res.status(409).json({ error: { code: "OFFER_EXPIRED_OR_UNAVAILABLE", message: "Offer is expired or unavailable" } });

    const rider = await Rider.findOneAndUpdate(
      { userId: req.user.id, isAvailable: true, $expr: { $lt: ["$activeOrders", "$capacity"] } },
      { $inc: { activeOrders: 1 } }, { new: true }
    );
    if (!rider) {
      await Offer.updateOne({ _id: offer._id, status: "ACCEPTED" }, { $set: { status: "PENDING" } });
      return res.status(409).json({ error: { code: "RIDER_AT_CAPACITY", message: "Rider has no available capacity" } });
    }
    const Order = require("../models/Order");
    const order = await Order.findOneAndUpdate(
      { _id: offer.orderId, status: "READY", riderId: null },
      { $set: { riderId: req.user.id, status: "ACCEPTED" } }, { new: true }
    );
    if (!order) {
      await Rider.updateOne({ userId: req.user.id }, { $inc: { activeOrders: -1 } });
      await Offer.updateOne({ _id: offer._id }, { $set: { status: "EXPIRED" } });
      return res.status(409).json({ error: { code: "ORDER_ALREADY_ASSIGNED", message: "Order is no longer available" } });
    }
    res.json({ success: true, order_id: String(order._id) });
  } catch (e) { next(e); }
}
module.exports = { postLocation, getOffers, acceptOffer };
