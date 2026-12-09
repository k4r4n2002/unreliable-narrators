# Unreliable Narrators — Khushi's brief

This is Khushi's full-design prompt, kept verbatim. It is the spec. Where her later feedback
changes something, the change is noted under **Later feedback** at the bottom.

---

Build a two-person private book club website called Unreliable Narrators for Khushi and Karan. The tagline is "two readers, two truths." The club format is: each person reads a different book every month, then meets once a month to discuss. Every feature lives inside a warm, immersive library world. There are no flat dashboards, no cards, no tables anywhere. Everything is a book, a shelf, or a library object.

## ENTRY EXPERIENCE
When either person navigates to the site, they see a close-up of a heavy wooden library door, slightly ajar, warm amber light spilling through the gap. UNRELIABLE NARRATORS is engraved in slightly crooked gold lettering above the door. "two readers, two truths" sits beneath it in smaller italics. An optional ambient audio toggle is visible in the corner. Clicking the door triggers a slow creaking swing-open animation with a door creak sound effect, revealing the full library interior. The camera pulls back to show the whole room.

Login is two profiles only, Khushi and Karan. After the door opens, two leather armchairs are visible in the foreground. Each has a nameplate. You click your chair to enter your session.

## DESIGN LANGUAGE
Rich warm library aesthetic throughout. Dark walnut and mahogany shelves, amber and candlelight lighting, aged paper textures, a fireplace visible in the background. Serif fonts only: Playfair Display for headings, Lora for body text. Every feature is a physical library object on a shelf. Books have slightly varied heights, widths, and spine colours, organic and handpicked, never uniform. Clicking any book opens it with a page-turn animation: left page is the cover, right page is the content. Navigating inside a book uses a page-turn swipe or click.

## THE SHELVES: NAVIGATION

### Shelf 1: Currently Reading
Top shelf. Two books propped up with bookmarks sticking out of the top, one for Khushi, one for Karan. Each shows the current month's read. Clicking opens the book to a living page where you can log: the Book Pairing (snack, fragrance, season), a Shelf Photo (upload), the Dedication Page entry (if this book were dedicated to someone in my life, who and why), and the Emoji Review (five emojis, no explanation, locked until the session).

### Shelf 2: The Session Shelf
A worn leather journal sitting on the second shelf, labelled with the current month. Clicking opens it to the session flow with prompts:

- The Pitch: five-minute sell, covering what it's about, why you picked it, what mood it put you in
- The Deep Dive: a moment that stayed with you, a character you loved or hated, whether the ending earned it
- Cast Your Book: who plays each main character in the film adaptation
- The Jury Vote: three options with animated rubber stamp effects, Acquitted, Hung Jury, Dismissed
- The Worst Character Competition: nominate the most irritating character from your book, vote on whose is worse, running tally on the inside back cover of the journal

### Shelf 3: The Archive
The longest shelf. Every book ever read in the club lines up here, spines visible with title and reader name. Spine colour is subtly tinted by jury verdict: warm green for Acquitted, neutral cream for Hung Jury, cool grey for Dismissed. Scrolls horizontally. Clicking any book opens it with a page-turn animation. The cover page shows title, reader, and month; inside pages show the one-sentence review, five-emoji rating, jury verdict, and whether the other person went on to read it.

### Shelf 4: The Ripple List
A small corkboard tucked between two brass bookends on a shelf. Handwritten-style paper notes and torn pages are pinned to it, each one a ripple entry (a book, film, song, place, or idea sparked by a current read). Each note shows who added it and which book triggered it. A blank pin in the corner adds a new ripple.

### Shelf 5: The DNF Wall
A small shelf where books are lying face-down or tilted sideways, the visual language of abandonment. Each spine shows the title. Clicking opens a weathered page inside: who DNF'd it, when, and why. A small quarterly amnesty counter lives here, one DNF allowed per person per quarter, no guilt.

### The Wildcard Corner
A small section of the archive shelf where certain book spines have a gold star on them indicating a Wildcard month. A tucked card explains who picked for whom and the verdict that followed.

### The Mantelpiece: The Book Envelope
A small wooden box sits on the mantelpiece above the fireplace. At the close of each session, each person types their next pick into a locked field. Once both have submitted, the box glows amber. Clicking it together triggers the reveal animation: the box lid lifts slowly with a soft creak, confetti falls, and both picks are revealed simultaneously. Neither person can see the other's pick until the box is opened together.

### The Trophy Shelf: Annual Awards
A high shelf near the ceiling with small trophies, silk ribbons, and framed certificates, one set per year. Clicking a trophy opens that year's awards ceremony page. Categories displayed as framed certificates: Best Book, Most Surprising Pick, Most Regretted Read, Character We'd Want to Have Dinner With, The One That Still Haunts Us. Both people nominate, then vote. Results are saved permanently. The awards are called The Unreliables.

## ACTIVITY FEED
A reading lamp in the corner of the library glows softly when there is new activity: a shelf photo posted, an emoji review submitted, a book pairing logged, a ripple added. Clicking the lamp opens a slim library card drawer sliding out from the wall, a chronological feed of recent activity from both readers.

## PROFILES
The two leather armchairs in the library foreground are the profile pages. Clicking your chair shows your personal stats: total books read, jury verdicts given and received, DNF count, wildcard record, annual award wins, and your most-used emoji in reviews.

## AUDIO
All sounds are optional and toggled in the top corner. Ambient soundscape: crackling fire, soft rain, distant page turns. Specific sounds: door creak on entry, rubber stamp thud for jury verdicts, box lid creak for the envelope reveal, soft page turn for opening any book. Nothing autoplays except the door creak on login. All sounds are subtle and atmospheric.

## TECH REQUIREMENTS
- Two user profiles with simple PIN or password login, no full auth system needed, this is private
- All data persists via Firebase or equivalent simple backend
- Mobile-friendly: shelves scroll horizontally on mobile, book-opening works as tap and swipe
- Page-turn animation on every book open
- Jury verdict stamp is an animated rubber stamp coming down
- Book envelope reveal has its own dedicated cinematic moment
- Confetti on the envelope reveal

## BRANDING
- Name: Unreliable Narrators
- Tagline: two readers, two truths
- Logo: the library door with the gold engraved name above it
- The Slack channel tied to this is #unreliable-narrators
- Annual awards are called The Unreliables
- The library door sign reads UNRELIABLE NARRATORS in slightly crooked gold lettering, intentionally imperfect

---

## Later feedback

- **The door (Slack, on Karan's first landing page):** "the door needs to be huge, archaic, beautiful
  architecture, like walls of a disney palace." Reference image: `reference/door-reference.png`
  (carved double door under an ivy-covered stone arch, flanked by columns).
- **Focustown (WhatsApp, 4 Jun 2026):** "that's how our app should be like too — the library one."
  Private sessions for just the two of you; it looks great on an iPad. Screenshots in `reference/`.
- **Characters (Karan, 9 Dec 2026):** yes — little characters for both of you, visible to each other live.
