const router = require("express").Router();
const { authenticate, allowRoles } = require("../middleware/auth");
const { postLocation, getOffers, acceptOffer } = require("../controllers/riderController");

router.post("/:id/location", authenticate, allowRoles("rider"), (req, res, next) => {
  if (req.params.id !== req.user.id) return res.status(403).json({ error: { code: "FORBIDDEN", message: "Cannot update another rider" } });
  next();
}, postLocation);
router.get("/:id/offers", authenticate, allowRoles("rider", "admin"), getOffers);
router.post("/:id/offers/:offerId/accept", authenticate, allowRoles("rider"), (req, res, next) => {
  if (req.params.id !== req.user.id) return res.status(403).json({ error: { code: "FORBIDDEN", message: "Cannot accept for another rider" } });
  next();
}, acceptOffer);

module.exports = router;
