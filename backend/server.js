require("dotenv").config();
const connectDB = require("./src/db/db.js");
const app = require("./src/app.js");
const { reconcileAllPaymentMethods } = require("./src/services/paymentMethodService.js");
const PORT = process.env.PORT || 3000;

(async () => {
  await connectDB();
  await reconcileAllPaymentMethods();
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
})().catch((error) => {
  console.error("Server startup failed:", error.message);
  process.exit(1);
});
