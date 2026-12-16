import { Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Dashboard from "./pages/app/Dashboard";
import Accounts from "./pages/app/Accounts";
import Income from "./pages/app/Income";
import Expense from "./pages/app/Expense";
import Borrowings from "./pages/app/Borrowings";
import History from "./pages/app/History";
import CardPayments from "./pages/app/CardPayments";
import Transfers from "./pages/app/Transfers";
import Deposits from "./pages/app/Deposits";
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './layout/AppLayout';
import { Navigate } from "react-router-dom";
import TransactionPage from "./pages/app/TransactionPage";


function App() {
  return (
    <>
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
    </>
  );
}

export default App;
