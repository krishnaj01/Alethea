import { GoogleLogin } from '@react-oauth/google'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import ThemeToggle from '../components/ThemeToggle.jsx'
import { FiMessageSquare } from 'react-icons/fi'

export default function LoginPage() {
  const { user, loading, loginWithGoogle } = useAuth()

  if (!loading && user) return <Navigate to="/" replace />

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface-sunken px-4">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-8 shadow-sm">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent/10 text-accent">
            <FiMessageSquare size={24} />
          </div>
          <h1 className="text-xl font-semibold text-ink">Enterprise RAG</h1>
          <p className="text-sm text-ink-muted">
            Sign in to chat with your documents and get answers with page-level citations.
          </p>
        </div>

        <div className="flex justify-center">
          <GoogleLogin
            onSuccess={loginWithGoogle}
            onError={() => console.error('Google login failed')}
            theme="outline"
            shape="pill"
          />
        </div>
      </div>
    </div>
  )
}
