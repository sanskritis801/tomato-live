const redis = require("../config/redis");
const Rider = require("../models/Rider");

async function updateLocation(riderId, lat, lng) {
  await redis.geoadd("riders:geo", lng, lat, String(riderId));
  await redis.set(`rider:lastseen:${riderId}`, String(Date.now()), "EX", 120);
  await Rider.updateOne({ userId: riderId }, { $set: { lastSeenAt: new Date(), isAvailable: true } });
}

async function nearbyRiders(lat, lng, radiusMeters) {
  const ids = await redis.geosearch(
    "riders:geo", "FROMLONLAT", lng, lat,
    "BYRADIUS", radiusMeters, "m", "ASC"
  );
  return ids;
}

module.exports = { updateLocation, nearbyRiders };
