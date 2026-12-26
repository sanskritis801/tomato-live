const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema({
  eventId: { type: String, required: true, unique: true },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true },
  amount: { type: Number, required: true },
  status: { type: String, enum: ["SUCCEEDED"], default: "SUCCEEDED" }
}, { timestamps: true });

module.exports = mongoose.model("Payment", paymentSchema);
