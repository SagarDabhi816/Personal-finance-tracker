import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

import enCommon from "./locales/en/common.json";
import guCommon from "./locales/gu/common.json";
import enSideNav from "./locales/en/sidenav.json";
import guSideNav from "./locales/gu/sidenav.json";
import enDataTable from "./locales/en/datatable.json";
import guDataTable from "./locales/gu/datatable.json";

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: {
        common: enCommon,
        sidenav: enSideNav,
        datatable: enDataTable,
      },
      gu: {
        common: guCommon,
        sidenav: guSideNav,
        datatable: guDataTable,
      },
    },
    fallbackLng: "en",
    ns: ["common", "sidenav", "datatable"],
    defaultNS: "common",
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ["localStorage", "cookie", "navigator"],
      caches: ["localStorage"],
    },
    load: "languageOnly",
  });

export default i18n;
