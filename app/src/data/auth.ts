import {
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
} from 'firebase/auth'
import { fb, emailFor } from './firebase'
import type { Reader } from '../state/store'

/**
 * Sign-in behind the library card. Each reader is a real Firebase account; the four-digit PIN is
 * stretched into its password. Firebase also slows down repeated wrong guesses.
 */
const passwordFor = (pin: string) => `unreliable-narrators:${pin}`

export type AuthResult = 'ok' | 'wrong' | 'taken' | 'busy' | 'offline' | 'error'

function classify(e: unknown): AuthResult {
  const code = (e as { code?: string })?.code ?? ''
  if (/invalid-credential|wrong-password|user-not-found|invalid-login/.test(code)) return 'wrong'
  if (code.includes('email-already-in-use')) return 'taken'
  if (code.includes('too-many-requests')) return 'busy'
  if (code.includes('network-request-failed')) return 'offline'
  console.warn('[library] sign-in problem:', e)
  return 'error'
}

export async function signInReader(who: Reader, pin: string, remember: boolean): Promise<AuthResult> {
  const { auth } = fb()
  try {
    await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence)
    await signInWithEmailAndPassword(auth, emailFor(who), passwordFor(pin))
    return 'ok'
  } catch (e) {
    return classify(e)
  }
}

export async function createReader(who: Reader, pin: string, remember: boolean): Promise<AuthResult> {
  const { auth } = fb()
  try {
    await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence)
    await createUserWithEmailAndPassword(auth, emailFor(who), passwordFor(pin))
    return 'ok'
  } catch (e) {
    return classify(e)
  }
}

/** Who this device is already signed in as, if anyone. */
export async function signedInReader(): Promise<Reader | null> {
  const { auth } = fb()
  await auth.authStateReady()
  const e = auth.currentUser?.email
  return e === emailFor('khushi') ? 'khushi' : e === emailFor('karan') ? 'karan' : null
}
