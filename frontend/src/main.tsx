import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { I18nextProvider } from "react-i18next";
import { AuthProvider } from "./context/AuthContext.jsx";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./components/toaster/Toaster";
import i18n from "./i18n";
// @ts-ignore CSS is loaded by the bundler; TypeScript may not have a CSS module declaration.
import "./index.css";

import App from "./App.jsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <HelmetProvider>
        <I18nextProvider i18n={i18n}>
          <ThemeProvider>
            <AuthProvider>
              <App />
              <ToastProvider />
            </AuthProvider>
          </ThemeProvider>
        </I18nextProvider>
      </HelmetProvider>
    </BrowserRouter>
  </StrictMode>,
);
