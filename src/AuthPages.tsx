import { useState, type FormEvent, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Eye, EyeOff, Leaf, LockKeyhole, Mail, Sparkles, UserRound } from 'lucide-react'
import { BrandLogo } from './BrandLogo'
import { isMockMode } from './api/apiClient'
import { registerAccount, requestPasswordReset, signIn } from './api/authService'
import type { ToastKind } from './ToastNotification'

type AuthPageProps = {
  navigate: (path: string) => void
  notify: (message: string, kind?: ToastKind) => void
}

type AuthShellProps = {
  children: ReactNode
  image: string
  variant: 'login' | 'register' | 'forgot'
  visualHeading: string
  visualDescription: string
  navigate: (path: string) => void
}

function AuthShell({ children, image, variant, visualHeading, visualDescription, navigate }: AuthShellProps) {
  return (
    <section className={`auth-page auth-page-${variant}`}>
      <div className="auth-shell">
        <aside className="auth-visual">
          <img className="auth-visual-image" src={image} alt="" />
          <div className="auth-visual-shade" />
          <a className="auth-brand" href="/" onClick={(event) => { event.preventDefault(); navigate('/') }}>
            <BrandLogo className="brand-logo-auth" />
          </a>
          <div className="auth-visual-copy">
            <p className="auth-visual-eyebrow"><span /> A little goodness, every day</p>
            <h1>{visualHeading}</h1>
            <p>{visualDescription}</p>
          </div>
          <div className="auth-visual-note"><Sparkles size={15} /> Thoughtful flavors. Happier snacking.</div>
          <span className="auth-visual-sparkle auth-visual-sparkle-one" aria-hidden="true">✦</span>
          <span className="auth-visual-sparkle auth-visual-sparkle-two" aria-hidden="true">✧</span>
        </aside>
        <div className="auth-form-panel">
          <div className="auth-form-content">{children}</div>
        </div>
      </div>
    </section>
  )
}

type AuthFieldProps = {
  autoComplete: string
  error?: string
  icon: ReactNode
  id: string
  label: string
  name: string
  onChange: (value: string) => void
  placeholder: string
  rightControl?: ReactNode
  type?: string
  value: string
}

function AuthField({
  autoComplete, error, icon, id, label, name, onChange, placeholder, rightControl, type = 'text', value,
}: AuthFieldProps) {
  return (
    <div className={`auth-field${error ? ' has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <div className="auth-input-wrap">
        <span className="auth-input-icon" aria-hidden="true">{icon}</span>
        <input
          id={id}
          name={name}
          type={type}
          autoComplete={autoComplete}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        {rightControl}
      </div>
      {error && <span className="auth-field-error" id={`${id}-error`} role="alert">{error}</span>}
    </div>
  )
}

function AuthLink({ to, navigate, children, className }: { to: string; navigate: (path: string) => void; children: ReactNode; className?: string }) {
  return <a className={className} href={to} onClick={(event) => { event.preventDefault(); navigate(to) }}>{children}</a>
}

function PasswordToggle({ visible, onToggle, label }: { visible: boolean; onToggle: () => void; label: string }) {
  return (
    <button className="auth-password-toggle" type="button" onClick={onToggle} aria-label={`${visible ? 'Hide' : 'Show'} ${label}`} aria-pressed={visible}>
      {visible ? <EyeOff size={18} /> : <Eye size={18} />}
    </button>
  )
}

function GoogleLogo() {
  return (
    <svg className="auth-social-logo" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.72 7.18l7.62 5.91c4.45-4.11 7.14-10.16 7.14-17.56Z" />
      <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.75-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19Z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.89l-7.62-5.91c-2.12 1.42-4.84 2.27-8.28 2.27-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
    </svg>
  )
}

function FacebookLogo() {
  return (
    <svg className="auth-social-logo" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#1877F2" d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073c0 6.019 4.388 11.022 10.125 11.908v-8.42H7.078v-3.488h3.047V9.413c0-3.025 1.792-4.698 4.533-4.698 1.312 0 2.686.236 2.686.236v2.973h-1.513c-1.49 0-1.956.93-1.956 1.885v2.262h3.328l-.532 3.488h-2.796v8.42C19.612 23.095 24 18.092 24 12.073Z" />
    </svg>
  )
}

function SocialAuthOptions({ notify }: { notify: AuthPageProps['notify'] }) {
  return (
    <>
      <div className="auth-divider"><span>OR</span></div>
      <div className="auth-social-options">
        <button
          className="auth-social-button"
          type="button"
          title="Google sign-in is not configured"
          onClick={() => notify('Google sign-in is not configured. Add Google OAuth credentials and a backend sign-in callback to enable it.', 'error')}
        >
          <GoogleLogo /> Continue with Google
        </button>
        <button
          className="auth-social-button"
          type="button"
          title="Facebook sign-in is not configured"
          onClick={() => notify('Facebook sign-in is not configured. Add Facebook OAuth credentials and a backend sign-in callback to enable it.', 'error')}
        >
          <FacebookLogo /> Continue with Facebook
        </button>
      </div>
    </>
  )
}

export function LoginPage({ navigate, notify }: AuthPageProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    if (!email.trim()) nextErrors.email = 'Enter your email address.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = 'Enter a valid email address.'
    if (!password) nextErrors.password = 'Enter your password.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    setIsSubmitting(true)
    try {
      await signIn({ email: email.trim(), password })
      notify(isMockMode() ? 'You’re signed in for this demo session.' : 'Welcome back!')
      navigate('/')
    } catch (error) {
      notify(error instanceof Error ? error.message : 'We couldn’t sign you in. Please try again.', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthShell
      variant="login"
      image="/hero-premium-packaging.svg"
      visualHeading="Welcome Back!"
      visualDescription="Your favourite healthy snacks are just a login away."
      navigate={navigate}
    >
      <div className="auth-form-heading">
        <p className="auth-form-eyebrow"><Leaf size={14} /> Your little happy place</p>
        <h2>Welcome back</h2>
        <p>Sign in to pick up right where your cravings left off.</p>
      </div>
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <AuthField
          id="login-email" name="email" label="Email address" type="email" autoComplete="email"
          icon={<Mail size={18} />} value={email} onChange={setEmail} placeholder="you@example.com" error={errors.email}
        />
        <AuthField
          id="login-password" name="password" label="Password" type={passwordVisible ? 'text' : 'password'}
          autoComplete="current-password" icon={<LockKeyhole size={18} />} value={password}
          onChange={setPassword} placeholder="Enter your password" error={errors.password}
          rightControl={<PasswordToggle visible={passwordVisible} onToggle={() => setPasswordVisible(!passwordVisible)} label="password" />}
        />
        <div className="auth-form-options">
          <AuthLink to="/forgot-password" navigate={navigate}>Forgot password?</AuthLink>
        </div>
        <button className="auth-submit button button-green" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Signing in…' : 'Login'} <ArrowRight size={17} />
        </button>
      </form>
      <SocialAuthOptions notify={notify} />
      <p className="auth-switch-prompt">Don’t have an account? <AuthLink to="/register" navigate={navigate}>Create one</AuthLink></p>
      {isMockMode() && <p className="auth-mode-note">Demo mode: register an account to try signing in. Demo accounts last only for this browser session.</p>}
    </AuthShell>
  )
}

export function RegisterPage({ navigate, notify }: AuthPageProps) {
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [confirmVisible, setConfirmVisible] = useState(false)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    if (!firstName.trim()) nextErrors.firstName = 'Enter your first name.'
    if (!lastName.trim()) nextErrors.lastName = 'Enter your last name.'
    if (!email.trim()) nextErrors.email = 'Enter your email address.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = 'Enter a valid email address.'
    if (password.length < 8) nextErrors.password = 'Use at least 8 characters.'
    if (!confirmPassword) nextErrors.confirmPassword = 'Confirm your password.'
    else if (confirmPassword !== password) nextErrors.confirmPassword = 'Passwords do not match.'
    if (!termsAccepted) nextErrors.terms = 'Please accept the Terms & Conditions to continue.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    setIsSubmitting(true)
    try {
      await registerAccount({ firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim(), password })
      notify(isMockMode() ? 'Demo account created. Sign in to continue in this session.' : 'Your account has been created.')
      navigate('/login')
    } catch (error) {
      notify(error instanceof Error ? error.message : 'We couldn’t create your account. Please try again.', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthShell
      variant="register"
      image="/product-peri-peri.svg"
      visualHeading="Join the Sudh Makhana Family"
      visualDescription="Create your account and discover delicious, healthier snacking."
      navigate={navigate}
    >
      <div className="auth-form-heading">
        <p className="auth-form-eyebrow"><Sparkles size={14} /> A fresher kind of snack break</p>
        <h2>Create account</h2>
        <p>Just a few details to make yourself at home.</p>
      </div>
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-name-row">
          <AuthField
            id="register-first-name" name="firstName" label="First name" autoComplete="given-name"
            icon={<UserRound size={18} />} value={firstName} onChange={setFirstName} placeholder="First name" error={errors.firstName}
          />
          <AuthField
            id="register-last-name" name="lastName" label="Last name" autoComplete="family-name"
            icon={<UserRound size={18} />} value={lastName} onChange={setLastName} placeholder="Last name" error={errors.lastName}
          />
        </div>
        <AuthField
          id="register-email" name="email" label="Email address" type="email" autoComplete="email"
          icon={<Mail size={18} />} value={email} onChange={setEmail} placeholder="you@example.com" error={errors.email}
        />
        <AuthField
          id="register-password" name="password" label="Password" type={passwordVisible ? 'text' : 'password'}
          autoComplete="new-password" icon={<LockKeyhole size={18} />} value={password}
          onChange={setPassword} placeholder="At least 8 characters" error={errors.password}
          rightControl={<PasswordToggle visible={passwordVisible} onToggle={() => setPasswordVisible(!passwordVisible)} label="password" />}
        />
        <AuthField
          id="register-confirm-password" name="confirmPassword" label="Confirm password" type={confirmVisible ? 'text' : 'password'}
          autoComplete="new-password" icon={<LockKeyhole size={18} />} value={confirmPassword}
          onChange={setConfirmPassword} placeholder="Enter your password again" error={errors.confirmPassword}
          rightControl={<PasswordToggle visible={confirmVisible} onToggle={() => setConfirmVisible(!confirmVisible)} label="confirm password" />}
        />
        <div className={`auth-terms${errors.terms ? ' has-error' : ''}`}>
          <label>
            <input type="checkbox" checked={termsAccepted} onChange={(event) => setTermsAccepted(event.target.checked)} aria-invalid={Boolean(errors.terms)} />
            <span>I agree to the <AuthLink to="/terms" navigate={navigate}>Terms &amp; Conditions</AuthLink>.</span>
          </label>
          {errors.terms && <span className="auth-field-error" role="alert">{errors.terms}</span>}
        </div>
        <button className="auth-submit button button-green" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Creating account…' : 'Create account'} <ArrowRight size={17} />
        </button>
      </form>
      <SocialAuthOptions notify={notify} />
      <p className="auth-switch-prompt">Already have an account? <AuthLink to="/login" navigate={navigate}>Login</AuthLink></p>
      {isMockMode() && <p className="auth-mode-note">Demo accounts are kept in memory only and are cleared when you leave or reload the site.</p>}
    </AuthShell>
  )
}

export function ForgotPasswordPage({ navigate, notify }: AuthPageProps) {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!email.trim()) {
      setError('Enter your email address.')
      setMessage('')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address.')
      setMessage('')
      return
    }
    setError('')
    setIsSubmitting(true)
    try {
      await requestPasswordReset(email)
      setMessage(isMockMode()
        ? 'Demo mode is active, so no reset email was sent. Configure a password-reset endpoint to enable this.'
        : 'If an account exists for this address, you’ll receive password-reset instructions.')
    } catch (requestError) {
      notify(requestError instanceof Error ? requestError.message : 'We couldn’t request a password reset. Please try again.', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthShell
      variant="forgot"
      image="/hero-premium-packaging.svg"
      visualHeading="A fresh start is close."
      visualDescription="Let’s help you get back to your favorite better-for-you snacks."
      navigate={navigate}
    >
      <div className="auth-form-heading">
        <p className="auth-form-eyebrow"><LockKeyhole size={14} /> Account assistance</p>
        <h2>Forgot password?</h2>
        <p>Enter the email address linked to your account and we’ll help with the next step.</p>
      </div>
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <AuthField
          id="reset-email" name="email" label="Email address" type="email" autoComplete="email"
          icon={<Mail size={18} />} value={email} onChange={(value) => { setEmail(value); setError(''); setMessage('') }}
          placeholder="you@example.com" error={error}
        />
        {message && <p className="auth-success-message" role="status">{message}</p>}
        <button className="auth-submit button button-green" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Sending request…' : 'Continue'} <ArrowRight size={17} />
        </button>
      </form>
      <AuthLink to="/login" navigate={navigate} className="auth-back-link"><ArrowLeft size={15} /> Back to login</AuthLink>
    </AuthShell>
  )
}
