const express = require("express");
const protect = require("../middleware/auth.js");
const controller = require("../controllers/transactionController.js");

const router = express.Router();

router.use(protect);
router.post("/", controller.createIncome);
router.get("/", controller.listIncomes);
router.get("/:id", controller.getIncome);
router.put("/:id", controller.updateIncome);
router.delete("/:id", controller.deleteIncome);

module.exports = router;
