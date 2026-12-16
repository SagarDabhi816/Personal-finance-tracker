import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import { Navigate } from "react-router-dom";

const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));

const Dashboard = lazy(() => import("./pages/app/Dashboard"));
const Accounts = lazy(() => import("./pages/app/Accounts"));
const Income = lazy(() => import("./pages/app/Income"));
const Expense = lazy(() => import("./pages/app/Expense"));
const CardPayments = lazy(() => import("./pages/app/CardPayments"));
const Transfers = lazy(() => import("./pages/app/Transfers"));
const Borrowings = lazy(() => import("./pages/app/Borrowings"));
const Deposits = lazy(() => import("./pages/app/Deposits"));
const History = lazy(() => import("./pages/app/History"));
const TransactionPage = lazy(() => import("./pages/app/TransactionPage"));

import ProtectedRoute from "./components/ProtectedRoute";
import AppLayout from "./layout/AppLayout";

function PageChunkFallback() {
  return (
    <div
      className="flex min-h-screen items-center justify-center dark:bg-[#0b0614] dark:text-white "
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      Loading page...
    </div>
  );
}

function App() {
  return (
    <Suspense fallback={<PageChunkFallback />}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
        <Route
          path="/app"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="accounts" element={<Accounts />} />
          <Route path="income" element={<Income />} />
          <Route path="expenses" element={<Expense />} />
          <Route path="card-payments" element={<CardPayments />} />
          <Route path="transfers" element={<Transfers />} />
          <Route path="borrowings" element={<Borrowings />} />
          <Route path="deposits" element={<Deposits />} />
          <Route path="history" element={<History />} />
          <Route path="trans" element={<TransactionPage />} />
          <Route path="trans" element={<TransactionPage />} />

          {/* <Route path="transactions" element={<Transactions />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="settings" element={<Settings />} />
        <Route path="reports" element={<Reports />} /> */}
        </Route>
        <Route path="/" element={<Navigate to="/app" replace />} />
        <Route path="*" element={<Navigate to="/app" replace />} />
      </Routes>
    </Suspense>
  );
}

export default App;
