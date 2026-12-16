import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { AuthProvider } from "./context/AuthContext.jsx";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./components/toaster/Toaster";
// @ts-ignore CSS is loaded by the bundler; TypeScript may not have a CSS module declaration.
import "./index.css";

import App from "./App.jsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <HelmetProvider>
          <ThemeProvider>
            <AuthProvider>
              <App />
              <ToastProvider />
            </AuthProvider>
          </ThemeProvider>
      </HelmetProvider>
    </BrowserRouter>
  </StrictMode>,
);
