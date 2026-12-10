# Firebase setup

Firebase lets both phones share one library: the same books, the same lamp, and each other's
characters walking about live. Everything below happens in the Firebase console with your Google
account. It takes about ten minutes. Nothing here costs money: two readers fit comfortably inside
the free (Spark) plan.

## 1. The project

We're reusing the existing **book-club** project (`book-club-eb7aa`, from April). Its Firestore data
and the two older accounts in it are left alone; this app only uses the Realtime Database.

## 2. Sign-in

Already on in book-club: **Authentication → Sign-in method → Email/Password: Enabled**.

Each of you becomes an account behind your PIN (`khushi@members.unreliable-narrators.club`,
`karan@members.unreliable-narrators.club`). No emails are ever sent; you'll only ever type your PIN.

## 3. Create the database

1. **Databases & Storage → Realtime Database → Create Database**.
2. Location: **Singapore (asia-southeast1)**, the closest to India.
3. Choose **Start in locked mode** → **Enable**.
4. Open the **Rules** tab, delete what's there, paste the whole of
   [`firebase/database.rules.json`](../firebase/database.rules.json), and click **Publish**.

The rules mean: only your two accounts can read anything; each of you can only edit your own book,
photo and presence; and nobody else (including anyone who finds the link) can read or write at all.

## 4. Register the web app and copy its settings

Do this after step 3, so the settings include the database address.

1. **Settings → Project settings → General**, scroll to **Your apps**.
2. If there's already a web app there (from April), use it. Otherwise click the web icon **`</>`**,
   nickname `web`, leave Hosting unticked, **Register app**.
3. Copy the `firebaseConfig = { apiKey: ..., authDomain: ..., databaseURL: ..., projectId: ..., ... }`
   block. If it has no `databaseURL` line, copy the address shown at the top of the Realtime
   Database's **Data** tab instead (`https://book-club-eb7aa-default-rtdb....firebasedatabase.app`).
4. Send those values over, or put them in `app/.env.local` yourself using
   [`env.example`](../env.example) as the template.

These values aren't secret (they're visible to anyone who opens the site); the rules above are what
protect your data.

## 5. Put the settings on Render

In Render, open the static site → **Environment** → add the five variables from `env.example` with
the same values → **Save, rebuild, and deploy**.

## 6. Sit down, both of you, soon after

The first time each of you taps your chair, you choose your PIN, which creates your account. Do it
soon after deploying, so nobody else can claim your chair first. After that, a new phone just asks
for your PIN, and the box "Remember me on this device" keeps you signed in.

Optional, once you've both sat down: **Authentication → Settings → User actions**, untick
**Enable create (sign-up)** if you see it. Not essential, since the rules already lock everyone
else out.

## If someone forgets their PIN

In the console: **Authentication → Users**, delete that person's account; then **Realtime Database
→ Data**, delete `members/<name>`. Next time they tap their chair they choose a new PIN. Their books
and notes stay as they were.

## Testing locally without touching the real project

`app/.env.emulator` points the app at Firebase's local emulator:

```
npx firebase-tools emulators:start --only auth,database --project demo-unreliable
npx vite --mode emulator --port 5174
node scripts/firebase-flow.mjs     # two browsers: PINs, presence, sharing, rules, a stranger
```
