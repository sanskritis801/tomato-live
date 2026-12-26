const router = require("express").Router();
const { authenticate, allowRoles } = require("../middleware/auth");
const { postOrder, postStatus, getOrder } = require("../controllers/orderController");

router.post("/", authenticate, allowRoles("customer"), postOrder);
router.post("/:id/status", authenticate, allowRoles("restaurant", "admin"), postStatus);
router.get("/:id", authenticate, getOrder);

module.exports = router;
