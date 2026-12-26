import type { ReactNode } from "react"
import { Card } from "@/components/common"

// Single blue family for every chart: status is read from numbers, not from traffic-light colours.
export const chartColors = { light: "#93c5fd", mid: "#3b82f6", dark: "#1d4ed8", navy: "#1e3a8a" }

export function KpiCard({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </Card>
  )
}

export function Section({ title, caption, children }: { title: string; caption?: string; children: ReactNode }) {
  return (
    <Card className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        {caption && <p className="text-sm text-slate-600">{caption}</p>}
      </div>
      {children}
    </Card>
  )
}

export function Th({ children, right }: { children?: ReactNode; right?: boolean }) {
  return <th className={`px-3 py-2 ${right ? "text-right" : ""}`}>{children}</th>
}

export const tableClass = "w-full text-left text-sm"
export const theadClass = "border-b border-slate-200 bg-slate-100 text-xs uppercase tracking-wide text-slate-600"
export const rowClass = "border-b border-slate-100"

export function Loading({ loading, error }: { loading: boolean; error: string }) {
  if (error) return <p className="rounded-md border-l-4 border-slate-700 bg-slate-100 px-3 py-2 text-sm">{error}</p>
  if (loading) return <p className="text-sm text-slate-500">Loading...</p>
  return null
}
