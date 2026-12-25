import type { ButtonHTMLAttributes, ReactNode } from "react"

export const inputClass =
  "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700 disabled:bg-slate-100 disabled:text-slate-500"

export function Btn({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" }) {
  const style =
    variant === "primary"
      ? "bg-blue-700 text-white hover:bg-blue-800"
      : "border border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
  return (
    <button
      {...props}
      className={`rounded-md px-3 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 ${style} ${className}`}
    />
  )
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-lg border border-slate-200 bg-white p-5 shadow-sm ${className}`}>{children}</div>
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-slate-700">{label}</span>
      {children}
    </label>
  )
}

// Neutral badge: status is shown with words, never with traffic-light colours.
export function Badge({ children }: { children: ReactNode }) {
  return (
    <span className="inline-block rounded-full border border-slate-300 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
      {children}
    </span>
  )
}

export function Flag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-block rounded border border-blue-800 bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-900">
      {children}
    </span>
  )
}

export function Notice({ message }: { message: string }) {
  if (!message) return null
  return <p className="rounded-md border-l-4 border-slate-700 bg-slate-100 px-3 py-2 text-sm text-slate-900">{message}</p>
}
