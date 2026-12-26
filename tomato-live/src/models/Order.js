const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  items: [{ name: String, quantity: { type: Number, min: 1 }, price: { type: Number, min: 0 } }],
  total: { type: Number, required: true, min: 0 },
  status: {
    type: String,
    enum: ["PAYMENT_PENDING", "PLACED", "ACCEPTED", "READY", "PICKED_UP", "DELIVERED", "CANCELLED"],
    default: "PAYMENT_PENDING"
  },
  riderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  idempotencyKey: { type: String, required: true },
  deliveryLocation: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true }
  }
}, { timestamps: true });

orderSchema.index({ customerId: 1, idempotencyKey: 1 }, { unique: true });
module.exports = mongoose.model("Order", orderSchema);
