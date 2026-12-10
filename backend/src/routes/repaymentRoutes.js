const express = require("express");
const protect = require("../middleware/auth.js");
const controller = require("../controllers/borrowingController.js");

const router = express.Router();

router.use(protect);
router.post("/", controller.createRepayment);
router.put("/:id", controller.updateRepayment);
router.delete("/:id", controller.deleteRepayment);

module.exports = router;
