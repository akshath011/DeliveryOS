import axios from "axios"

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true, // sends the login cookie with every request
})

// Turns an API error into a short message a person can read.
export function errorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { error?: string; details?: string[] } | undefined
    if (data?.details?.length) return `${data.error ?? "Error"}: ${data.details.join("; ")}`
    if (data?.error) return data.error
    return err.message
  }
  return "Something went wrong"
}
