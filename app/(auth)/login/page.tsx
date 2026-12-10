import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { LoginCard } from "@/components/auth/login-card"
import { Navbar } from "@/components/landing/navbar"
import { Footer } from "@/components/landing/footer"

type LoginPageProps = {
  searchParams: Promise<{ callbackUrl?: string | string[] }>
}

// Only allow same-origin relative paths to avoid open redirects.
function safeCallbackUrl(value: string | string[] | undefined) {
  const url = Array.isArray(value) ? value[0] : value
  if (url && url.startsWith("/") && !url.startsWith("//")) return url
  return "/dashboard"
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const callbackUrl = safeCallbackUrl((await searchParams).callbackUrl)
  const session = await auth()
  if (session?.user) redirect(callbackUrl)

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      {/* pt-16 offsets the fixed navbar height */}
      <main className="flex flex-1 items-center justify-center px-4 pt-16 pb-12">
        <LoginCard callbackUrl={callbackUrl} />
      </main>
      <Footer />
    </div>
  )
}
