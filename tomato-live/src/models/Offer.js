const mongoose = require("mongoose");

const offerSchema = new mongoose.Schema({
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true },
  riderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  status: { type: String, enum: ["PENDING", "ACCEPTED", "EXPIRED", "REJECTED"], default: "PENDING" },
  expiresAt: { type: Date, required: true }
}, { timestamps: true });

offerSchema.index({ orderId: 1, riderId: 1 }, { unique: true });
module.exports = mongoose.model("Offer", offerSchema);
