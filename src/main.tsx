import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

const QUOTA_TOKENS = [
  "OverQuotaMapError",
  "OVER_QUERY_LIMIT",
  "RESOURCE_EXHAUSTED",
];

function maybeNotifyQuota(detail: unknown) {
  const text = detail instanceof Error ? detail.message : String(detail ?? "");
  if (QUOTA_TOKENS.some((token) => text.includes(token))) {
    window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
  }
}

window.addEventListener("error", (event) => {
  maybeNotifyQuota(event.error ?? event.message);
});

window.addEventListener("unhandledrejection", (event) => {
  maybeNotifyQuota(event.reason);
});

createRoot(document.getElementById("root")!).render(<App />);
