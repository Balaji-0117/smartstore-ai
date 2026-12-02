import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence, MotionConfig } from "framer-motion";
import { CustomCursor } from "./components/CustomCursor";
import { DashboardLayout } from "./layouts/DashboardLayout";
import { AgentsPage } from "./pages/AgentsPage";
import { ForecastingPage } from "./pages/ForecastingPage";
import { InventoryPage } from "./pages/InventoryPage";
import { OverviewPage } from "./pages/OverviewPage";
import { ProductsPage } from "./pages/ProductsPage";
import { ReportsPage } from "./pages/ReportsPage";
import { SettingsPage } from "./pages/SettingsPage";

function AnimatedRoutes({
  customCursorEnabled,
  onToggleCustomCursor,
}: {
  customCursorEnabled: boolean;
  onToggleCustomCursor: (val: boolean) => void;
}) {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<OverviewPage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/inventory" element={<InventoryPage />} />
        <Route path="/forecasting" element={<ForecastingPage />} />
        <Route path="/agents" element={<AgentsPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route
          path="/settings"
          element={
            <SettingsPage
              customCursorEnabled={customCursorEnabled}
              onToggleCustomCursor={onToggleCustomCursor}
            />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
}

export function App() {
  const [customCursorEnabled, setCustomCursorEnabled] = useState<boolean>(() => {
    try {
      const stored = localStorage.getItem("smartstore_custom_cursor");
      return stored === null ? true : stored === "true";
    } catch {
      return true;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("smartstore_custom_cursor", String(customCursorEnabled));
    } catch {
      // Ignore storage failures
    }
  }, [customCursorEnabled]);

  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <CustomCursor enabled={customCursorEnabled} />
        <DashboardLayout>
          <AnimatedRoutes
            customCursorEnabled={customCursorEnabled}
            onToggleCustomCursor={setCustomCursorEnabled}
          />
        </DashboardLayout>
      </BrowserRouter>
    </MotionConfig>
  );
}

export default App;
