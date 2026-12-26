import { Navigate, Route, Routes } from "react-router-dom"
import ProtectedRoute from "@/components/ProtectedRoute"
import AppLayout from "@/layouts/AppLayout"
import LoginPage from "@/pages/LoginPage"
import ProjectDetailPage from "@/pages/ProjectDetailPage"
import ProjectsPage from "@/pages/ProjectsPage"
import DeliveryPage from "@/pages/dashboards/DeliveryPage"
import ExecutivePage from "@/pages/dashboards/ExecutivePage"
import ResourcesPage from "@/pages/dashboards/ResourcesPage"

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboards/executive" element={<ExecutivePage />} />
        <Route path="/dashboards/delivery" element={<DeliveryPage />} />
        <Route path="/dashboards/resources" element={<ResourcesPage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/projects/:id" element={<ProjectDetailPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboards/executive" replace />} />
    </Routes>
  )
}
