const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Rider = require("../models/Rider");

router.post("/actors", async (req, res, next) => {
  try {
    if (process.env.ENABLE_EVAL_HOOKS !== "true") {
      return res.status(404).json({ error: { code: "NOT_FOUND", message: "Not found" } });
    }
    const { riders = 0, restaurants = 0, customers = 0, near = { lat: 28.6139, lng: 77.2090 }, rider_capacity = 2 } = req.body;
    for (const n of [riders, restaurants, customers]) {
      if (!Number.isInteger(n) || n < 0 || n > 500) return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Actor counts must be integers from 0 to 500" } });
    }
    if (!Number.isFinite(near.lat) || !Number.isFinite(near.lng)) return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "near.lat and near.lng required" } });

    async function createActor(role, index) {
      const email = `eval-${role}-${Date.now()}-${index}-${Math.random().toString(16).slice(2)}@tomato.test`;
      const passwordHash = await bcrypt.hash("eval-password", 8);
      const user = await User.create({ name: `Eval ${role} ${index}`, email, passwordHash, role });
      const token = jwt.sign({ id: String(user._id), role }, process.env.JWT_SECRET, { expiresIn: "12h" });
      return { user, token };
    }

    const output = { riders: [], restaurants: [], customers: [] };
    for (let i = 0; i < riders; i++) {
      const actor = await createActor("rider", i);
      await Rider.create({ userId: actor.user._id, capacity: rider_capacity, activeOrders: 0, isAvailable: true });
      const redis = require("../config/redis");
      await redis.geoadd("riders:geo", near.lng + (i * 0.0001), near.lat, String(actor.user._id));
      output.riders.push({ id: String(actor.user._id), token: actor.token, capacity: rider_capacity });
    }
    for (let i = 0; i < restaurants; i++) {
      const actor = await createActor("restaurant", i);
      output.restaurants.push({ id: String(actor.user._id), token: actor.token });
    }
    for (let i = 0; i < customers; i++) {
      const actor = await createActor("customer", i);
      output.customers.push({ id: String(actor.user._id), token: actor.token });
    }
    res.status(201).json(output);
  } catch (e) { next(e); }
});
module.exports = router;
