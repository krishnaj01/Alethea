import { GoogleLogin } from '@react-oauth/google'
import { Navigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import ThemeToggle from '../components/ThemeToggle.jsx'
import AletheaLogo from '../components/AletheaLogo.jsx'
import { assets } from '../assets/assets.js'
import { FiArrowLeft } from 'react-icons/fi'

export default function LoginPage() {
  const { user, loading, loginWithGoogle } = useAuth()

  if (!loading && user) return <Navigate to="/chat" replace />

  return (
    <div className="relative flex min-h-screen flex-col bg-surface-sunken">
      {/* Decorative glow */}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-gradient-to-br from-accent/15 via-purple-500/10 to-transparent blur-3xl" />
      </div>

      <div className="absolute left-6 top-6 z-10">
        <Link to="/" className="flex items-center gap-2 text-sm font-medium text-ink-muted hover:text-ink transition-colors">
          <FiArrowLeft size={14} />
          <span>Back</span>
        </Link>
      </div>
      <div className="absolute right-6 top-6 z-10">
        <ThemeToggle />
      </div>

      <div className="flex flex-1 items-center justify-center px-4">
        <div className="animate-fade-in-up w-full max-w-sm">
          <div className="rounded-3xl border border-border bg-surface p-10 shadow-card">
            <div className="mb-8 flex flex-col items-center gap-5 text-center">
              <AletheaLogo size={48} />
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-ink">
                  {assets.login.title}
                </h1>
                <p className="mt-2 text-sm text-ink-muted leading-relaxed max-w-xs">
                  {assets.login.subtitle}
                </p>
              </div>
            </div>

            <div className="flex justify-center">
              <GoogleLogin
                onSuccess={loginWithGoogle}
                onError={() => console.error('Google login failed')}
                theme="outline"
                shape="pill"
                size="large"
              />
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-ink-muted">
            By signing in, you agree to our Terms of Service and Privacy Policy.
          </p>
        </div>
      </div>
    </div>
  )
}
