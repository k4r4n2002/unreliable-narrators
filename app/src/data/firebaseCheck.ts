import { ref, get } from 'firebase/database'
import { signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { fb, MEMBER_DOMAIN } from './firebase'

/**
 * Dev only (window.__firebaseCheck()): checks the Firebase settings and rules without creating
 * or changing anything.
 */
export async function firebaseCheck() {
  const { database, auth } = fb()
  const out: Record<string, string> = {}
  try {
    const s = await get(ref(database, 'members'))
    out.publicFlags = `readable: ${JSON.stringify(s.val())}`
  } catch (e) {
    out.publicFlags = `ERROR: ${(e as Error).message}`
  }
  try {
    await get(ref(database, 'months'))
    out.privateData = 'READABLE WITHOUT SIGNING IN (rules not published?)'
  } catch (e) {
    const m = (e as Error).message
    out.privateData = /permission/i.test(m) ? 'locked (good)' : `ERROR: ${m}`
  }
  try {
    await signInWithEmailAndPassword(auth, `nobody@${MEMBER_DOMAIN}`, 'not-a-real-pin')
    out.apiKey = 'unexpected: signed in'
    await signOut(auth)
  } catch (e) {
    const code = (e as { code?: string }).code ?? (e as Error).message
    out.apiKey = /api-key/i.test(code) ? `REJECTED (${code})` : `accepted (sign-in refused as expected: ${code})`
  }
  return out
}
