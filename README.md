# Smart Union Steward

Free portal where workers ask questions about their union contract and get answers that
point to the article, section, paragraph and page. Independent project: not affiliated
with any employer or union.

## How it works

1. **Analysis (offline).** Each agreement is read in full and turned into a *knowledge pack*:
   the contract split into citable sections, a plain-English summary and search words for
   each section, and notes on passages that contradict each other.
2. **Approval.** A pack is added to `lib/packs.js` only after the administrator approves it.
3. **Answering.** `lib/steward.js` asks a light Gemini model two small things: which sections
   apply, then the answer from those sections only. Article, section, paragraph and page are
   computed by the server from the quote the model copied, after checking the quote exists
   (`lib/text.js`). Quotes that are not in the contract are dropped.
4. **No key / model down.** The site falls back to keyword search over the analyst summaries.

## Adding a contract

```
data/contracts/<slug>/
  meta.json      employer, union, dates, suggested questions
  chunks.json    sections with page-anchored text (scripts/build_chunks.py)
  catalog.txt    id | title | summary | search words   (written during analysis)
  notes.json     contradictions found in the text
  pack.json      built by: python3 -I scripts/build_pack.py data/contracts/<slug>
```

Then import the pack in `lib/packs.js`.

## Run

```
npm install
npm test        # quote verification and search
npm run dev
```

Environment variables are listed in `.env.example`.
