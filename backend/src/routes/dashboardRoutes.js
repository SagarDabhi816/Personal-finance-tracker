const express = require("express");
const protect = require("../middleware/auth.js");
const controller = require("../controllers/dashboardController.js");

const router = express.Router();

router.use(protect);
router.get("/summary", controller.summary);
router.get("/", controller.history);
router.get("/:id", controller.detail);

module.exports = router;
