// Public browser configuration. Safe to expose; never put secrets in this file.
(function () {
  const PRODUCTION_API = "https://api.yourdomain.com/api"; // change before deployment
  const override = localStorage.getItem("noorlife_api_base");
  let apiBase = override;
  if (!apiBase) {
    if (location.hostname === "localhost" || location.hostname === "127.0.0.1") {
      apiBase = "http://127.0.0.1:8000/api";
    } else if (/^\d+-/.test(location.hostname) && location.hostname.endsWith(".e2b.app")) {
      apiBase = location.origin.replace(/^https:\/\/\d+-/, (m) => m.replace(/\d+/, "8000")) + "/api";
    } else {
      apiBase = PRODUCTION_API;
    }
  }
  window.NOOR_CONFIG = {
    API_BASE: apiBase,
    VAPID_PUBLIC_KEY: "BD7Uk9L0c6RqWPpIiQcsUKdaAvyfdmeY6ZPGw3H_zDxN105QZx2oElDRCf14dIAivqFg44plNuzK5hixjkqfa9E",
  };
})();
