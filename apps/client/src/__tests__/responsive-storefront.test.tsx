import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CurrencyProvider } from "@/components/store/CurrencyProvider";
import { AnalyticsProvider } from "@/components/store/AnalyticsProvider";
import { CartDrawerProvider } from "@/components/store/CartDrawerProvider";
import { SiteShell } from "@/components/store/SiteShell";
import { LightHomeView } from "@/components/store/LightHomeSections";
import {
  LightCollectionView,
  LightProductDetailView
} from "@/components/store/LightCatalogAndProduct";
import {
  LightContactView,
  LightGiftsShopView
} from "@/components/store/LightEditorialPages";

vi.mock("@/lib/auth", () => ({
  authClient: {
    useSession: () => ({ data: null, isPending: false }),
    signOut: vi.fn()
  }
}));

afterEach(() => {
  cleanup();
});

function renderWithProviders(ui: React.ReactElement, initialEntry = "/") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  return render(
    <QueryClientProvider client={client}>
      <TooltipProvider>
        <MemoryRouter initialEntries={[initialEntry]}>
          <CurrencyProvider>
            <AnalyticsProvider>
              <CartDrawerProvider>
                <SiteShell>{ui}</SiteShell>
              </CartDrawerProvider>
            </AnalyticsProvider>
          </CurrencyProvider>
        </MemoryRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

describe("responsive Citrine Marbles storefront", () => {
  it("renders mobile compact header, opens slide-out navigation drawer with Shop All & Gifts accordions, and supports 44px touch targets", async () => {
    renderWithProviders(<LightHomeView backendProducts={[]} />);

    const openMenuBtn = screen.getByRole("button", { name: /open navigation menu/i });
    expect(openMenuBtn.className).toContain("h-11");
    expect(openMenuBtn.className).toContain("w-11");

    const searchBtn = screen.getByRole("button", { name: /search citrine marbles/i });
    expect(searchBtn.className).toContain("h-11");
    expect(searchBtn.className).toContain("w-11");

    const bagBtn = screen.getByRole("button", { name: /open shopping and inquiry bag/i });
    expect(bagBtn.className).toContain("h-11");
    expect(bagBtn.className).toContain("w-11");

    fireEvent.click(openMenuBtn);

    const mobileDrawer = await screen.findByRole("navigation", { name: /mobile navigation drawer/i });
    expect(mobileDrawer.className).toContain("h-[100dvh]");
    expect(mobileDrawer.className).toContain("max-w-[100vw]");

    const shopAllTrigger = screen.getAllByRole("button", { name: /shop all/i }).find((el) =>
      mobileDrawer.contains(el)
    );
    expect(shopAllTrigger).toBeDefined();
    if (shopAllTrigger) {
      fireEvent.click(shopAllTrigger);
      expect(within(mobileDrawer).getByRole("link", { name: "Marble Wash Basins" })).toBeTruthy();
    }
  });

  it("renders 2-column mobile product grids and 100vw responsive drawers/modals", async () => {
    const { container } = renderWithProviders(
      <Routes>
        <Route path="/" element={<LightHomeView backendProducts={[]} />} />
      </Routes>
    );

    const twoColGrid = container.querySelector(".grid.grid-cols-2");
    expect(twoColGrid).not.toBeNull();
    expect(twoColGrid?.className).toContain("gap-3");
    expect(twoColGrid?.className).toContain("lg:grid-cols-4");

    fireEvent.click(screen.getByRole("button", { name: /open shopping and inquiry bag/i }));
    const drawer = await screen.findByRole("complementary", { name: /shopping and inquiry bag/i });
    expect(drawer.className).toContain("max-w-[100vw]");
  });

  it("renders responsive Shop All filters, Gifts budget pills, Product Detail CTA buttons, and Contact view", () => {
    const shopView = renderWithProviders(
      <Routes>
        <Route path="/shop" element={<LightCollectionView backendProducts={[]} />} />
      </Routes>,
      "/shop"
    );
    expect(shopView.getByRole("button", { name: /show filters/i }).className).toContain("min-h-[44px]");
    shopView.unmount();

    const giftsView = renderWithProviders(
      <Routes>
        <Route path="/gifts" element={<LightGiftsShopView />} />
      </Routes>,
      "/gifts"
    );
    const budgetTablist = giftsView.getByRole("tablist", { name: /filter gifts by budget/i });
    expect(budgetTablist.className).toContain("overflow-x-auto");
    giftsView.unmount();

    const productView = renderWithProviders(
      <Routes>
        <Route path="/product/:slug" element={<LightProductDetailView allBackendProducts={[]} />} />
      </Routes>,
      "/product/fluted-white-marble-bowl"
    );
    expect(productView.getByRole("button", { name: /add to cart/i }).className).toContain("w-full");
    expect(productView.getByRole("link", { name: /order via whatsapp/i }).className).toContain("w-full");
    productView.unmount();

    const contactView = renderWithProviders(
      <Routes>
        <Route path="/contact" element={<LightContactView />} />
      </Routes>,
      "/contact"
    );
    expect(contactView.getByTitle(/citrine marbles showroom map/i).className).toContain("w-full");
  });
});
