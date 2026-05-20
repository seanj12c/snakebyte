import Link from 'next/link'
import SignupForm from '@/components/auth/SignupForm'

export default function SignupPage() {
  return (
    <div className="auth-container">
      <div className="glass auth-box">
        <div className="auth-header">
          <h1>Create Account</h1>
          <p>Join the SnakeBYTE multiplayer arena</p>
        </div>

        <SignupForm />

        <div className="auth-footer">
          Already have an account? <Link href="/auth/login">Sign In</Link>
        </div>
      </div>
    </div>
  )
}
