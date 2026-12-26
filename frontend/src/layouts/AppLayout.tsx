import { NavLink, Outlet, useNavigate } from "react-router-dom"
import { Btn } from "@/components/common"
import { useAuth } from "@/context/AuthContext"
import { roleLabel } from "@/utils/format"

export default function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const onLogout = async () => {
    await logout()
    navigate("/login")
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <div className="flex items-center gap-6">
            <span className="text-lg font-bold text-blue-900">DeliveryOS</span>
            <nav className="flex gap-4 text-sm">
              {[
                { to: "/dashboards/executive", label: "Executive Portfolio" },
                { to: "/dashboards/delivery", label: "Delivery & Risk" },
                { to: "/dashboards/resources", label: "Resource & Financial" },
                { to: "/projects", label: "Projects" },
              ].map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => (isActive ? "font-semibold text-blue-800" : "text-slate-600 hover:text-slate-900")}
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span>
              {user?.name} <span className="text-slate-500">({user ? roleLabel[user.role] : ""})</span>
            </span>
            <Btn variant="secondary" onClick={onLogout}>
              Log out
            </Btn>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-6">
        <Outlet />
      </main>
    </div>
  )
}
