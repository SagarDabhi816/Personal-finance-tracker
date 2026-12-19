import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { AuthProvider } from "./context/AuthContext.jsx";
import { ThemeProvider } from "./context/ThemeContext.js";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { ToastProvider } from "./components/toaster/Toaster.js";
// @ts-ignore CSS is loaded by the bundler; TypeScript may not have a CSS module declaration.
import "./index.css";

import App from "./App.jsx";
const GOOGLE_CLIENT_ID = (
  import.meta as ImportMeta & { env: { VITE_GOOGLE_CLIENT_ID: string } }
).env.VITE_GOOGLE_CLIENT_ID;

createRoot(document.getElementById("root")!).render(
  // <StrictMode>
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <BrowserRouter>
        <HelmetProvider>
          <ThemeProvider>
            <AuthProvider>
              <App />
              <ToastProvider  />
            </AuthProvider>
          </ThemeProvider>
        </HelmetProvider>
      </BrowserRouter>
    </GoogleOAuthProvider>
  // </StrictMode>,
);
