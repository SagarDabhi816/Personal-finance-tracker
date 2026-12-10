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
app.use(express.json());
app.use(
  cors({
    origin: ["http://localhost:5173"],
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.get("/", (req, res) => {
  res.send("Backend is running");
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

module.exports = app;
