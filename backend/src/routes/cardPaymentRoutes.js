const express = require("express");
const protect = require("../middleware/auth.js");
const controller = require("../controllers/cardPaymentController.js");

const router = express.Router();

router.use(protect);
router.post("/", controller.createCardPayment);
router.get("/", controller.listCardPayments);
router.get("/:id", controller.getCardPayment);
router.put("/:id", controller.updateCardPayment);
router.delete("/:id", controller.deleteCardPayment);

module.exports = router;
