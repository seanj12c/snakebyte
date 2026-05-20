import Link from 'next/link'
import LoginForm from '@/components/auth/LoginForm'

export default function LoginPage() {
  return (
    <div className="auth-container">
      <div className="glass auth-box">
        <div className="auth-header">
          <h1>Welcome Back to SnakeBYTE</h1>
          <p>Sign in to enter the battle arena</p>
        </div>

        <LoginForm />

        <div className="auth-footer">
          Don&apos;t have an account? <Link href="/auth/signup">Sign Up</Link>
        </div>
      </div>
    </div>
  )
}
