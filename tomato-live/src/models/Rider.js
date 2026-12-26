const mongoose = require("mongoose");

const riderSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", unique: true, required: true },
  capacity: { type: Number, default: 2, min: 1 },
  activeOrders: { type: Number, default: 0, min: 0 },
  isAvailable: { type: Boolean, default: true },
  lastSeenAt: { type: Date, default: null }
}, { timestamps: true });

module.exports = mongoose.model("Rider", riderSchema);
