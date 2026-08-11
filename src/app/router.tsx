import { BrowserRouter, Route, Routes } from "react-router";
import { AppShell } from "../components/layout/AppShell";
import { HomePage } from "../pages/HomePage";
import { TechnicalStatusPage } from "../pages/TechnicalStatusPage";

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<HomePage />} />
          <Route path="technical-status" element={<TechnicalStatusPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
