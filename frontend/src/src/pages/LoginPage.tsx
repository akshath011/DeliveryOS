import { useState, type FormEvent } from "react"
import { Navigate, useNavigate } from "react-router-dom"
import { Btn, Card, Field, Notice, inputClass } from "@/components/common"
import { useAuth } from "@/context/AuthContext"
import { errorMessage } from "@/services/api"

const DEMO_PASSWORD = "Password@123"
const demoAccounts = [
  { label: "Admin", email: "ananya.rao@deliveryos.demo" },
  { label: "Program Manager", email: "vikram.nair@deliveryos.demo" },
  { label: "Project Manager", email: "priya.sharma@deliveryos.demo" },
  { label: "Team Member", email: "rahul.verma@deliveryos.demo" },
]

export default function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/dashboards/executive" replace />

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError("")
    setBusy(true)
    try {
      await login(email, password)
      navigate("/dashboards/executive")
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <Card className="w-full max-w-md space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-blue-900">DeliveryOS</h1>
          <p className="text-sm text-slate-600">Project, program and portfolio management (demo with fictional data)</p>
        </div>
        <form onSubmit={onSubmit} className="space-y-3">
          <Field label="Email">
            <input className={inputClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </Field>
          <Field label="Password">
            <input className={inputClass} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </Field>
          <Notice message={error} />
          <Btn type="submit" disabled={busy} className="w-full">
            {busy ? "Signing in..." : "Sign in"}
          </Btn>
        </form>
        <div className="border-t border-slate-200 pt-3">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">Demo accounts (password {DEMO_PASSWORD})</p>
          <div className="flex flex-wrap gap-2">
            {demoAccounts.map((a) => (
              <Btn
                key={a.email}
                type="button"
                variant="secondary"
                onClick={() => {
                  setEmail(a.email)
                  setPassword(DEMO_PASSWORD)
                }}
              >
                {a.label}
              </Btn>
            ))}
          </div>
        </div>
      </Card>
    </div>
  )
}
