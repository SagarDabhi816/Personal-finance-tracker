const express = require("express");
const protect = require("../middleware/auth.js");
const paymentMethodController = require("../controllers/paymentMethodController.js");

const router = express.Router();

router.use(protect);
router.post("/", paymentMethodController.createPaymentMethod);
router.get("/", paymentMethodController.listPaymentMethods);
router.get("/:id", paymentMethodController.getPaymentMethod);
router.put("/:id", paymentMethodController.updatePaymentMethod);
router.post("/:id/deactivate", paymentMethodController.deactivatePaymentMethod);
router.post("/:id/reactivate", paymentMethodController.reactivatePaymentMethod);

module.exports = router;
