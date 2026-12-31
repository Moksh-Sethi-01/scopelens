# ScopeLens

Paste a vague client message and get a project brief you can check. Every item is marked confirmed, unclear, missing, not included or maybe later, with the client's own words beside it.

Built by **Team Solomancer** (Moksh Sethi, solo) for the CodeOfDuty Hackathon by We Code Coders, on the BriefReady problem statement.

## Try it in one minute

1. Open the site, choose **I'm a freelancer** and pick the "Salon website" sample.
2. Press **Find what they want**. Click a highlighted phrase to find its item, or a quote to find its phrase.
3. Look at **Brief**, **Checklist** and **Questions**. The online shop is listed as not included, and booking stays out of the checklist until the client says how it should work.
4. Open **Client reply**, use the sample reply, and accept or hold each change.
5. Choose **I'm a client** to see the other side. Type a business name and it appears on a real website. Pick a look, tap the parts you need and try booking both ways. The brief fills in beside it, and the result opens in the freelancer view.

## What works

**Freelancer:** paste one message; original and draft side by side; editable items; copyable brief, checklist and ranked questions; client replies shown as before and after; undo; print; save and open files; sorting by hand.

**Client:** a guided brief that shows each trade only its own templates and questions (a restaurant sees "Reserve a table" and "See the menu"). Every step needs an answer, and "I'm not sure" is an answer you choose rather than a blank. It has 72 real website templates, sorted by trade, that run live with the client's own business name, sections that appear and disappear as the client picks them, two booking options that really work, a budget slider, a calendar, line-by-line approval, and sharing by copy, WhatsApp or PDF. The PDF also carries the answers, so a freelancer can open it in ScopeLens.

## How it works

```mermaid
flowchart LR
  A[Client message] --> B[Server route]
  B --> C[Gemini suggests items and quotes]
  C --> D[Zod checks the shape]
  D --> E[Source check: do the words exist, and does the meaning agree?]
  B -. no key, timeout or error .-> F[Basic mode: fixed rules] --> E
  E --> G[Person reviews and approves]
  G --> H[Brief, checklist, questions]
  I[Client reply] --> B
```

The AI only suggests. Code decides what may enter the brief (`src/lib/verify.ts`):

- **The quote must exist.** If the words aren't in the message, the item is blocked and shown as blocked.
- **The meaning must agree.** "No online shop for now" contains "online shop". Code reads the words around each quote and moves the item to not included, maybe later or unclear when needed.
- **Nothing may be added.** A number or product name the client didn't write is removed.
- **Vague words and gaps are found by code**, so they are reported even if the AI misses them.
- **Sentences nothing covers are listed**, so nothing disappears silently.
- **Replies change nothing until accepted.** "Done when" checks must be the client's own words.

| Part | Where |
|---|---|
| Questions that fit the client's business | `src/lib/trade.ts` |
| Source check, missing details, replies | `src/lib/verify.ts` |
| Reading "no", "maybe", vague words, dates | `src/lib/text.ts` |
| Gemini calls and prompts | `src/lib/gemini.ts` |
| Basic mode without AI | `src/lib/basic.ts` |
| Brief, checklist, question ranking | `src/lib/brief.ts` |
| Client answers to brief, and what each step still needs | `src/lib/client-flow.ts` |
| The brief as a PDF, made in the browser | `src/lib/pdf.ts` |
| Live template preview | `src/components/SitePreview.tsx`, `scripts/template-bridge.js` |

### Live templates

Each template is its author's original page plus one small script (`scripts/template-bridge.js`). It runs in a sandboxed frame with its own security policy, so it can't read the brief, send data or be framed by another site. The two sides only pass short messages: the business name, which sections to keep, and where to scroll. `scripts/import-templates.mjs` rebuilds the folder from the original repositories. A chosen template is recorded as a style guide and never adds a feature to the brief.

**Stack:** Next.js 16, React 19, TypeScript, Zod, Motion, the Gemini API and plain CSS. No database and no accounts.

## Run it

Needs Node 20.9 or newer.

```bash
npm install
cp .env.example .env.local   # add your Gemini key, or leave it empty for basic mode
npm run dev                  # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm test` | 59 automated tests |
| `npm run check:gemini` | sends one sample to Gemini and prints the result |
| `npm run eval` | scores basic mode on the sample requests |
| `npm run eval -- gemini fresh` | scores Gemini on the newest set |

## Put it online

The live site runs on Vercel and redeploys on every push to `main`.

**Vercel:** import the GitHub repository, add `GEMINI_API_KEY` under Environment Variables, and deploy.
**AWS Amplify (not tested):** connect the repository, add `GEMINI_API_KEY` as a secret or variable that the running app can read, and deploy.

Then open `/api/health`. `"ai": true` means the key is set. Keep the key out of the repository.

## Test results so far

All requests are made up. Samples this small show direction, not proof. Each column is a different set of six requests, scored once, so the columns can't be compared directly. See `eval/gemini-run.txt` and `eval/first-run.txt`.

| | Gemini, on the live site | Basic mode |
|---|---|---|
| Details sorted correctly | 32 of 34 | 32 of 37 |
| Exclusions caught | 6 of 6 | 6 of 6 |
| Vague or open wishes flagged | 7 of 8 | 7 of 8 |
| Missing details reported | 12 of 12 | 14 of 15 |
| Excluded or "maybe" work confirmed | 0 | 0 |

Writing questions for each kind of business was added after these runs. The mistakes were then fixed, so later scores on those sets aren't a fair test. In live tests Gemini answered in about 4 seconds. When Google is overloaded, ScopeLens retries and then falls back to basic mode.

## Known limits

- The AI and the rules can both misread a message. A person must check the brief.
- Basic mode understands English only, and handles long or unusual sentences less well.
- Booking is the only feature with a working preview.
- The templates' own words, prices and photos are examples, and are in English. A reference link the client pastes is recorded but can't be previewed.
- Work is saved in one browser. Moving it to another device needs the client's PDF or a saved work file.
- The request limit is per running server, so it is a guard against accidents, not attacks.

## Privacy

Messages go to this site's server and, when a key is set, to Google's Gemini. On the unpaid tier Google may use submitted text, so use made-up requests or remove private details. The app never logs client text. On the client side, answers stay in the browser, except a short summary without the business name, sent once to suggest up to two follow-up questions. Template previews load photos from Unsplash and fonts from Google.

## Credits and AI use

- ChatGPT and Claude were used to plan the project. Claude wrote much of the code in this repository, working from the Round 1 plan.
- Website templates by [8B](https://8b.com), MIT licence. Each folder in `public/templates` keeps its licence and the author's notice and footer credit. Photos are from Unsplash, listed in `public/templates/CREDITS.md`.
- [React Bits](https://reactbits.dev) by David Haz, under MIT + Commons Clause (licence in `src/components/reactbits`): SideRays behind every page, DriftWall on the home page, ElasticSlider for the budget, ClickSpark in the client steps, GlareHover on the templates and SpotlightCard on the three checks. The default icons were removed from ElasticSlider.
- Icons: Lucide (ISC). Font: Geist, under the SIL Open Font License (licence in `public/fonts`).
- PDFs are made with pdf-lib and fontkit (MIT).
