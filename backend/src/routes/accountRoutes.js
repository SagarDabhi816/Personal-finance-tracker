const express = require("express");
const protect = require("../middleware/auth.js");
const accountController = require("../controllers/accountController.js");

const router = express.Router();

router.use(protect);
router.post("/", accountController.createAccount);
router.get("/", accountController.listAccounts);
router.get("/:id", accountController.getAccount);
router.put("/:id", accountController.updateAccount);
router.post("/:id/deactivate", accountController.deactivateAccount);
router.post("/:id/reactivate", accountController.reactivateAccount);

module.exports = router;
