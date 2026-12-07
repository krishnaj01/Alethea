import { useEffect, useState } from 'react'
import { GoogleLogin } from '@react-oauth/google'
import { Navigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import ThemeToggle from '../components/ThemeToggle.jsx'
import AletheaLogo from '../components/AletheaLogo.jsx'
import { assets } from '../assets/assets.js'
import { FiArrowLeft, FiAlertCircle, FiLoader } from 'react-icons/fi'

// After this long, reassure the user that a slow sign-in is still going
const SLOW_SIGN_IN_MS = 8000

function describeLoginError(err) {
  if (!err?.response) {
    return "Couldn't reach the server. Check your connection and try again."
  }
  const detail = err.response.data?.detail
  if (err.response.status === 401) {
    return `Google sign-in was rejected${detail ? `: ${detail}` : '.'}`
  }
  if (err.response.status === 503) {
    return detail || 'Sign-in is temporarily unavailable. Please try again.'
  }
  return detail || err.message || 'Something went wrong signing you in. Please try again.'
}

export default function LoginPage() {
  const { user, loading, loginWithGoogle } = useAuth()
  const [signingIn, setSigningIn] = useState(false)
  const [isSlow, setIsSlow] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!signingIn) return
    setIsSlow(false)
    const timer = setTimeout(() => setIsSlow(true), SLOW_SIGN_IN_MS)
    return () => clearTimeout(timer)
  }, [signingIn])

  if (!loading && user) return <Navigate to="/chat" replace />

  const handleGoogleSuccess = async (credentialResponse) => {
    setError(null)
    setSigningIn(true)
    try {
      await loginWithGoogle(credentialResponse)
      // On success `user` is set and the <Navigate> above takes over
    } catch (err) {
      console.error('Sign-in failed', err)
      setError(describeLoginError(err))
      setSigningIn(false)
    }
  }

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

            {signingIn ? (
              <div role="status" aria-live="polite" className="flex flex-col items-center gap-2 py-1.5">
                <div className="flex items-center gap-2 text-sm font-medium text-ink">
                  <FiLoader size={16} className="animate-spin text-accent" />
                  Signing you in…
                </div>
                {isSlow && (
                  <p className="text-center text-xs text-ink-muted">
                    This is taking longer than usual. Still working on it…
                  </p>
                )}
              </div>
            ) : (
              <div className="flex justify-center">
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={() => setError('Google sign-in was cancelled or failed. Please try again.')}
                  theme="outline"
                  shape="pill"
                  size="large"
                />
              </div>
            )}

            {error && !signingIn && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-xs text-red-600 dark:text-red-400"
              >
                <FiAlertCircle size={14} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          <p className="mt-6 text-center text-xs text-ink-muted">
            By signing in, you agree to our Terms of Service and Privacy Policy.
          </p>
        </div>
      </div>
    </div>
  )
}
