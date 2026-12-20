# RightReason

**Right answer. Wrong reason.** A free, open-source three-tier diagnostic for forces and motion that shows a teacher which students got the right answer for the wrong reason, and which idea is behind it.

Live: https://rightreason.musunsai.workers.dev

- Student check: https://rightreason.musunsai.workers.dev/check
- Demo teacher dashboard (simulated class): https://rightreason.musunsai.workers.dev/teacher?demo=1

## What it does

Each of the 8 questions has three steps:

1. **Answer**: pick an outcome.
2. **Reason**: pick the reason closest to your thinking. Every wrong reason is tagged with a forces-and-motion misconception documented in the research literature (wording ours) (impetus, heavier-falls-faster, bigger-object-pushes-harder, centrifugal force, and others).
3. **Confidence**: just guessing, not very sure, fairly sure, certain.

Answer, reason and confidence together put each response in one of seven groups: solid, fragile, hidden misconception, lucky guess, slip, misconception, gap. A reason the student writes in their own words goes into an eighth group, "own words": shown to the teacher, not scored, and left out of the reason-aware score. A normal quiz only sees right or wrong.

- **Students** get two scores (answer-only vs reason-aware), the ideas worth re-checking, and the better reason for each question.
- **Teachers** create a class, share a code, and get a dashboard: a plan for the next lesson (the two most-held ideas, each with a teaching move, and the question with the biggest gap between right answers and right reasons), a student-by-question heatmap, how often each idea was hidden behind a right answer, how many students chose the same idea on a second question too ("confirmed", for the four ideas that appear on two or more questions), the reasons students wrote in their own words, and a CSV download of every answer.

## Research basis

- Two-tier diagnostic items (answer + reason) come from Treagust (1988).
- Pairing an answer with a confidence rating to separate misconceptions from lack of knowledge comes from the Certainty of Response Index (Hasan, Bagayoko & Kelley, 1999). RightReason's four-level scale and its "fairly sure or certain" threshold are our own simplification, not the CRI's original scale.
- Three-tier tests (answer + reason + confidence) separate gaps in knowledge from misconceptions, which two-tier tests can overestimate (Peşman & Eryılmaz, 2010; Kaltakci Gurel, Eryılmaz & McDermott, 2015).
- The misconception tags follow Halloun & Hestenes (1985) and the Force Concept Inventory (Hestenes, Wells & Swackhamer, 1992).

## Checks (simulated data, not real students)

`node sim/run.mjs` is a pipeline check, not evidence about learning. It checks the item bank (one correct reason per item, a right-answer-wrong-reason option on every item, no length rank holding the correct reason on more than 2 of 8 items), all eight categories, the own-words score rule, input validation, and then runs 2,000 **synthetic** students with known misconceptions to see whether the scoring recovers what was put in. Because the model was built for that purpose, the numbers describe the code, not classrooms.

| Measure (simulated) | Result |
|---|---|
| Mean answer-only score | 60.7% |
| Mean reason-aware score | 37.1% |
| Right answers resting on a wrong reason | 38.8% |
| Misconception recall | 71.0% |
| Misconception precision | 91.5% |

It also prints how the confidence tier's benefit shrinks when students who guess feel as sure as students who hold an idea (with equal confidence, precision falls from 91.5% to 74.3%, against 73.0% with reason alone), and test-wise strategies: answers and reasons are shuffled for each student, so "always pick the first reason" matches the correct reason about 26% of the time, and always picking the longest, second longest, third longest or shortest reason each match it on 2 of 8 items. Last, it checks the second-question rule on the four ideas that appear more than once: precision 92.3% → 98.9%, recall 83.3% → 58.1%.

`node sim/server.mjs` runs the real Worker against Node's built-in SQLite in place of D1 and checks the API rules: class creation, wrong or missing teacher key (403), unknown class (404), malformed attempts (400), a repeated nickname in one class (409), the 400-response cap (409), and delete.

The demo dashboard uses 26 students from the same model and is labelled "Simulated data". With so few students its numbers differ from the 2,000-student run.

## Privacy

- No accounts. Students enter a nickname and are asked not to use a real name or email.
- Practice mode sends nothing.
- A class is protected by a teacher key that is shown once and stored on the server only as a SHA-256 hash (the teacher's own browser also keeps it, so the dashboard reopens).
- The teacher can delete the class and all its responses at any time.

## Limitations

- Confidence is self-reported, and self-assessment is an imperfect signal (Lindsey & Nagel, 2015). A single rating covering both answer and reason can blur the categories; a four-tier version (separate confidence for answer and reason) is the next step.
- 8 items cover one topic. The items have not been validated with real students yet.
- If no listed reason fits, a student can write their own (up to 200 characters). The teacher reads it, but it is not scored or grouped.
- One attempt per device per class is enforced only by the browser; the server rejects a repeated nickname in the same class.

## Run it yourself

Cloudflare Workers + D1 (free tier).

```sh
npx wrangler d1 create rightreason        # put the id in wrangler.jsonc
npx wrangler d1 execute rightreason --remote --file=schema.sql
npx wrangler deploy
node sim/run.mjs                          # item-bank checks + simulation
```

## License

MIT
