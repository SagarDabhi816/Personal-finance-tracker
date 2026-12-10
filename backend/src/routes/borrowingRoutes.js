const express = require("express");
const protect = require("../middleware/auth.js");
const controller = require("../controllers/borrowingController.js");

const router = express.Router();

router.use(protect);
router.get("/summary", controller.liabilitySummary);
router.post("/", controller.createBorrowing);
router.get("/", controller.listBorrowings);
router.get("/:id", controller.getBorrowing);
router.put("/:id", controller.updateBorrowing);
router.delete("/:id", controller.deleteBorrowing);

module.exports = router;
