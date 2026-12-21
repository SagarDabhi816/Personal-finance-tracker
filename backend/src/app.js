const cors = require("cors");
const express = require("express");
const app = express();
const authRoutes = require("./routes/authRoutes.js");
const accountRoutes = require("./routes/accountRoutes.js");
const paymentMethodRoutes = require("./routes/paymentMethodRoutes.js");
const incomeRoutes = require("./routes/incomeRoutes.js");
const expenseRoutes = require("./routes/expenseRoutes.js");
const borrowingRoutes = require("./routes/borrowingRoutes.js");
const repaymentRoutes = require("./routes/repaymentRoutes.js");
const dashboardRoutes = require("./routes/dashboardRoutes.js");
const cardPaymentRoutes = require("./routes/cardPaymentRoutes.js");
const transferRoutes = require("./routes/transferRoutes.js");
const depositRoutes = require("./routes/depositRoutes.js");
const frontUrl = process.env.FRONT_URL;
const path = require("path");
app.use(express.json());
app.use(
  cors({
    origin: [frontUrl, "http://localhost:5173"].filter(Boolean),
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.get("/", (req, res) => {
  res.send("Backend is live");
});
app.use("/api/auth", authRoutes);
app.use("/api/accounts", accountRoutes);
app.use("/api/payment-methods", paymentMethodRoutes);
app.use("/api/income", incomeRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/borrowings", borrowingRoutes);
app.use("/api/repayments", repaymentRoutes);
app.use("/api/card-payments", cardPaymentRoutes);
app.use("/api/transfers", transferRoutes);
app.use("/api/deposits", depositRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/transactions", require("./routes/dashboardRoutes.js"));
app.use(express.static(path.join(__dirname, "../public")));

app.get(/^\/(?!api).*/, (req, res) => {
  res.sendFile(path.join(__dirname, "../public/index.html"));
});

module.exports = app;
