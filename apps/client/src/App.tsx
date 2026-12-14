import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import AuthPage from "./pages/auth/Index";
import NotFound from "./pages/not-found/Index";
import AdminPage from "./pages/admin/Index";
import { RequireVerifiedEmail } from "./components/auth/route-guards";
import { CurrencyProvider } from "./components/store/CurrencyProvider";
import { AnalyticsProvider } from "./components/store/AnalyticsProvider";
import { CartDrawerProvider } from "./components/store/CartDrawerProvider";
import { SiteShell } from "./components/store/SiteShell";
import {
  AboutPage,
  BestSellersPage,
  CareGuidePage,
  CategoryPage,
  ContactPage,
  CraftsmanshipPage,
  FaqPage,
  GiftsPage,
  HomePage,
  PolicyPage,
  ProductPage,
  ShopPage
} from "./pages/store/PublicPages";
import { AccountPage, CartPage } from "./pages/store/CommercePages";

const queryClient = new QueryClient();

function StoreRoute({ children }: { children: React.ReactNode }) {
  return <SiteShell>{children}</SiteShell>;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Sonner />
      <BrowserRouter>
        <CurrencyProvider>
          <AnalyticsProvider>
            <CartDrawerProvider>
              <Routes>
                <Route path="/" element={<StoreRoute><HomePage /></StoreRoute>} />
                <Route path="/shop" element={<StoreRoute><ShopPage /></StoreRoute>} />
                <Route path="/best-sellers" element={<StoreRoute><BestSellersPage /></StoreRoute>} />
                <Route path="/gifts" element={<StoreRoute><GiftsPage /></StoreRoute>} />
                <Route path="/category/:slug" element={<StoreRoute><CategoryPage /></StoreRoute>} />
                <Route path="/collections/:slug" element={<StoreRoute><CategoryPage /></StoreRoute>} />
                <Route path="/product/:slug" element={<StoreRoute><ProductPage /></StoreRoute>} />
                <Route path="/about" element={<StoreRoute><AboutPage /></StoreRoute>} />
                <Route path="/craftsmanship" element={<StoreRoute><CraftsmanshipPage /></StoreRoute>} />
                <Route path="/contact" element={<StoreRoute><ContactPage /></StoreRoute>} />
                <Route path="/faq" element={<StoreRoute><FaqPage /></StoreRoute>} />
                <Route path="/care-guide" element={<StoreRoute><CareGuidePage /></StoreRoute>} />
                <Route path="/shipping-returns" element={<StoreRoute><PolicyPage kind="shipping" /></StoreRoute>} />
                <Route path="/terms" element={<StoreRoute><PolicyPage kind="terms" /></StoreRoute>} />
                <Route path="/privacy" element={<StoreRoute><PolicyPage kind="privacy" /></StoreRoute>} />
                <Route path="/cart" element={<RequireVerifiedEmail><StoreRoute><CartPage /></StoreRoute></RequireVerifiedEmail>} />
                <Route path="/account" element={<RequireVerifiedEmail><StoreRoute><AccountPage /></StoreRoute></RequireVerifiedEmail>} />
                <Route path="/admin" element={<RequireVerifiedEmail><AdminPage /></RequireVerifiedEmail>} />
                <Route path="/auth" element={<AuthPage />} />
                <Route path="*" element={<StoreRoute><NotFound /></StoreRoute>} />
              </Routes>
            </CartDrawerProvider>
          </AnalyticsProvider>
        </CurrencyProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
