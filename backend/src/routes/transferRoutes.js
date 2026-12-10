const express = require("express");
const protect = require("../middleware/auth.js");
const controller = require("../controllers/accountMovementController.js").transfer;

const router = express.Router();

router.use(protect);
router.post("/", controller.create);
router.get("/", controller.list);
router.get("/:id", controller.get);
router.put("/:id", controller.update);
router.delete("/:id", controller.delete);

module.exports = router;
