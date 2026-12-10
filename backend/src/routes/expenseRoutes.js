const express = require("express");
const protect = require("../middleware/auth.js");
const controller = require("../controllers/transactionController.js");

const router = express.Router();

router.use(protect);
router.post("/", controller.createExpense);
router.get("/", controller.listExpenses);
router.get("/:id", controller.getExpense);
router.put("/:id", controller.updateExpense);
router.delete("/:id", controller.deleteExpense);

module.exports = router;
