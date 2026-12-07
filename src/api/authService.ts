import { runApiOperation } from './apiClient'

export type SignInRequest = {
  email: string
  password: string
}

export type RegisterRequest = SignInRequest & {
  firstName: string
  lastName: string
}

type MockAccount = RegisterRequest

const mockAccounts = new Map<string, MockAccount>()

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export async function signIn(request: SignInRequest): Promise<void> {
  const body = { email: normalizeEmail(request.email), password: request.password }
  await runApiOperation('auth', 'signIn', () => {
    const account = mockAccounts.get(body.email)
    if (!account || account.password !== body.password) {
      throw new Error('We couldn’t find a matching demo account. Check your details or create an account.')
    }
  }, { method: 'POST', body })
}

export async function registerAccount(request: RegisterRequest): Promise<void> {
  const body = {
    firstName: request.firstName.trim(),
    lastName: request.lastName.trim(),
    email: normalizeEmail(request.email),
    password: request.password,
  }
  await runApiOperation('auth', 'register', () => {
    if (mockAccounts.has(body.email)) {
      throw new Error('An account with this email already exists in this demo session.')
    }
    mockAccounts.set(body.email, body)
  }, { method: 'POST', body })
}

export async function requestPasswordReset(email: string): Promise<void> {
  const body = { email: normalizeEmail(email) }
  await runApiOperation('auth', 'forgotPassword', () => undefined, { method: 'POST', body })
}
