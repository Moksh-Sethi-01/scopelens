# ScopeLens

Paste a vague client message and get a project brief you can check. Every item is marked confirmed, unclear, missing, not included or maybe later, with the client's own words beside it.

Built by **Team Solomancer** (Moksh Sethi, solo) for the CodeOfDuty Hackathon by We Code Coders, on the BriefReady problem statement.

## Try it in one minute

1. Open the site, choose **Freelancer** and pick the "Salon website" sample.
2. Press **Analyse request**. Click a highlighted phrase to find its item, or a quote to find its phrase.
3. Look at **Brief**, **Checklist** and **Questions**. The online shop is listed as not included, and booking stays out of the checklist until the client says how it should work.
4. Open **Client reply**, use the sample reply, and accept or hold each change.
5. Choose **Client** to see the other side: six questions, a working booking preview and reference templates. The result opens in the freelancer view.

## What works

**Freelancer:** paste one message; original and draft side by side; editable items; copyable brief, checklist and ranked questions; client replies shown as before and after; undo; print; save and open files; sorting by hand.

**Client:** six plain questions, up to two follow-ups, two booking options that really work, three reference templates or a link, line-by-line approval, and a file any freelancer can open.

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
| Source check, missing details, replies | `src/lib/verify.ts` |
| Reading "no", "maybe", vague words, dates | `src/lib/text.ts` |
| Gemini calls and prompts | `src/lib/gemini.ts` |
| Basic mode without AI | `src/lib/basic.ts` |
| Brief, checklist, question ranking | `src/lib/brief.ts` |
| Client questions to brief | `src/lib/client-flow.ts` |

**Stack:** Next.js 16, React 19, TypeScript, Zod, the Gemini API and plain CSS. No database and no accounts.

## Run it

Needs Node 20.9 or newer.

```bash
npm install
cp .env.example .env.local   # add your Gemini key, or leave it empty for basic mode
npm run dev                  # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm test` | 39 automated tests |
| `npm run check:gemini` | sends one sample to Gemini and prints the result |
| `npm run eval` | scores basic mode on the sample requests |
| `npm run eval -- gemini fresh` | scores Gemini on the newest set |

## Put it online

The live site runs on Vercel and redeploys on every push to `main`.

**Vercel:** import the GitHub repository, add `GEMINI_API_KEY` under Environment Variables, and deploy.
**AWS Amplify (not tested):** connect the repository, add `GEMINI_API_KEY` as a secret or variable that the running app can read, and deploy.

Then open `/api/health`. `"ai": true` means the key is set. Keep the key out of the repository.

## Test results so far

All requests are made up. Samples this small show direction, not proof. See `eval/first-run.txt`.

| Basic mode, first try on six requests it had never seen | |
|---|---|
| Details sorted correctly | 32 of 37 |
| Exclusions caught | 6 of 6 |
| Missing details reported | 14 of 15 |
| Excluded or "maybe" work in a checklist | 0 |

The mistakes were then fixed, so later scores on that set aren't a fair test. Gemini has not been scored yet.

## Known limits

- The AI and the rules can both misread a message. A person must check the brief.
- Basic mode understands English only, and handles long or unusual sentences less well.
- Booking is the only feature with a working preview.
- Work is saved in one browser. Moving it to another device needs the downloaded file.
- The request limit is per running server, so it is a guard against accidents, not attacks.

## Privacy

Messages go to this site's server and, when a key is set, to Google's Gemini. On the unpaid tier Google may use submitted text, so use made-up requests or remove private details. The app never logs client text.

## Credits and AI use

- ChatGPT and Claude were used to plan the project. Claude wrote much of the code in this repository, working from the Round 1 plan.
- [React Bits](https://reactbits.dev) by David Haz, under MIT + Commons Clause (licence in `src/components/reactbits`): FloatingLines on the home page, DotField behind the start pages, SpotlightCard for the example and the two entry cards, and GlareHover on the reference templates. Moving artwork is switched off for people who prefer less motion.
- Fonts: DM Sans and Inter, through Fontsource, under the SIL Open Font License.
