import { createRoot, hydrateRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { syncAuthTokenFromUrl } from "@/lib/api";

// Prerender (scripts/prerender.mjs) bakes the home page into #root at build time
// so crawlers see real content. When that markup is present we hydrate it back
// into the normal CSR app; otherwise we do a clean client render.
const rootEl = document.getElementById("root")!;

async function bootstrap() {
  await syncAuthTokenFromUrl();
  if (rootEl.hasChildNodes() && window.location.pathname === "/") {
    hydrateRoot(rootEl, <App />);
  } else {
    rootEl.replaceChildren();
    createRoot(rootEl).render(<App />);
  }
}

void bootstrap();
