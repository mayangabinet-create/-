# AI Learning Path

Two files — `index.html` (markup + styles) and `app.js` — plus a `fonts/` folder,
with no build step and no framework. Sign in, name your course, upload a
PDF (or paste text), and the app turns it into a Duolingo-style learning path: 4-15
concepts, as many as the document is worth, extracted and ordered by prerequisite, each opening a multi-step interactive
lesson grounded in your own document. Courses can be renamed any time, from the card
in your library or by tapping the title above the path.

## Quick start

- **Live:** open this repo's GitHub Pages URL (Settings → Pages, once enabled) and
  sign up with an email + password.
- **Locally:** open `index.html` directly in a browser (double-click, or `file://`
  works fine) — it talks to the same hosted backend either way.

There's no API key to paste in. Every account gets a 3-day free trial automatically;
subscribing after that goes through Grow's hosted checkout (see *Payments*, below,
for what's wired up and the setup steps still needed on a live project).

## What a lesson contains

A warm-up from an earlier lesson → hook → prediction → concept cards, with the first
questions of the quiz set among them → worked example → guided practice → the rest of
the quiz → a capstone challenge → summary → a memory check, where the learner writes
the idea in their own words and the model responds → and, if anything went wrong along
the way, a second look at it.

Every lesson is grounded in the source document: the relevant passage is retrieved via
TF-IDF and sent to the model with strict rules that facts and quiz questions must come
from that passage, not general knowledge.

**The lesson opens on something you already learned.** One question, drawn from the
quiz of an earlier lesson in the same course — the one furthest past its review date,
because the material closest to being forgotten is the material worth a question. It
costs nothing: that question was written, paid for and cached when that lesson was
built. It is not marked and it cannot lower a score. Getting it wrong pulls that lesson's review forward to tomorrow but leaves its SM-2 ease alone —
one question under no pressure is evidence that something is shaky, not a review
session, and it should not be able to undo weeks of correctly earned interval. The
course could always test what you learned last week; it kept it behind a banner and a
tab of its own, which is a place you go when you have decided to revise. Almost nobody
decides to revise.

**A card is a figure with a sentence, not a paragraph.** A heading, a diagram, and one
sentence under twenty words that says what to see in it; the learner's own document is one
tap away under *From your document*. The prompt asks for a figure on every card, and no
two of the same type in a lesson. The screen around it carries only a close button, a
progress bar and the question button, and the way forward is always the same full-width
button at the bottom.

**The cards are broken up by the questions about them.** Three or four explanation
cards in a row was the one place a lesson still read like a page rather than something
you do: Continue, Continue, Continue, and only then any question about whether it
landed. Half the quiz, rounded down, now comes up among the cards — one question after
each of the first cards, never after the last one — and the rest stays where it was.
The closing run has to remain long enough to be a quiz: the point is to break up the
cards, not to abolish the part that tests the lesson as a whole. `buildLessonSteps()`
is a pure function of the lesson for exactly this reason, and `tests/lesson-flow.js`
pins the order it produces.

**A wrong answer is answered, not scored.** Distractors are written as mistakes a real
learner makes, so the model is now asked to say what each one means: `whyWrong` carries
one line per option, and the learner is shown the line for the option they actually
picked. "You added the two legs — the theorem adds their squares" is a different thing
from "Not quite". That line is also the whole of the retry banner, because at that
moment naming the mistake is the only help that does not hand over the answer — and it
travels with its option when the list is reshuffled for a second look, since a reason
left behind explains whichever option landed in that slot.

The banner used to fall back to whatever the grader had written when a question had no
hint, which for a numeric or an ordering question is the answer itself, printed above a
*Try again* button. It doesn't any more.

**There are no hearts.** There were five in the topbar, and they were the wrong idea in
this app: a course built from your own document is not a game you can lose, and a row
of hearts draining on a first encounter with an idea teaches nothing except that
guessing is expensive. What a mistake costs is a second attempt at the question, an
explanation of what went wrong, and one more look at it before the lesson ends. The
score and the XP stay — they are earned at the end, not deducted along the way.

**A wrong answer comes back before the lesson ends.** The old ending was: get it wrong,
read why, walk on, finish, see 60%. The number was the only consequence, and a number is
not a second chance to understand. Now up to three missed questions are asked once more
before the complete screen, options reordered so the second try tests the idea rather
than the memory of which button turned green. They are explicitly unmarked — the score
was earned already. It is a chance to get it right, not a resit.

**The lesson knows how you have been doing.** Every lesson in a course used to be
pitched identically no matter what happened in the previous nine: someone averaging
100% got the same gentleness as someone averaging 45%. One line in the prompt now says
which of those is true, and asks for harder questions or smaller steps accordingly. It
speaks only above 90% or below 60% — in the middle "keep doing what you are doing" is
not an instruction — and only once two lessons are done, because one score is a mood
rather than a level. No extra call, no second model, one sentence in a prompt that was
being sent anyway.

## The lesson toolkit

The model never draws and never computes. It returns a structured spec — *this is a
right triangle with these side lengths*, *this quantity depends on that one*, *this word
breaks into these letters* — and the app renders it. That split is the whole design:
drawing is deterministic, costs no tokens and no second API call, and the arithmetic on
screen is the app's, so a lesson cannot teach a sum the model got wrong. A spec the app
cannot draw is dropped rather than shown broken.

**Eighteen figure types.** `flow` and `cycle` for sequences, one-way and repeating.
`compare` and `venn` for two things set against each other. `hierarchy` for a whole and
its parts. `timeline` for events. `table` and `grid` for structured facts, the grid able
to highlight cells. `bar`, `pie` and `plot` for magnitudes, proportions and one quantity
against another. `numberline` for thresholds and ranges. `shape` for geometry —
triangles, right triangles, squares, rectangles, circles and regular polygons, with
named sides, angles and vertices. `formula` for a rule with every symbol explained, and
`equation` for a derivation worked line by line. `gematria` for Hebrew letters as
numbers. And three the learner touches: `reveal` (cards uncovered by tapping), `slider`
(drag a value and watch what depends on it recompute), and any `shape` used as the
target of a hotspot question.

**Geometry is drawn from its own measurements.** Give `shape` the lengths 3, 4 and 5 and
it draws a 3-4-5 triangle: the right angle is a right angle on screen, marked with the
square that says so, and the longest side really is the longest. Lengths that cannot
close into a triangle are refused and the figure falls back to a generic one of the
right family, because a bent picture teaches worse than an unscaled one.

**Gematria is computed, not quoted.** The letter values are a fixed table, so the app
adds them up — in any of the four reckonings (הכרחי, גדול, סידורי, קטן) — and the
learner can type their own word into the same widget. The model supplies the words and
what the source says about them; it never supplies a total.

**The slider evaluates real formulas, safely.** `eval` on model output is a
code-execution hole, so the app parses a fixed grammar instead: numbers, variables,
`+ - * / % ^`, parentheses and a closed list of functions. Anything outside it fails,
and a slider whose formulas do not evaluate is not shown as a slider at all.

**Nine question types.** choice, true/false, ordering, categorizing, fill-the-blank,
matching, find-the-mistake — plus two new ones. `numeric` is a typed answer graded
against a tolerance, for anything the learner is meant to *work out*: four options give a
calculation away. `hotspot` is answered by tapping a part of a figure — *tap the
hypotenuse* — and any question type may carry a figure it asks about.

A real generated lesson (factoring quadratics, pulled from the live database while
chasing a report that math lessons felt "off") turned up two concrete ways a `mistake`
question and an explanation can go wrong even when every card and every other question in
the same lesson is correct. One option read as three alternative phrasings joined by "or",
with one of them literally labelled `(error)` inside its own text — which both gives the
answer away and buries the one that is actually wrong under two that are actually right.
Separately, a `numeric` explanation asserted a sign relationship — "the sum is the
coefficient with the sign flipped" — that was the opposite of the arithmetic it had just
shown. Neither is a rendering bug; both are the model writing something that sounds like a
rule instead of checking the one it already worked out. The `mistake` spec's own example
no longer models a self-labelled option (`"FALSE one"` written as if it were a template
variable was exactly the pattern being copied), Principles now says explanations must
match the arithmetic already shown rather than a rule that merely sounds right, and every
explanation, `whyWrong` line and hint is asked to stay one short sentence — read on a phone
mid-lesson, not a footnote. `tests/lesson-visuals.js` still measures the widest prompt
against `TEMPLATE_ALLOWANCE`, which is why this stayed a few sentences rather than a
paragraph: 709 characters of margin was traded for wording that is enforceable, not just
longer.

**The prompt writes itself.** `VISUALS` and `QUESTION_TYPES` in `app.js` are the single
source of truth: each entry holds what the model is shown (`use` and `spec`), what a spec
must survive to be drawn (`check`), and the renderer (`draw`). The catalogue in the
lesson prompt is generated from those entries, so the model can never be offered a type
the app cannot draw, and adding a type is one entry. The course plan also labels every
concept with a `kind` — geometry, quantity, process, timeline, comparison,
classification, definition, text — and the lesson prompt turns that label into a
concrete instruction about what tends to teach that kind well, instead of leaving the
model to choose from eighteen types unguided.

## Templates: the model chooses, the app builds

Above the eighteen primitives sits a library of ready-made figures. Rather than
specifying a diagram, the model names one and fills in the blanks:

```json
{ "template": "right-triangle", "params": { "a": 6, "b": 8, "unit": "cm" } }
```

and the app computes the hypotenuse, draws the triangle at those measurements, marks the
right angle and writes out `6² + 8² = 100, c = 10`. The division of labour is the point:
**the model knows what the lesson is about, the app knows what is true.** Every number
inside a template — the hypotenuse, the roots of a quadratic, the interest after ten
years, the rows of a truth table, the trace of a binary search — is computed here, in
JavaScript, from the parameters. The model is asked for the figures the source material
uses and explicitly not for the results.

Thirty-five templates, shelved by subject:

| | |
|---|---|
| 🧮 **math** | right triangle · any triangle from three sides · rectangle · circle · regular polygon angles · solving ax+b=c step by step · quadratic with roots and vertex · straight line · fractions and shares · set operations · two-dice outcomes · percentage change |
| ⚛️ **physics** | Ohm's law as a slider · resistors in series or parallel · motion under acceleration · projectile arc · waves · pendulum period · half-life decay |
| 💻 **cs** | binary place values · a binary search traced over a real list · growth rates compared · truth tables |
| 🧠 **logic** | truth tables from an expression (and/or/not/xor/implies/iff, parsed and evaluated) · set operations |
| 📊 **data** | mean, median, range and standard deviation · histograms binned from raw values · the normal curve with its 68/95 bands · dice distributions |
| 💰 **finance** | compound vs simple interest, plotted and draggable · loan payments and total interest · percentage change |
| 🌱 **science** | Punnett square (genotype and phenotype ratios from a cross) · pH from H⁺ concentration · exponential population growth · energy transfer up a food chain (the 10% rule) · density as a slider · half-life, shared with physics |
| 📚 **other** | events sorted into their true chronological order with the span and gaps computed · several figures ranked and scaled correctly · mean/median/range/spread, shared with data · percentage change, shared with finance and math |

A template may return several figures — the triangle *and* the working, the curve *and*
the bands — which arrive as one grouped exhibit.

**Science was one template deep until it wasn't.** Every other subject a real upload is
likely to be — a chapter of biology, a page of chemistry, an ecology unit — landed in the
`science` domain and got `half-life`, borrowed from physics, and nothing else: the
primitives were still there, but nothing computed for them the way `quadratic` computes
for algebra. `punnett-square` runs an actual cross (two parents in, the 2×2 grid and the
genotype/phenotype ratio out — not stated, tallied from the four cells) and refuses a
cross between two different genes rather than guess at one. `ph-scale` takes a hydrogen-ion
concentration and computes the pH itself, `-log10(c)`, and where it falls on the acid-base
line. `population-growth` and `energy-pyramid` are exponentials computed the same way
`half-life` and `compound-interest` already are, just growing instead of decaying, and
losing 90% a level instead of gaining a rate. `density` is a slider in the same family as
`ohms-law` — drag the volume, watch mass ÷ volume recompute live.

**`other` went from zero templates to four, on purpose and without a subject.**
It used to be offered nothing at all — the one deliberate exception to "every domain
gets a shelf" — and the reason given was that a finite set of templates cannot cover
an unbounded domain: there is no closed vocabulary for "history and law and literature
and medicine and business" the way there is for algebra. That reasoning was right about
narrow, subject-shaped templates and wrong about domain-general ones. A body count, a
vote share, a print run, a population, a box-office gross: `other` is full of concepts
that turn on a handful of numbers, and the arithmetic that describes them doesn't know
or care which subject they came from. `chronology` takes a list of dated events — in
whatever order the model happened to write them — and returns them in their true
chronological order, with the span and the smallest and largest gaps computed, not
estimated; a course would otherwise trust the model to both order and space events
correctly, which is exactly the kind of arithmetic this whole layer exists to take off
its hands. `ranked-comparison` takes a list of labelled figures and returns them sorted
largest to smallest, drawn to true relative scale — deadliest battles, longest-reigning
monarchs, best-selling novels, whatever the concept needs ranked. `summary-stats` and
`percent-change` were already exactly this general underneath their finance- and
data-flavoured wording, so they simply gained `other` as a third and fourth domain
rather than being rewritten.

Three properties make the layer safe to grow. Templates compose the primitives, so a new
one needs no new renderer. Every parameter is coerced, defaulted and clamped, so junk
from the model becomes a sensible figure rather than an exception — a template that
genuinely cannot build (three lengths that will not close into a triangle) returns
nothing at all, and the lesson goes on without it. And a lesson stores the *expanded*
spec rather than the template call, so a cached lesson keeps working after its template
changes or is withdrawn.

Only the concept's own subject reaches the prompt. That is what keeps a library this
size affordable to offer — and it is why the model picks well: a dozen candidates that
all fit, not thirty-five that mostly don't. A concept whose domain is `other` — history,
law, literature, medicine, business, philosophy — reaches only the four templates above
that assume no subject; the thirty-one that assume algebra, circuits or a genetic cross
stay off its shelf exactly as they always did.

`tests/lesson-visuals.js` covers all of it — the geometry, the evaluator's refusal to run
anything but arithmetic, the gematria tables, every template built from its defaults and
then from deliberate junk, the arithmetic each one computes, and the size of the prompt
itself. Like the pipeline tests it needs nothing but `node`.

One constraint worth knowing before adding to either catalogue: the lesson prompt and the
retrieved passage share one content block, and `ai-proxy` clamps that block to
`excerptChars + TEMPLATE_ALLOWANCE` — a prompt that overruns is truncated from the tail,
which is where its own JSON schema lives. The widest prompt (a maths concept, whose shelf
is the largest) is currently about 14,000 of the 14,500 characters allowed (with the longest `WHO THIS IS FOR` line in it), and the test
fails if an addition leaves under 500 spare. Raising the ceiling means raising
`TEMPLATE_ALLOWANCE` in `policy.mjs` and redeploying the Edge Function — which is what
was done when the calibration line was added and the margin fell to 350. It is a ceiling,
not a payload: nothing is sent because the room exists.

The prompt-size test measures the widest prompt *with* that line in it, and with the
longer of its two wordings, because that is the prompt a real learner gets.

## Reading the PDF

A PDF page is not text — it is a bag of positioned glyph runs — so how the file is read
decides everything the model can know about it. Three steps, and a fourth for the
pages that have no glyph runs at all.

**Extraction.** Every page is read (the reader used to stop at page 20). Runs are grouped
into lines by baseline, ordered by position, and joined using the gap between them so
words are neither glued together nor split apart. Hebrew and Arabic lines are read
right-to-left: PDF.js emits runs in *visual* order, which for RTL is backwards, and a
line only splits into multiple runs when a digit or a Latin word interrupts it — so it is
exactly the numbered headings (`פרק 2: המיטוכונדריה`) that come out inside out if this is
ignored. Lines then become paragraphs, using vertical gaps, line width and type size —
a heading is set larger than body text, which separates it far more reliably than spacing
does. Words hyphenated across a line-wrap are rejoined. Running heads and page-number
footers are detected by repetition across pages and dropped, with headings exempt from
the digit-insensitive form of that match, since "Chapter 1", "Chapter 2" and "Chapter 3"
otherwise look like one line repeating and the whole outline gets deleted.

**Reading a scan.** A photographed chapter, a departmental scan, a summary somebody's
phone turned into a PDF: the words are part of the picture and the file has no text
layer at all. That is not an edge case for this app's material — it is most of what an
Israeli student actually has — and until recently it was the one upload refused
outright, with a message pointing at a Python tool nobody was going to run.

Now the reader notices. Under `SCAN_CHARS_PER_PAGE` (80) characters per page there is
no text layer worth having, and rather than fail, the upload box says so and offers to
read the pages as images: **Tesseract**, in the browser, in Hebrew and English at once
(`OCR_LANGS = 'heb+eng'`). Nothing is downloaded until a scan actually arrives — the
WASM core and the language models are megabytes, and the great majority of uploads
never need them — and the browser keeps the language data in IndexedDB afterwards, so
the second scan pays only for the core.

It is offered rather than done, because OCR is seconds per page of the learner's own
battery and the dialog is the only honest place to say so. The ceiling is
`MAX_OCR_PAGES` (40), which is a chapter or a lecture's slides; a scanned 300-page book
is still a job for `tools/pdf_prep`, and the dialog says which case it is looking at
before anything starts.

What comes back joins the pipeline above rather than bypassing it. Tesseract's blocks →
paragraphs → lines are flattened to the same `{ text, y, height }` lines the text layer
produces, so furniture removal, paragraph reconstruction, the digest and TF-IDF all work
on a scan exactly as they do on a born-digital PDF. Two things differ, and both are in
`ocrLinesToLines`: Tesseract's y grows downward where PDF's grows upward, so the sign is
flipped — get that wrong and every page comes out bottom-up, with each heading beneath
the text it introduces. And a Hebrew line needs **no** reordering here, unlike the text
layer: Tesseract knows which script it read and returns the line in reading order
already, so the reversal that fixes `פרק 2: המיטוכונדריה` above would break it here.
Lines Tesseract scores below `OCR_MIN_CONFIDENCE` are dropped — that is not weak text,
it is the scanner's noise read as letters, and it costs twice, once in the digest and
again in TF-IDF, where a nonsense token is rare and therefore scores well.

Whichever read found more text is the one kept, so a bad OCR run cannot leave an upload
worse off than not running it would have.

This is the one part of the pipeline whose failures are all in the browser — a worker, a
WASM core, and a CSP strict enough to refuse any of it silently — so it is covered
there: `tests/playwright/scanned-pdf.test.mjs` builds a PDF containing nothing but a
JPEG of Hebrew text, with no font object and no text operator in the file, and asserts
the sentences come back out of it with the network cut off. A CSP missing
`'wasm-unsafe-eval'` fails exactly there and nowhere else.

**Condensing.** The planning call cannot hold a textbook, so it gets a digest rather than
the first N characters. Taking the first N is the worst available choice: the opening
pages of a book are the title page, the copyright notice and the table of contents, and a
course built from them lists the chapters instead of teaching them.

The digest is built from the document's **outline**. A document prepared by
`tools/pdf_prep` arrives with one already settled, page numbers and all (see *Preparing a
PDF* below). Otherwise the headings are recovered from the stored text — by keyword
(`Chapter 4`, `פרק ב`, `Part One`), by decimal numbering (`3.2`), by Markdown marker
(`## …`), and by shape — and turned into a tree, each part carrying the share of the
document it occupies. That tree is printed whole, and the body budget is then spent *per part*: one
passage from every part before any part gets a second, then depth in proportion to size,
then whatever is left to the parts still unquoted. Every passage is labelled with the part
it came from, so the planner is choosing concepts against the shape of the book rather
than against whichever paragraphs happened to score well.

What that buys, measured on synthetic books at Basic's 5,000-character budget: on a
lopsided one — a sixty-passage chapter followed by nine short ones — the old position-based
sampler quoted 9 of 10 chapters and this quotes all 10; on an eighty-chapter book, where
no sampler can quote more than a fraction, it names all 80 rather than 50, because a
chapter the planner never hears of cannot be taught and a line of outline is the cheapest
way to hear of one. A document with no headings — pasted text, a paper that is one wall of
prose — falls back to the old sampling by position, which is all such a document supports.

The digest is also a prompt-cache prefix, so it must come out identical every time it is
rebuilt from the same stored text. That is why the outline is derived from the text rather
than from the font sizes the extractor saw: `source_text` is a string in the database, and
a structure that could not be rebuilt from it would cost every course full price on its
second lesson.

**Retrieval.** TF-IDF over the stored document, per lesson, with the budget from the
account's tier — and now narrowed by the plan. Each concept records the outline heading it
came from, and retrieval searches that section first, falling back to the whole document
when the heading does not match or the section is too thin. Told the chapter, retrieval no
longer has to distinguish the chapter that *teaches* a term from the four that mention it.
Text that fits the budget whole (the concept's section, or the whole document) is sent
whole rather than cut down to its best-scoring chunks.

Hebrew glues prepositions, articles and conjunctions onto the front of a word, so
"הפירוק" and "פירוק" used to be two different terms and a concept named bare never met
the passage that taught it. `retrievalTokens()` counts every Hebrew word also as itself
with one and two of ו/ה/ב/ל/מ/ש/כ taken off the front, on both the query and the
document. The digest's density score keeps plain `tokenize()`.

`tests/pdf-pipeline.js` covers all of this and needs nothing but `node`.

Courses are multi-language: the app writes in whatever language the source material is
in, and the UI adapts direction (RTL) for Hebrew/Arabic content while the chrome itself
stays English.

## Worksheet mode

The default course-planning prompt asks the model to synthesize *topics* from the
material (`lessonCountFor()` sets how many: one per 70 words, from 4 up to the plan's
limit), in a logical teaching order — the right question for a chapter, the wrong one
for a worksheet. A page of homework has no topics to extract, it has exercises, and
asking a topic-synthesizer to plan it produces exactly what a topic-synthesizer should
produce: some exercises merged into one "concept", others dropped, the rest reordered by
what reads as pedagogically sensible rather than kept in the order they were assigned.

The upload screen's **"This is a worksheet"** toggle switches to a different prompt
instead of asking the same one to behave differently. `buildWorksheetPlanPrompt()`
tells the model to list every exercise, in the order it appears, none merged, none
skipped, none invented — and if the material numbers them, to keep that numbering in the
name. There is no number in it, on purpose: the count is whatever the worksheet actually
contains. The server does not overwrite that count to the tier's fixed number the way it
does for a normal course (`shouldFixCourseSize` in `policy.mjs` — the one place `task`
changes what a call is allowed to do rather than just what it is billed as). What still
bounds the cost is the same monthly lesson quota every course draws from: a 20-exercise
worksheet just spends more of that one shared budget, the way two smaller courses would.

Past that one prompt, nothing else changes. An exercise becomes a `concept` exactly like
a topic does — `description` holds the exercise itself rather than a summary of it, so
the lesson written from it teaches that literal problem — and flows through the same
lesson generation, grounding, spaced repetition and path rendering as any other course.

The suitability gate is the other thing that has to change, not just the prompt. A terse
worksheet ("1. Solve for x: 2x + 5 = 13") is nearly all digits and symbols with no real
sentence in it, and `assessMaterial()`'s prose-shape checks — mostly-numbers, not-prose —
exist precisely to catch text shaped like that. Refusing a worksheet for not reading like
a chapter would defeat the mode before it starts, so this toggle runs
`assessWorksheetMaterial()` instead: the same floor against an empty paste and the same
guard against a repeated line, without the checks that assume narrative prose.

`tests/onboarding.js` covers both — the prompt (no count, the no-skip/no-merge/no-invent
rules, the same JSON shape and language rule the topic prompt ends in) and the gate (a
worksheet that `assessMaterial` would refuse, refused by neither `assessWorksheetMaterial`
nor whatever floor keeps out an empty or repeated paste).

## The four tabs

Every tab is a full screen, routed through one `setScreen()` call so nothing is
ever left showing underneath something else.

- **Home** — the upload/paste screen, or the learning path once a course is open.
  The upload box comes first; course name, level, exam type and the worksheet
  switch all have a default and wait under *Options*. Below them a link opens a
  hand-written demo lesson: the real step engine, zero AI cost, nothing saved.
- **Courses** — your library. The count shows both limits that exist: how many
  courses you may keep, and how many you may build this month.
- **Review** — what's due across *every* course, not just the open one, with the
  next review date when nothing is due and an early-practice run that deliberately
  leaves the schedule alone.
- **Account** — email, plan and trial status, this month's course/lesson quota as
  meters, learning stats, AI spend, the subjects picked during the first run,
  the theme, password reset, sign out, delete everything. Every settings row that
  acts on tap carries a trailing chevron; the one destructive row doesn't, so
  danger reads differently from routine at a glance.

Each screen's empty state carries the button that resolves it: no courses yet ends
in "Create a course", signed out ends in "Sign in".

On a phone the tabs are a bottom bar; from 900px up the same four buttons become a
left rail, so a wide window buys content width instead of stretching a phone layout
across it.

## The first run

What a new account used to get, one second after signing up, was the upload box: a
file picker, a paste tab, and no answer to the only question anyone actually has at
that moment — *what is this going to do with my document, and why should I hand one
over*. The answer costs six screens and is said once.

**What the app does**, one promise per screen rather than a feature list read top to
bottom in one glance: it teaches your material and not a syllabus, then its lessons
are done rather than read, then it brings things back before you forget them. Each is a
title, one line and a picture, with the same Continue button the questions after it
use: `ONBOARDING_VALUES` is the list, `VALUE_STEPS` turns it into one step per entry.
Then **what are you
learning for** — an exam, work, curiosity, teaching someone else — and **what are
you interested in**, a grid of seven subjects, as many as you like.

The last screen is the point of the other three. Instead of an empty upload box it
offers **a course to start on**: a short piece of real material in a subject just
picked, which becomes a course through exactly the same pipeline an upload goes
through — planned, written, cached, counted against the month's quota like any other,
and theirs to rename or delete. Six of them ship in `app.js`, one per interest, and
`tests/onboarding.js` runs every one through `assessMaterial()`, the same gate an
upload passes: a starter the app refuses would greet a new account with "this doesn't
read like study material" about a document the app wrote itself. "Upload my own
instead" is on the same screen, and Skip is in the top bar throughout.

**Or any subject at all.** Six starters cannot cover what someone actually wants, so
the same screen takes a typed subject — *Roman roads*, *options trading*, *sourdough* —
and writes the material for it: 450-600 words of plain prose from one cheap call, which
then goes through the identical pipeline, suitability gate included. Six hundred words
rather than the nine hundred that would read better, because the Edge Function caps
anything below the course threshold at 1000 output tokens, and what does arrive is
trimmed back to its last full stop — material that stops mid-sentence is material the
lessons would then be built from. A typed subject and a chosen card are alternatives:
typing clears the card, and the card clears the box.

**The example lesson is offered from inside it.** The first screen claims lessons are
something you do rather than read; the demo lesson (see *The four tabs*) is that claim,
checkable in two minutes at no cost. Taking it up closes the intro without finishing it,
runs the demo through the real step engine, and reopens the intro on the step it left —
so the proof does not cost the setup.

Both answers are stored, shown back on the Account screen under *What you're interested
in*, and editable there. That row is only ever about interests, so tapping it no longer
reopens the whole four-screen tour to change one answer — `startOnboarding` takes a
`steps` list now, and Account passes `['interests']`: one screen, no step bar (nothing to
show progress through), and a footer button that says *Save* rather than *Continue*,
since pressing it saves and returns rather than promising a screen that isn't coming.
`onboardingNext` finishes on whichever step is last in that list instead of assuming it
is always `starter` — a replay changes the answers without rewriting the date the account
finished its first run, and never funnels someone editing a preference into building a
course they didn't ask for.

**Picking a subject used to just toggle a highlight.** Nothing on screen connected the
tap to the thing the lede already claimed it did — "it decides which course we offer
you" — until the last screen, three taps later. The interests grid now previews the
actual consequence live, off the same `starterPicks()` the last screen itself calls: pick
"Maths & logic" and a card reading *You'll be offered: Right triangles and Pythagoras*
appears immediately, in the same green the rest of the app reserves for its own primary
action. It is not a separate guess at what the last screen will show; it is one call to
the real function, early.

It is also single-select now, not multi — a screenshot from testing showed five tiles
highlighted blue at once after five taps, each earlier pick still lit because the handler
had always pushed onto an array rather than replacing it. `starterPicks()` was written to
offer one starter per interest anyway, so a multi-pick never bought a better offer, only a
screen that looked like several things were chosen when only the preview above ever acted
on one. Picking a tile now replaces `interests` outright — `[id]`, not `push(id)` — and
tapping the same tile again clears it, the same shape a single-answer question elsewhere
in the wizard already has. `startOnboarding` keeps only the first interest an account had
stored under the old multi-select behaviour, so reopening this screen from Account never
reproduces the five-tiles screenshot from whatever was saved before this changed.

**The three "what the app does" screens used to be a small flat icon over a lot of empty
space.** Each now carries a `visual` — the same spec shape a lesson's own cards use,
drawn by the same `renderVisual()` that already renders them there: a `flow` for document
→ concepts → order, a `compare` for reading against doing, a `timeline` for the review
schedule. No illustration asset was added and none of the app's constraints changed — the
diagram a real lesson would draw for exactly this kind of claim *is* the illustration,
reusing a renderer that already has to stay correct, cache-free and dependency-free for
lessons regardless.

**Once** is the part with the failure modes, so it is where the tests are. The flag
lives in `user_stats.onboarding` — on the account, not the browser — with localStorage
in front of it as a cache, which is what stops the intro flashing up over a screen it
is about to hand back on a slow connection. An account that already has courses is not
a new account: it gets the flag written silently rather than a tour of an app it has
been using for a month. A read that fails, including the column not being deployed
yet, leaves the cache in charge rather than replaying the intro at someone who has
already been through it — so the client and its migration can be deployed in either
order.

## Design system

Everything visual is defined once, in the token block at the top of `index.html`'s
`<style>`. Below that block nothing hard-codes a colour, a radius, a spacing value
or a duration — if a literal would appear twice, it becomes a token instead.

- **Colour.** Six hues, each with a job, and nothing decorative. Green is the
  product: progress, and the primary action. Blue explains — diagrams, links, the
  focus ring. Gold marks the one node on the path you are meant to tap next. Amber
  warns and marks a review as due. Red destroys or fails. Violet is the second
  side of a comparison, next to blue. Every
  `--*-text` value clears 4.5:1 on the surface it is paired with, and every fill
  clears 4.5:1 under white label text.
- **Dark theme** is the same token names with a second set of values, switched by
  either `prefers-color-scheme` or an explicit choice in Account → Appearance
  (stored in `localStorage`, cycling system → light → dark). An inline script at
  the very top of `<head>` applies a stored override before the stylesheet ever
  paints, so a returning learner never sees a flash of the wrong theme. The five
  solid "fill" hues (`--brand`, `--info`, `--warn`, `--danger`, `--gold`,
  `--accent`) don't change between themes — they're paired with white button/toast
  text either way — only the neutrals and the `-strong`/`-text` foreground variants
  get dark-mode values.
- **Type.** One family, Nunito, at four weights. A second display face only put two
  rounded fonts in competition; size and weight carry the hierarchy instead. Sizes
  are a fixed rem scale — 12 / 14 / 16 / 17 / 18 / 22 / 28 / 32 — not the four dozen
  ad-hoc `em` values that came before, and the scale shifts down one step below 768px.
- **The font is self-hosted** from `fonts/`, not fetched from Google: the typography
  is part of the design, so it can't depend on a third party being reachable, and
  relative paths keep it working from `file://` too. One variable file per script,
  so an English course pulls 39KB and nothing else — the `unicode-range` on each
  face is what stops the browser fetching Cyrillic for a Latin page. A metric-matched
  `Nunito Fallback` (measured, not guessed: same width to within 1%, and Nunito's
  line box rather than Arial's shallower one) holds the layout still for the moment
  before it paints — with the font blocked outright, every measured box on the path
  screen still comes out to the same pixel. Nunito has no Hebrew or Arabic glyphs,
  so RTL course content falls to a system face; pairing a Hebrew companion with it
  is an open decision.
- **The stand-in used to adjust Hebrew by a number measured on Latin.** Every Nunito
  face declares a `unicode-range`, so Nunito covers Latin, Cyrillic and Vietnamese
  and nothing else. `Nunito Fallback` declared none — which meant it covered
  everything Nunito does *not*, Hebrew included. So Hebrew course content resolved
  to it, to local Arial, wearing three overrides derived from a font with no Hebrew
  glyphs at all: 100.9% width and a 100/34.7 line box in place of Arial's own. The
  overrides exist to stop the layout jumping when Nunito lands, and for Latin they
  do exactly that; on Hebrew they were a guess, applied silently, to the one script
  this app is most likely to be read in. Measured in Chromium against the same
  string rendered in the same face unadjusted, Hebrew came out **1.0085× too wide** —
  the `size-adjust`, landing where nothing had measured it. The face now carries the
  union of the five Nunito ranges, so Hebrew and Arabic fall past it to the stack
  below and render at their own metrics (1.0000× on the same measurement, with Latin
  unchanged to the pixel). `--font` gained `Arial Hebrew` and `Noto Sans Hebrew`
  ahead of the generic tail, so RTL text lands on a chosen face per platform rather
  than on whatever `sans-serif` means there. Erring wide in that range costs
  nothing — a codepoint listed but absent from Arial still falls through
  per-character — where erring narrow would put a Latin character back on an
  unadjusted font and bring the jump back.
- **Space** is a 4-based scale with no values in between. **Radius** is five steps:
  6 for bars, 10 for inner boxes, 12 for buttons and inputs, 16 for cards, 20 for
  modals.
- **Depth means interactive.** The pressed-button bottom edge is the app's signature,
  so only things you can actually press get one. Static cards use a hairline border
  and the smallest shadow, which is what tells them apart from a button at a glance.
- **Motion** is 120ms for a press, 180ms for hover and colour, 240ms for enter and
  exit, and every one of them is switched off under `prefers-reduced-motion`.

Components exist once: one button (four emphasis levels, two sizes, a loading state),
one input, one chip, one card, one callout, one stat tile, one empty state, one
overlay. Where the same thing used to be styled three times — three stat tiles, five
chips, six callouts, three overlays — it is now one rule plus a modifier.

**A skeleton is a placeholder for what's actually about to be there, not a generic
shimmer.** Three of them were checked against the real content they precede and two
did not hold up. The library card skeleton drew two lines and a progress bar, but the
real `.course-card-head` is a flex row with a title *and* two round icon buttons
(rename, delete) — the skeleton reserved no space for them, so the card visibly
reflowed the instant real data arrived. It now wraps the title bar in the same
`.course-card-head`/`.course-card-actions` markup with two `--tap`-sized circles
standing in for the icons, so nothing moves when the real ones land. The course path
skeleton drew bare circles; every real `.lesson-node` carries a text label under its
circle, so six unlabelled circles read as a sparser, different thing than the path
about to replace them — it now draws a label-sized bar under each one. The Review tab
had no loading state at all: `dueOverview` starts `null`, and `renderReview()` reads
that the same way it reads a real account with nothing due, so the *first* thing
anyone with courses already in progress saw on that tab was "Build a course first" —
a wrong answer, confidently stated in full sentences, for the half-second before the
real fetch landed. `renderReviewSkeleton()` now covers that gap, gated on `dueOverview
=== null` so a revisit within the session still paints instantly from memory and never
shows a skeleton it doesn't need to. The account tab's `field()` helper — a shimmer
swapped in for exactly the numbers still loading, real labels and layout around it
the whole time — was the pattern worth generalising *from*; these three now match it.

### What a screen reader gets

Most of the eighteen figure types are already plain text under the styling — `flow`
is numbered labels, `compare` is two `<ul>`s, `table` and `grid` are real tables,
`formula` is a `<dl>`, `equation` is an `<ol>`, `reveal` is real buttons carrying
`aria-expanded`, `slider` is a real `<input type="range">` with a `<label>`. The
gaps were the five types that draw into SVG, and two widgets whose whole point is
that they change.

- **`role="img"` makes an element a leaf.** Every `<text>` inside those five SVGs —
  the side lengths on a triangle, the tick values on a number line, the bounds on a
  plot's axes — is dropped, and the `aria-label` becomes the entire figure. Those
  labels read `v.caption || 'diagram'`, so an uncaptioned figure announced itself as
  "diagram", "plot" or "proportions" and stopped. The information was never missing:
  the app computed all of it in order to draw the picture. `visualDescription()` now
  builds the label from the same spec — *"Right triangle, sides 3, 4, 5"*, *"Number
  line from 0 to 10; shaded 2 to 4 (safe); marked at 7 (here)"*. How much each type
  says depends on what survives outside its own `<svg>`: `pie` and `venn` print a
  real legend and region list beside the drawing, which a screen reader reaches on
  its own, so they name the figure and its parts rather than reading every value
  twice. `shape`, `numberline` and `plot` keep every number inside the SVG, so for
  those three the label is the only copy. Long lists are capped with "and 4 more"
  rather than cut, because a sentence that stops mid-way is a bug the listener
  cannot see, and a description that throws is caught: the drawing is still right,
  and a generic label beats a lost lesson.
- **The gematria tiles read as a heap of numbers.** The `+` and `=` between them are
  `aria-hidden` decoration, so `אמת` came out "א 1 מ 40 ת 400 441" — every number
  present, the arithmetic joining them gone, and the total indistinguishable from
  one more letter value. One `role="img"` over the row says the sum in the order it
  is written instead.
- **The slider announced the handle and nothing it moved.** The recomputed outputs
  are the entire point of dragging it, and they were silent; they now sit in an
  `aria-live="polite"` region, polite precisely because it coalesces — dragging
  fires `input` continuously, and a queue that waits for a pause in speech reports
  where the handle landed rather than every value it passed on the way. The handle
  itself gained `aria-valuetext`, so it speaks "5 cm" like the readout rather than
  the bare "5" a range input announces by default.
- **A skip link, and one real `main` landmark.** The header carries the app name,
  the streak and XP counters and a sign-in button before the content starts, which
  on a lesson screen is a run of controls to tab past every time. `.main-content`
  became `<main id="mainContent" tabindex="-1">` and the first thing in the tab
  order is a link to it — off-screen until focused, styled as the primary button
  because at the moment it appears that is what it is.
- **Captions are `<figcaption>`.** A group of figures is a `<figure>` per item
  nested in the `<figure>` for the exhibit, which is what it always was
  structurally. The universal reset zeroes the browser's figure margin, so this is
  semantics only: measured in Chromium, the old markup and the new one come out at
  the same height, the same margins and the same divider.

`tests/lesson-visuals.js` covers all of it — every SVG renderer is asserted to
label itself with something a listener can use, which is the part that is easy to
add once and then forget on the next type that draws into an `<svg>`.

### The dot

The app's one character: a small green circle. No face, no name, no eyes, and no
shading — a **flat disc of a single colour** (`--dot`, brand green; the brighter green
in dark mode). It briefly had a radial gradient with a highlight and a shadow edge,
which made it read as a lit 3D ball; that was wrong beside every other flat surface
here, and it is gone. The one ring it still carries — white, then a faint halo — is a
cutout that keeps it legible while it moves over cards and the dashed path line, not
shading.

It never changes shape, only how it moves: `is-idle` rests, `is-thinking` breathes
faster and spins a halo, `is-pop` is a one-shot landing. Four places, and only four:

| Where | State |
| --- | --- |
| Beside the app name in the header | Still. This is identity, not reaction — the same mark as `favicon.svg` and the home-screen icon, so tab, installed icon and header read as one thing. |
| An empty library | `is-idle` |
| Over the whole screen while a course or lesson is being written | `is-thinking` — the longest wait the app ever asks for, minutes of it on the bigger plans |
| Travelling to the next lesson on the path | `is-thinking`, then `is-pop` on landing (`travelDotToNode`; skipped entirely under `prefers-reduced-motion`) |

That third row was a plain grey spinner until recently, which meant the character was
absent from the one screen it had the most time on. If you add a fifth place, it should
be a real moment — the point is that it shows up when something is actually happening,
not that it follows anyone around.

The reasoning behind these choices, compared against sites held up as UI/UX best and
worst practice, is in [`docs/ui-ux-research.md`](docs/ui-ux-research.md) — including a
checklist to run before merging a new UI feature.

## Spaced repetition

Completed lessons are scheduled for review using a simplified SM-2 algorithm based on
how well you did (accuracy → a 0-5 quality score → the next-review interval and ease
factor). When a lesson comes due, a banner appears on the learning path; "Review now"
starts a short session built from the quiz questions already generated for those
lessons — no new AI calls, so reviewing is free. Doing well pushes the lesson further
out; doing poorly resets it to a daily review.

The schedule also reaches into the lessons themselves. Each lesson opens with one
question from the course's most overdue completed lesson (see *What a lesson contains*),
which is retrieval practice for the learner who never opens the Review tab. A miss there
pulls that lesson's `dueAt` forward to tomorrow and touches nothing else — no ease, no
rep count. A single question is not a review session and must not be scored like one.

## Architecture

The frontend is `index.html` (`<style>` + markup) plus `app.js` (vanilla JS, no
framework or build step) and `fonts/`, backed by a real Supabase project ("Mayan ai app",
`kgkdkkqoebnpahvetwzk`):

- **Auth** — Supabase Auth (email + password). No API key ever reaches the browser.
- **Database** — `courses`, `progress`, `subscriptions`, `ai_usage`, `user_stats`, all
  RLS-enabled and scoped to `auth.uid()`, so one user can never see or touch another's
  rows. Courses and progress used to live in `localStorage`; the in-memory shapes the
  lesson engine, spaced repetition, and path rendering all read/write are unchanged —
  only the persistence layer underneath them moved.
- **The day streak** lives in `user_stats`, so it follows the account rather than the
  browser. `localStorage` is kept as a per-account cache (`streak_data:<user-id>`): it
  paints the HUD before the row arrives and keeps a streak earned offline. On sign-in
  the two are merged by whichever saw you more recently, higher count breaking a tie —
  which is also how an existing local streak survives the move to the server.
- **The first run** lives in the same row, as `user_stats.onboarding` — whether the
  intro has been shown and the answers given during it (see *The first run* above),
  cached per account in `localStorage` for the same reason the streak is.
- **`ai-proxy` Edge Function** — holds the real Anthropic key as a project secret,
  checks the caller has an active subscription or trial, then applies that account's
  tier before forwarding to Anthropic. Every limit is a server-side clamp, not a
  request the client makes: the model, the number of concepts a course gets, how much
  of the document is read, and the monthly course/lesson quota are all rewritten from
  the `subscriptions` row. A modified client can send anything it likes and still gets
  its own tier's answer. Its source lives in `supabase/functions/ai-proxy` — the rules
  in `policy.mjs`, which the tests import directly, and the I/O in `index.ts`. It
  streams: the model's answer is forwarded to the browser as it is written rather than
  held until it is finished (see *Why the bigger plans felt slower* below).
  A *refusal* is the one thing it does not forward as it arrives: Anthropic's error
  envelope nests `{type, message}` under `error`, where this app's own errors put a
  string, so passing it through handed the client an object — which the dialog, being
  `textContent`, rendered as **"[object Object]"**. `upstreamError()` turns it into a
  sentence naming what the model objected to (a rate limit or an outage reads as
  transient instead, since the upstream wording is not something a learner can act on),
  and `index.ts` logs the same detail, so a refusal now leaves a record on both sides
  of the wire rather than on neither. One refusal gets a message of its own: an
  exhausted API credit balance — the refusal that produced the dialog above — arrives
  as a 400 whose text tells the reader to go and pay a bill on an account no learner
  can see, so it reads as "temporarily unavailable, this one is on us" and carries
  `code: "upstream_billing"` for the logs. The client no longer trusts any of this blindly
  either: `asMessage()` in `app.js` coerces whatever reaches a dialog into text, and
  `errorText()` reads a message out of all three shapes — this app's, Anthropic's, and
  a bare code — because a browser served from GitHub Pages and a function deployed
  from here are versioned separately.
- **`grow-checkout`, `grow-webhook`, `grow-cancel`, `grow-billing-cron`
  Edge Functions** — turn a plan choice into a real, self-renewing subscription and
  keep `subscriptions` in sync. See *Payments*, below.
- New signups get a 3-day trial automatically via a trigger on `auth.users`.

**A new `app.js` reaches browsers that already have the old one.** `index.html`
loads it as `app.js?v=<first ten hex digits of its SHA-256>`, and
`tests/site-metadata.js` fails if the two disagree, with the value to write. The
version used to be a hand-bumped counter, and the one time it was not bumped a
course built a minute after a deploy was written by the previous release's prompt.
After any edit to `app.js`, run `sha256sum app.js | cut -c1-10` and put the result
in the script tag.

That covers `app.js` but not the page that names it: a phone can keep an old
`index.html` for as long as it likes, and an old `index.html` loads the old `app.js`.
So on every load `reloadIfStale()` fetches `index.html` past every cache
(`cache: 'no-store'`), reads which `app.js?v=` it names, and if that is not the
running build, reloads once onto `?u=<new version>`, a URL no cache has seen. It
does this once per version per tab, so a CDN still catching up cannot loop it. The
running build is shown as `v` plus six characters in the top-right corner of every
screen.

### The pages around the app

`index.html` is the app, but it is not the only file GitHub Pages serves. The rest are
plain HTML with their own inline styles and no JavaScript at all:

| File | What it is |
| --- | --- |
| `privacy.html`, `terms.html` | The legal pages. `noindex` — they exist for the person reading them, not for search. |
| `thanks.html` | Where Grow returns someone after a successful payment. Its button carries `?checkout=success` back into the app, which is what makes the plan refresh (see *Payments*). |
| `404.html` | GitHub Pages serves this for any unknown path. Links onward rather than dead-ending. |
| `robots.txt`, `sitemap.xml` | Only the home page is in the sitemap; every other page is `noindex`, and asking Google to crawl a URL it has been told to drop is a contradiction. On a *project* site crawlers only read `robots.txt` from the domain root, so this one becomes the live one when a custom domain is pointed here — the file says so itself. |
| `site.webmanifest`, `favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png` | Install and tab icons. The PNGs are generated from the app's own brand tokens by `tools/icons/make_icons.py` — edit the colours in `index.html`, re-run it, don't hand-edit the PNGs. |

Signed out, the home screen also carries a short pitch, an FAQ, a support promise and a
site footer; `setScreen()` in `app.js` hides all of it the moment someone signs in.
The FAQ is duplicated as `FAQPage` JSON-LD in `index.html`'s `<head>` — Google requires
the two to match word for word, and `tests/site-metadata.js` fails if they drift. That
suite also re-derives the CSP hash of every inline script, which is the only thing that
catches a reindented `<script>` silently no longer running.

## Why the bigger plans felt slower, and what was done about it

Buying a larger plan used to make the app *feel* worse. Max reads 120,000 characters of
the document and plans the course on Opus; a lesson is up to 6,000 output tokens. Output
tokens are produced one at a time, so that is minutes of wall clock, and no amount of
clamping the input removes it — a bigger plan buys a bigger model reading more, which is
strictly more work. Basic finished sooner because it was doing less.

That much is the deal. What was wrong was everything around it.

**The call was held closed until it finished.** One request, one response, nothing on
screen but a spinner for the whole of it — and a spinner that runs for two minutes is
indistinguishable from a hung tab. Past a certain length it was also the request most
likely to hit a gateway's idle timeout and come back as nothing at all.

Now `ai-proxy` streams. It passes Anthropic's SSE straight through to the browser and
reads the meter on the way past — the usage is picked out of `message_start` and
`message_delta` as they go by, and written when the stream ends, so a stream that dies
halfway is still billed for the tokens it burned. The client shows what that buys:
which part of the lesson is being written right now, read off the JSON while it is still
half-written, and a bar whose fraction is a count of parts that have genuinely arrived
rather than a timer dressed up as progress. Building a course counts concepts as they
land — *Found 7 concepts* — against the number that tier returns.

The client asks for streaming rather than getting whichever way the function was last
deployed, and decides how to read the answer by what came back, not by what it asked
for. Old client with the new function, new client with the old one: both work, so the
two can be deployed in either order.

**Nothing was written until the learner asked for it.** This is the one that actually
removes the wait. A lesson takes five to ten minutes to work through and one to two to
generate, and those numbers had never been allowed to overlap: the learner finished,
pressed *Next lesson*, and only then did anything start. A third of the way through the
current lesson, the next one now starts being written in the background — by the time
the button is pressed it is already in `progress`, which is where a replayed lesson
comes from, and it opens instantly. If they get there first, the open waits on the
generation already in flight rather than starting a second one.

It also repairs the cache it rides on. The shared course context is cached with a
five-minute TTL, and a learner takes longer than that per lesson, so a lesson requested
*after* the previous one finished always missed and paid the write premium again.
Requested while the previous lesson is still on screen, it hits — which makes the next
lesson both faster and about a tenth of the input price. The TTL was the right one all
along; nothing was arriving inside it.

What a prefetch must never do is spend a lesson the learner would not have. It runs for
the very next concept only, once, never for one already in hand, never offline or signed
out, and never when fewer than two lessons remain in the month — the last one belongs to
whatever they choose to open, not to a guess about what that will be. It reports its
failures to the console rather than onto a screen showing something else, and a course
switched away from mid-flight discards what lands, because writing it into the new
course's `progress` would file one course's lesson 4 as another's.

**A lesson tapped mid-prefetch opens on its hook too, not a bare spinner.** `loadLesson`
already knew how to swap in behind a learner reading a lesson's opening while the rest
streams — `openPartialLesson` — but the one path that never used it was the most common
one: tapping the lesson a prefetch was *already* writing, which lands on `"Almost ready…"`
and waits for the whole thing. `prefetchLesson`'s own `onPartial` calls `openPartialLesson`
too now, gated on `watchingIndex` so a prefetch nobody is watching yet — lesson 2, written
while lesson 1 is still on screen — stays invisible until asked for. That gate lives in
`generateLesson`, not `prefetchLesson`, and `generateLesson`'s `onProgress` was wired as
`quiet ? null : ...` — right for the errors `quiet` exists to silence, wrong for the one
prefetch call that now also carries an `onPartial`: nulling `onProgress` starves the only
thing that would ever call it, so the watcher never fired regardless of `watchingIndex`.
Every lesson opened from a prefetch — which is most of them, once a course is under way —
sat on a bare spinner with no progress line for however long the rest took to write,
looking exactly like the stuck screen this whole feature was built to remove. `onProgress`
now runs whenever `onPartial` was given one, quiet or not; `lessonProgress` (the on-screen
progress line) still only runs when there's a screen to update.

**Lesson 1 is written while the course is still being planned.** Planning and lesson
writing used to run strictly one after the other, and both are slow for the same reason:
thousands of output tokens, generated one at a time. Caching does nothing for that — it
shortens the input side, which was never what anyone was waiting for. But the two calls
do not depend on each other end to end: writing lesson 1 needs *one* concept, not the
whole list. `firstPlannedConcept()` watches the plan stream and hands the first finished
concept to `prefetchLesson(0)`, so the wait becomes the longer of the two rather than
their sum.

It gates on `importance` rather than `name` because the plan writes a concept's fields in
a fixed order and `importance` is the last one the lesson prompt reads — seeing it means
`domain` and `kind` arrived too, so the lesson starts with its template shelf rather than
without it. It also needs the plan's `language`, reported before `concepts` in the same
schema: a lesson started without it would be written in whatever `courseLanguage()`
guessed from an empty concept list, which is English, for a course whose material is
Hebrew.

This is also why `prefetchLesson` identifies a course by its source text rather than its
id. The two agree everywhere except here — lesson 1 starts before the course has been
saved, so there is no id to capture, and comparing one would discard a lesson that had
been written perfectly well. The source text is pointed at the new document when the
build commits to it and put back if the build never produces a course, which is exactly
the question the guard is asking.

**The lesson opens before it is finished.** Prefetching only helps a lesson somebody
could see coming — the next one in a course. The first lesson of a new course has nothing
running ahead of it, so it was the one place a learner still watched a spinner for the
whole generation. Now the opening goes on screen as soon as it has streamed in: the
proxy already streams, and `extractJSON` already closes off a truncated object, so a
half-written lesson parses into whatever finished arriving. The learner reads the hook,
makes a prediction and touches the explore widget — a minute or so — while the rest is
still being written behind them.

The opening goes up on its **first finished part**, the hook, and grows: `openingMark()`
notices each time another part has finished streaming, `streamedOpening()` parses what is
there, and `openPartialLesson()` adds the prediction, the explore step and the first card
to the lesson already on screen. A lesson that is being prefetched keeps its latest draft
on the promise, so tapping it opens it at once instead of waiting for the end. With a
model writing at a fixed 250 characters a second, a new lesson opens after 2.8 seconds
instead of 4.5, and one tapped while half prefetched opens immediately instead of after
the whole rest.

What makes this safe rather than merely fast is that **the opening is an exact prefix of
the finished lesson**. `openingLesson()` keeps the hook, the prediction, the explore step
and the first card, and drops everything after. The lesson interleaves part of the quiz
between the cards, and `interleavedCount()` cannot know how many until the whole quiz has
arrived; a second card rendered early would have questions spliced in before it once it
did. So every step the learner has already walked through is exactly the step the finished
lesson would have given them, and `swapLesson()` puts each longer version in underneath
at whatever step they reached, carrying their answers across and redrawing nothing.
`tests/lesson-flow.js` checks that prefix property across eighty lesson shapes, and streams
a lesson one character at a time to check that no half-written part is ever shown.

A learner who outruns the model lands on a `writing` step, which clears itself. Nothing
partial is ever saved to `progress`: a half-written lesson filed as a lesson would come
back from cache with the rest missing for good.

**Less to write is less to wait for.** The plan no longer asks for ids and examples nothing
used, and a lesson no longer writes its own title, length, analogies and "real world" lines.

**A scan is read by several workers.** `ocrPdfPages()` runs up to three Tesseract workers,
one per two cores and one alone on a device short of memory, and puts the pages back in
order. Eight pages on four cores went from 28 seconds to 19.

`tests/lesson-flow.js` also covers the guards, the SSE scanner on every chunk boundary and
the progress readers; `tests/ai-proxy-policy.mjs` covers the server half of the stream.

**A connection a phone drops silently is not a connection that errors.** Production logs
showed `ai-proxy` repeatedly hitting "connection closed before message completed" —
Deno's name for a socket the client vanished from — while a real learner's course sat on
"Preparing lesson…" and never moved. A mobile network that stops delivering packets
without sending a reset doesn't reject `fetch`; the promise just sits pending, which from
the learner's side is a lesson stuck on loading forever with nothing to retry and no error
to explain why. `callAI` now gives every attempt a watchdog: an `AbortController` armed for
30 seconds, rearmed on the response headers and again on every chunk `readAIStream` reads,
so a lesson genuinely spending its full minute or two being written is never mistaken for a
dead connection — only silence that long is. An abort surfaces in the same `catch` a broken
stream already lands in, so it gets the same 1.5s-backoff retry a mid-lesson disconnect
always did, instead of hanging past the point anyone is still waiting.

## Tiers

Held in `PLANS` in the Edge Function; `subscriptions.plan` picks the row, and an
unrecognised value falls back to `basic` rather than the largest tier.

| | courses/mo | lessons/course | doc read (course plan) | excerpt (per lesson) | shared context (cached) | model |
|---|---|---|---|---|---|---|
| trial | 1 (lifetime) | 10 | 20,000 | 6,000 | 16,000 | Haiku |
| basic | 3 | 10 | 20,000 | 6,000 | 16,000 | Haiku |
| pro | 5 | 12 | 40,000 | 8,000 | 24,000 | Haiku plans, Sonnet writes |
| max | 8 | 15 | 120,000 | 16,000 | 48,000 | Sonnet plans, Sonnet writes |

**Shared context** is a digest of the whole document sent ahead of every lesson in a
course, byte-identical each time so the API caches it: the first lesson pays a write
premium of 1.25x, the rest read it back at about a tenth of input price. It is what
lets a lesson see the document it came from rather than only its own retrieved
passage.

It used to be blank on the Haiku tiers, when Haiku meant Haiku 4.5: a 4,096-token
cache minimum and ten times today's price made a shared context cost more than it
saved, and Trial read 2,400 characters of a document per lesson and nothing else.
Haiku 5.5 caches from a far smaller prefix at a tenth of the price, so Trial and Basic
now get a 16,000-character shared context and a 6,000-character excerpt. The trial is
the first lesson anyone sees from this app; it was also the one built from the least
of the document.

On Pro and Max, the shared context is one of three cached blocks sent ahead of the
concept itself, least specific first. `lessonToolkitGlobal()` — Principles, every
VISUALS spec, every QUESTION_TYPES spec — is identical for every lesson this server
ever writes, for any concept, any course, any account, so it caches at the widest
scope the API allows: the first lesson generated after a deploy pays to write it,
every lesson after that reads it back. The shared context above is next. The
concept's own domain gets a third block — `lessonDomainToolkit()`, the template
shelf for that subject — which repeats across a course's concepts that share a
domain but not across courses, so it earns a breakpoint of its own rather than
forcing a rewrite of the shared-context cache every time a course's concepts change
subject. Only the concept-specific prompt (`buildLessonPrompt(concept, excerpt,
false)`) is never cached. Trial and Basic skip all of this and send the one flat
prompt they always did — none of these three pieces clears Haiku's cache minimum on
its own, so there is nothing to gain by splitting them there. `tests/lesson-visuals.js`
checks the split against the standalone prompt content-for-content (nothing dropped,
nothing duplicated) and against each block's own ceiling in `policy.mjs`
(`GLOBAL_TOOLKIT_ALLOWANCE`, `DOMAIN_TOOLKIT_ALLOWANCE`); `tests/ai-proxy-policy.mjs`
covers the server side of the same split.

**This is the one change here that is not safe to deploy in either order**, which is
why `LESSON_CACHE_SPLIT` in `app.js` exists and currently reads `false`. An `ai-proxy`
from before `prepareLessonBlocks` treats any lesson call with two or more blocks as
`[context, ...prompt]` — block 0 clamped to `contextChars`, everything after it sharing
one `excerptChars + TEMPLATE_ALLOWANCE` budget. Send that server four blocks and the
course digest alone exhausts the shared budget: the domain shelf and the lesson prompt
are both clamped to zero characters, and the model gets a toolkit and a truncated digest
with no instructions and no schema. The lesson does not degrade, it fails to build. With
the flag off the client sends the same two blocks every deployed version has always
handled, so the client can be merged whenever. Turn it on in the change that deploys the
function, or any change after it — never before.

The plan picker does not name the models, and the `PLANS` rows above are free to move
because of it. Naming them made the price list a promise about implementation: it pinned
a row that should be tunable for speed or cost, it meant nothing to anyone who does not
follow model releases, and it went stale every time one was renamed. `PLAN_LIMITS` in
`app.js` carries a `depth` string — "more detailed lessons" — describing what the tier
gives the learner. Which models actually process the material is a fact about where the
text goes, so it lives in `privacy.html` beside everything else of that kind.

The plan picker (`showUpgradePrompt`) renders these as cards, not a plain list: one
badge for "Your plan", one for "Most popular" (Pro — real model quality without
Max's price), a checkmark per feature, and a Subscribe button that opens Grow's
hosted checkout for that plan. There's still no price printed on the cards —
Grow's own checkout page is where the actual amount is shown and can change
without a deploy — the redesign is about reading the difference between tiers at a
glance, not about repeating a number that lives elsewhere.

## Who the course is for

The same document is a different course for a high-school student before a school
exam, a university student, and an adult before a licensing exam: different
vocabulary, different depth, and above all a different kind of question. The lesson
used to know none of this. The first run already asked *what are you learning for*
(an exam, work, curiosity, teaching), stored the answer, showed it on the Account
screen, and never sent it anywhere.

The upload screen now asks two optional questions: **who is this for** (high school,
university, a professional exam or work, out of interest) and **how will you be
tested** (multiple choice, written answers, problems to solve, not tested). They are
saved on the course as `courses.learner` (`{level, exam}`, migration
`20261018120000_courses_learner.sql`) and remembered in the browser for the next
upload. `learnerNote()` turns them into a `WHO THIS IS FOR` line in every lesson
prompt. When a course says nothing, the first-run goal stands in. The exam line
matters most: a licensing exam's multiple choice wants options that differ in one
condition, a written exam wants explain-compare-apply questions, a problem set wants
problems.

The prompt's tone moved with it. It used to ask for "a lesson in the style of
Duolingo and Brilliant" that opened on "a surprising fact"; most people who upload
their own document have a deadline, not a whim. Now: write like a tutor talking to an
adult, direct and exact, with no exclamation marks, no praise and no cartoon
analogies. The hook is why this matters, the prediction is a real question asked
before the explanation (the pretesting effect, which is why it survives), `explore` is omitted for most concepts, and the
memory check is an exam-style open question marked by an examiner rather than
"gently evaluated".

**Where a card comes from.** Each card may carry `source`, words the model says it
copied from the learner's document. `keepVerbatimSources()` looks the quotation up in
the stored text, forgiving case, spacing, quote marks, dashes and niqqud and nothing
else, and drops it if it is not there. A citation that cannot be found is worse than
none, because it is the one line on a card that claims to need no trust. A card shows
it under *From your document*.

**Asking a question mid-lesson.** The question-mark button in the lesson's top bar
opens a panel that answers one question about the step on screen, grounded in the
concept's passage. It reads the step off the screen, so it sees exactly what the
learner saw. On a question that has not been answered yet it explains the idea and
the first step and does not give the answer: a tutor that hands answers over raises
practice scores and lowers exam scores (Bastani et al., PNAS 2025). It is `tutor`
work to the server (free, Haiku, 8,000 characters with the material last, since that
cap cuts the tail), carries the last two exchanges for a follow-up, and starts fresh
with every lesson. The demo lesson has no button, because no account is behind it.

## Worked step by step, practised on paper

The app is for learning a topic well enough to sit down with a workbook and a pen,
and then for practising with it beside you. Two things follow from that.

**A solution arrives one line at a time.** The worked example, the practice problem's
working, every "equation" figure and every exercise on a practice sheet go through
`renderSolution()` and `solutionController()`. The exercise is large at the top; each tap
brings in what was done and then the result, with the numbers and letters that are new in
it coloured (`markChanges()`), and the answer is framed last. A figure plays itself, one
line a second, and keeps its full height from the start so the text under it does not
move; a tap shows the rest. Every line is in the DOM from the start, hidden, and under
`prefers-reduced-motion` a figure simply appears whole. This used to be a teacher's board
with graph paper, handwriting and drawn arrows. It looked like a notebook, and the effects
drew more attention than the working.

Options, questions and explanations in a right-to-left lesson are
laid out with `unicode-bidi: plaintext`, which is what stops an option that is all
formula from showing `4(x − 3)` as `(x − 3)4`. A formula *inside* a Hebrew sentence,
or in a figure's right-to-left list, needs more than that: `isolateFormulas()` watches
the lesson screen and the preview (a `MutationObserver`) and wraps every run that looks
like a formula (Latin, digits, brackets and operators, holding at least one bracket or
operator) in `<bdi dir="ltr">`, with no-break spaces so it never splits across lines.
SVG text and worked solutions are left alone, since each of their lines already has its
own direction.

**Your turn.** The lesson's practice problem shows its options right away, with a hint
that writes the next line of its `solution` and no more. After grading, the rest of the
working can be shown. A lesson written before `solution` existed shows its old hint
instead.

**Practice on paper.** The lesson-complete screen, and the path preview of any
finished lesson ("Practice on paper"), open a practice sheet: six exercises of the kind
the lesson taught, easy to exam level, each with its full working and why-notes. One at
a time: solve in the notebook, take a hint (next line) or the whole solution, then mark
it *Got it*, *Slipped* or *Stuck*. Anything short of right brings the
lesson's review forward (`nudgeReviewSooner`). The sheet prints, problems with room to
work and the answers with their working on a separate page. It is written by one
`lesson`-sized call, so **it counts as one lesson against the month's quota**, and is
kept on the lesson (`lesson.practiceSheet`) so reopening it is free. Exercises with a
numeric answer get the same blind check a lesson does, and one the second reader
disagrees with is removed. `tests/worked-solution.js` covers the solution, the
controller and the sheet's normalisation.

## Checking a lesson's answers

A lesson is written in one pass, and nothing in that pass checked its answer key.
The one real lesson in the database — factoring, Hebrew, on Basic — marked
`7(x² − 9)` wrong as a factorisation of `7x² − 63`, and its explanation gave a
sign rule that contradicted the arithmetic printed right above it. The learner
scored 33%.

`verifyLesson()` now runs a second, short call on every finished lesson: the model
answers the lesson's own gradable questions (choice, blank, mistake, true/false,
numeric, plus the practice problem and the challenge) without seeing the key, and
lists any *other* option a careful teacher would also have to accept. A question it
answers differently, or finds a second right answer to, is taken out. Two readers
disagreeing does not say which one is wrong — only that the question is not safe to
grade. It never empties a quiz (below two questions the lesson is kept as written),
and it fails open: no reply, junk, or an `ai-proxy` too old to know the `verify`
label leaves the lesson exactly as it was. `tests/lesson-verify.js` covers it.

The lesson prompt changed alongside it. It no longer demands "at least two visuals
of two types" and "at least three question types" — quotas the model met with
decorative figures and filler questions. It now says every question must have
exactly one defensible answer, that a hook is not the lesson's question restated,
and that when the source is a set of exercises the lesson is built on those
exercises rather than on a textbook summary of their topic.

Both models are sent thinking explicitly off (`thinkingFor()` in `policy.mjs`):
they think by default, and thinking tokens come out of the same 6,000-token
`max_tokens` a lesson's JSON needs.

**Deploy order:** `ai-proxy` first, then the client. A new client against the old
function sends Trial and Basic a four-block lesson call that the old function, with
`contextChars: 0` on those tiers, squeezes into one flat budget — the prompt is
clamped away and the lesson does not build. The new function with the old client
works.

## Cost model

What a subscription has to cover, computed from the tier table above and the
current API rates ($0.10/$0.50 per MTok on Haiku 5.5, $2/$10 on Sonnet 5.5), with
every block at its ceiling and every generation running to its output cap — the
worst case, not the typical one. Each lesson also carries one answer check
(`verifyLesson`), free work on Haiku at well under a tenth of a cent:

| | course plan | first lesson | each lesson after | **month at full quota** |
|---|---|---|---|---|
| trial | <$0.01 | ~$0.005 | ~$0.005 | ~$0.05 (lifetime, one course) |
| basic | <$0.01 | ~$0.005 | ~$0.005 | **~$0.20** |
| pro | <$0.01 | $0.09 | $0.07 | **~$4** |
| max | $0.10 | $0.11 | $0.08 | **~$10** |

Trial and Basic fell by about five times when they moved from Haiku 4.5 to
Haiku 5.5, while reading three to four times more of the document. Those two
rows are estimates from the token arithmetic, not yet from metered usage.

The gap between the first lesson of a course and every one after it is the
shared context paying for itself: $0.09 → $0.07 on Pro, $0.11 → $0.08 on Max.
Trial and Basic's gap is too small to show at Haiku 5.5's prices. Real
usage lands well under these rows — few accounts spend a whole month's quota,
and a lesson rarely runs to 6,000 output tokens — but a plan priced against the
typical case is a plan that loses money on the accounts that use it most.

Lessons are cached client-side after first generation, so replaying or exiting
and coming back costs nothing at all.

**The one path a monthly quota does not bound** is free work — `feedback` after
a learner writes an explanation, `primer` during onboarding — which is metered
against a daily call cap instead. That cap is the entire ceiling on what an
account can spend outside its plan, so both halves of it are sized against
money rather than generosity: 60 calls a day, 8,000 characters each, pinned to
Haiku on every tier by `modelFor()` regardless of what the tier writes lessons
on. Each lesson's answer check (`verify`) is free work too, so a lesson costs two
of those calls. About $0.03 a day at Haiku 5.5's rates. At the previous 200 calls of 20,000 characters on the
tier's own lesson model, a single Pro account could have spent ~$4 a day —
roughly thirty times its subscription — without touching its quota, and a retry
loop in the client would have reached it as readily as anyone meaning harm.

The Account tab shows cumulative spend, call count, and this month's
course/lesson quota, read from `ai_usage` and `subscriptions` — the same rows
`ai-proxy` meters against, so running out is visible before it happens rather
than only when a build is refused. Spend is priced per tier (`PLAN_PRICES` in
`app.js`) across all four token columns, cache writes at 1.25x input and reads
at a tenth: pricing every account at Haiku's rates and ignoring the cache
columns, as it did, reported roughly half of what a Pro or Max account actually
costs.

## Addressing a long PDF by page

*Reading the PDF* above is what the app does with an upload: read every page,
condense it into a digest, plan a course from that. `tools/pdf_index` is an
offline Python tool for the other question — not "what is this book about"
but "what does page 43 say, and which chapter is it in".

It strips the running headers, page numbers and contents pages, detects the
chapters (Hebrew and English), and prints an index with real page ranges,
plus only the passages a given question needs.

```sh
pip install -r tools/requirements.txt
python3 -m tools.pdf_index index book.pdf
python3 -m tools.pdf_index context book.pdf --query "מס רכישה על דירה שנייה"
```

The digest samples a whole document for one planning call; this answers one
question at a time and cites the chapter and pages it answered from. It is a
command line, separate from the app: `tools/README.md` covers how it decides
what a heading is, and what wiring it into `ai-proxy` would take.

## Preparing a PDF for a model to read

`tools/pdf_prep` is the third answer to the same raw material. Not "what is
this book about" and not "what does page 43 say", but *turn this PDF into
something a model can work from at all*:

```sh
python3 -m tools.pdf_prep book.pdf -o out/
```

It reads the pages with PyMuPDF — OCR'ing any that turn out to be scans — puts
the lines in reading order (columns found, right-to-left runs fused back into
lines), lifts out the tables and figures, drops the running headers and page
numbers, joins the lines back into paragraphs, and writes two files:

- **`out/document.md`** — the text, and the only copy of it: headings,
  paragraphs, lists, GFM tables, formulas, figure references, and `<!-- page N
  -->` markers so a model can still cite a page.
- **`out/document.json`** — the map: outline with page ranges, chunks sized for
  one call with their TF-IDF terms, tables as data, figures, footnotes, and for
  each of them the character range of the Markdown it occupies.

Nothing is stored twice, so a consumer reads the JSON, decides what matters,
and slices those ranges out of the Markdown. No model is involved in any of it,
which is the point: it costs nothing, it is the same twice, and it cannot
invent a sentence the document does not contain.

**Feeding it to the app.** `--bundle` writes both outputs as one file, and the
upload box takes it:

```sh
python3 -m tools.pdf_prep book.pdf -o out/ --bundle   # → out/document.bundle.json
```

The course is then planned from that outline — real headings, real page numbers
— rather than from one the browser re-derived out of the text, and the outline
is stored on the course in `courses.structure`. For a **scanned** PDF it is
now the better of two ways in rather than the only one: the browser will OCR a
scan itself (see *Reading a scan*, above), but it is capped at 40 pages and has
no page numbers to give, where this tool has neither limit.

The handoff is a file rather than a call on purpose. `ai-proxy` is a Deno Edge
Function and cannot run Python, so a live call would mean deploying a Python
service and a queue to reach it; the file needs neither, and is the same
artifact that service would produce if it is ever built. Run the migration in
`supabase/migrations/` to keep the outline — without it the app warns once in
the console and saves the course anyway, deriving structure from the text as
before. `tools/pdf_prep/README.md` has the details and the limits.

## Payments

Billing runs through **Grow (Meshulam)** — the third payment processor this
app has used. Stripe doesn't support businesses registered in Israel;
Cardcom does, but Grow's business onboarding turned out to be the fastest of
the Israeli options actually tried, so the integration moved once more
before any real money ever went through Cardcom either. Grow's Light API
hands back a reusable card token from the first payment, and — as far as
could be confirmed from outside Grow's dashboard (see below) — this app is
still the one that has to remember to charge it again every month. Four Edge
Functions:

- **`grow-checkout`** — verifies the caller's session, calls
  `createPaymentProcess` with `saveCardToken: "1"` (charges the first month
  and saves a token in the same call), and returns the hosted payment page
  URL. The browser navigates there directly; no card details ever reach
  this app. Before returning the URL it writes a row to
  `grow_pending_checkout` — the only way `grow-webhook` later knows which
  account and plan a given `processId` belongs to.
- **`grow-webhook`** — the only thing that actually activates a plan.
  Grow's own docs, as far as could be found while building this (see
  below), never name a signature or checksum the callback carries, so
  nothing in the incoming call is trusted — not even the
  `transactionId`/`transactionToken` it claims. Those values are read only
  as a lookup key: the function calls `getTransactionInfo` back,
  server-to-server, with this app's own `pageCode`, and only a confirmed
  success (`statusCode: 1`) from that call — matched against the pending
  row `grow-checkout` wrote — ever gets written to `subscriptions`.
- **`grow-cancel`** — sets or clears `subscriptions.cancel_at_period_end`
  for the caller's own account. No Grow call either way: cancelling only
  ever means "stop letting the monthly job charge this token again," which
  is this app's own decision, not something to cancel on Grow's side.
- **`grow-billing-cron`** — triggered daily by a `pg_cron` job (see
  `supabase/migrations/20260824090100_grow_billing_cron_schedule.sql`), it
  charges every account whose `current_period_end` has passed, via
  `CreateTransactionWithToken`. Each row is claimed atomically —
  `current_period_end` is pushed a month forward *before* the card is
  charged, so a second concurrent trigger's identical query finds nothing
  left due — and rolled back to "now" if the charge itself then fails, so
  the next day's run retries the same card. Three consecutive missed days
  lapses the plan (`past_due` → `canceled`); every attempt, success or
  failure, is logged to `grow_charges`. **This function's whole reason for
  existing is unconfirmed** — see the warning in its own top-of-file
  comment and in step 6 below.

The price map, the `createPaymentProcess` request shape, and what a
`subscriptions` row should become after a checkout or a recurring charge are
pure functions in `supabase/functions/_shared/grow-policy.mjs`, imported by
all four functions and by `tests/grow-policy.mjs` — the same split
`ai-proxy`/`policy.mjs` already uses.

**Client side**, `showUpgradePrompt()` renders a Subscribe button per plan
(`startCheckout` in `app.js`), and the Account tab grows a "Manage billing"
button once `subscriptions.grow_token` is set. Grow has no hosted portal to
open, so that button is a confirm dialog (`manageBilling`) that calls
`grow-cancel` directly — it reads "Resume subscription" instead once
`cancel_at_period_end` is already true.

Returning from checkout lands on `thanks.html` (success) or
`index.html?checkout=cancel`. `thanks.html`'s button carries
`?checkout=success` back into the app, so the flow the init block handles is
unchanged: it strips that query param immediately and, on success, re-reads
`subscriptions` a couple of seconds later — long enough for the webhook to
have landed — rather than trusting the redirect itself as proof of payment.
The thank-you page says the same thing in words, because Grow's redirect
routinely beats its own webhook back and an unexplained "still on your old
plan" reads as a failed charge.

The return address is the app's **base URL**, not its origin. `startCheckout`
used to send `window.location.origin`, which drops the `/-/` this app is
served from — so `${origin}/?checkout=success` sent a payer to
`https://mayangabinet-create.github.io/`, the account's user site rather than
this app. `appBaseUrl()` in `app.js` now sends origin *plus* directory, still
under the wire key `origin` so an older deployment of `grow-checkout` builds
the right URL too. If `GROW_ALLOWED_ORIGIN` is ever set, it must be that same
base URL — `https://mayangabinet-create.github.io/-`, no trailing slash.

**How the API details here were found.** `grow-il.readme.io`'s own docs
pages weren't reachable while building this — the request/response shapes
above came from reading a real, working third-party integration instead
(the `@bizup-pay/grow` npm package's source: `createPaymentProcess`,
`getTransactionInfo`, the `pageCode`/`userId` auth shape, the
`application/x-www-form-urlencoded` request format) plus public search
results naming `CreateTransactionWithToken` as the endpoint for charging a
saved token again. None of it came from Grow's dashboard, so **treat every
field name and endpoint path here as needing a live sandbox test before real
money moves through it** — the webhook's re-verify-with-getTransactionInfo
design was chosen specifically because it doesn't depend on any of this
being exactly right about how Grow proves a callback is genuine.

**The one open question that matters most**: search results while building
this mentioned a "Premium Recurring Payment" feature and a webhook fired "for
recurring payments starting from the second charge" — which could mean Grow
*already* re-charges a saved token on its own schedule once one is saved,
making `grow-billing-cron` not just unverified but actively wrong to run
(it would double-charge every subscriber alongside Grow's own billing).
`CreateTransactionWithToken`'s existence suggests the opposite — a
call *this app* is meant to make itself, the same self-managed model
Cardcom used. This wasn't resolved because it needs an answer from Grow
directly, not more searching.

**Setting this up on a live project** (none of this can be done from here —
it needs the Grow and Supabase dashboards, so it's on whoever runs the
project, not something this repo can finish on its own):

1. Open a Grow account (business registration required — this is the part
   that needed a human, not the API). Get the **`pageCode`** and
   **`userId`** for it.
2. **Ask Grow directly**: does saving a card via `saveCardToken` on
   `createPaymentProcess` already enroll the account in automatic monthly
   billing on Grow's side, or does charging it again next month require an
   explicit call (e.g. `CreateTransactionWithToken`) from this app? The
   answer decides whether `grow-billing-cron` should run at all — see the
   warning in that function's own comment.
3. In the Supabase project's Edge Function secrets, set `GROW_PAGE_CODE`,
   `GROW_USER_ID`, and `GROW_PRICE_BASIC` / `GROW_PRICE_PRO` /
   `GROW_PRICE_MAX` (plain numbers, in ILS).
4. Deploy the four functions — `grow-checkout`, `grow-cancel`, and
   `grow-billing-cron` (or don't, per step 2) normally, and `grow-webhook`
   with `--no-verify-jwt`, since Grow calls it directly with no Supabase
   session to present.
5. Apply `supabase/migrations/20260824090000_grow_billing.sql` and
   `20260824090100_grow_billing_cron_schedule.sql` (schema, and the daily
   billing trigger — skip this second one, or run
   `select cron.unschedule('grow-daily-billing');` right after, if step 2's
   answer says Grow already handles recurring on its own).
6. Optional, now that GitHub Pages is live at
   `https://mayangabinet-create.github.io/-/`: set `GROW_ALLOWED_ORIGIN` on
   `grow-checkout` to that exact origin (no trailing slash). Until then it
   accepts any `https://` origin the browser itself sends for the
   post-checkout redirect — the worst a forged one buys is sending the
   caller's own browser to a page of their own choosing, since every call
   still only ever acts on the caller's own account.
7. **Before any of this touches a real card**: run one full checkout in
   Grow's test/sandbox environment if it offers one, and confirm — by
   actually watching `grow_pending_checkout`, `subscriptions`, and the
   `grow-webhook` function logs — that the callback really does arrive in
   the shape this code expects. This is the step the design above couldn't
   verify from outside Grow's dashboard.

Deleting an account with a live Grow subscription is refused by
`delete_own_account()` — cancel it from Account → Manage billing first (see
`20260824090000_grow_billing.sql`). There's nothing external left dangling
once the account is deleted: `grow-billing-cron` (if it turns out to be the
right design — see above) only ever charges a token it finds on a live
`subscriptions` row, so cascading that row away when the account goes *is*
what stops future charges — the block is about not losing a paid plan to a
misclick, not about an orphaned external charge.

One account can still try the tiers without paying: the plan dialog offers
debug buttons that call `debug_set_plan(new_plan)`, a Postgres function
(`supabase/migrations/20260813150000_debug_set_plan.sql`) that writes
`subscriptions` for real — quotas and models change — but checks the
*caller's own* email against `auth.users` inside the function, hardcoded,
before it will touch a row. A client can ask it for any plan; it cannot ask
on someone else's behalf. `app.js`'s `canDebugPlan()` only decides whether
the button is drawn, which is why the address is duplicated in both places —
`tests/pdf-pipeline.js` pins that the two agree.

## What's not done yet

- **GitHub Pages is live.** Enabled, 68+ successful deployments — the app is reachable
  at `https://mayangabinet-create.github.io/-/`.
- **Payments moved from Stripe to Cardcom to Grow.** Stripe does not support
  businesses registered in Israel; Cardcom does, but Grow's account onboarding was
  faster, so the integration moved again before either ever touched a real card.
  `grow-checkout` / `grow-webhook` / `grow-cancel` / `grow-billing-cron` are what's
  live now. All four are deployed, `delete_own_account()` checks `grow_token`, and
  the schema migrated — see *Payments* for the full design, including **the two
  things this move couldn't finish from here**: the request and response shapes were
  pieced together from a real third-party npm package and public search results, not
  Grow's own docs, which weren't reachable while building this — and it's genuinely
  unconfirmed whether `grow-billing-cron` should be running at all, since Grow's
  "Premium Recurring Payment" feature may already re-charge a saved token on its own
  schedule (in which case this function would double-charge every subscriber). Both
  need one live sandbox checkout, watched end to end, and a direct answer from Grow,
  before this is trusted with a real card.
- **Payments still won't charge a real card** until the Grow-side setup is done by
  hand: a Grow account (business registration — this is the part that needed a human
  either way), then `GROW_PAGE_CODE` / `GROW_USER_ID` / `GROW_PRICE_BASIC` /
  `GROW_PRICE_PRO` / `GROW_PRICE_MAX` as Edge Function secrets. See *Payments* for
  the full list — none of this can be done from here, it needs the Grow dashboard.
- **Tier verification against a live account.** `tests/tier-checks.js` covers the two
  things SQL can't: that a client sending 120,000 chars on Basic is clamped server-side,
  and that each tier really returns 10/12/15 concepts. Run it before enabling payments —
  it spends real API budget (~$0.75 for the Max run), so it isn't run automatically.
- **Analytics: deliberately deferred, not forgotten.** There is none — no cookies,
  no tracking, no third-party script — and `privacy.html` says so in those words.
  Adding Google Analytics is not a one-line change from here: it needs a real GA4
  measurement ID (nothing in this repo can invent one), `script-src` and
  `connect-src` widened to `googletagmanager.com` in `index.html`'s CSP, a consent
  banner to stay lawful under GDPR and Israeli law, and that sentence in the privacy
  policy rewritten. A cookieless counter (Plausible, Umami) would skip the banner and
  most of the policy rewrite. **Decide which before wiring anything** — shipping GA
  while the privacy policy denies it is worse than having no analytics at all.
- **Confirmation emails need custom SMTP.** Email confirmation is on, and Supabase's
  built-in mailer [only delivers to members of the project's
  team](https://supabase.com/docs/guides/auth/auth-smtp), a few an hour. Everyone else
  cannot finish signing up, or reset a password, until Authentication → SMTP points at a
  mail service (Resend, Brevo, ...). Authentication → URL Configuration must also list
  the site's address, or the link in the email leads elsewhere. Neither can be set from
  this repo.
- **Leaked password protection is off.** Supabase Auth can reject a password found in
  a known breach (checked against HaveIBeenPwned) and it is not turned on for this
  project. It is a toggle in the dashboard — Authentication → Providers → Email — not
  something a migration can reach.
- **No signup abuse protection.** New accounts get a 3-day trial automatically from
  just an email + password, with no CAPTCHA and no email confirmation gate found in the
  auth flow. The trial plan is capped (one course, 10 lessons, lifetime) and the quota
  is enforced server-side in `consume_ai_quota`, with unmetered work bounded separately
  by the daily free-call cap (see *Cost model*), so a single account can't run up an
  unbounded bill — but nothing here stops a script from creating many accounts to stack
  free trials. Worth adding (Supabase Auth supports hCaptcha/Turnstile natively) before
  publicizing the site, not after. Neither piece can be turned on from this repo — both
  need a human in two different dashboards, in this order:
  1. Get a site key + secret key from [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/)
     or [hCaptcha](https://www.hcaptcha.com/) (either works — Supabase Auth supports both).
  2. Supabase dashboard → Authentication → Attack Protection: paste the secret key,
     pick the matching provider, save.
  3. In `index.html`, add the provider's widget script/div near the auth form (Turnstile:
     `<div class="cf-turnstile" data-sitekey="…"></div>` plus its script tag — both need
     an entry in the CSP's `script-src`/`connect-src`/`frame-src`, which is currently
     locked to `'self'`, jsdelivr and the Tesseract language data host, so the exact
     origin the provider's docs list has to be added there too, not guessed).
  4. In `app.js`, the two calls this gates are at line ~9866 — `signUp({ email, password })`
     and `signInWithPassword({ email, password })` — each needs `options: { captchaToken }`
     added, reading the token the widget produced. Do steps 3–4 in the same change as
     step 2: turning on Attack Protection without a token flowing from the client fails
     every signup, not just abusive ones.
- **`privacy.html` and `terms.html` are drafts, not legal documents.** Written from what
  the app's code actually does (the external services it talks to, what each
  stores, that there's no tracking or ads), plus the account holder's own answers on
  contact address, age cutoff, and jurisdiction (Israel). Both now describe billing
  through Grow — what it stores, and the terms' renewal/cancellation/refund
  language — since that's no longer hypothetical. Neither document has been
  reviewed by a lawyer — that still needs to happen before either is relied on for
  anything, and the billing section in particular should be checked against
  whatever Israeli consumer-protection rules apply to recurring subscriptions
  before real charging starts.

Fixed while checking for exactly this kind of gap: every owner-scoped RLS policy
(`courses`, `progress`, `subscriptions`, `ai_usage`, `user_stats`, `material_reports`)
called `auth.uid()` directly, which Postgres re-evaluates per row scanned rather than
once per query — the standard fix, `(select auth.uid())`, changes nothing about who can
read what. `material_reports` had a foreign key with no covering index. And
`debug_set_plan` — already guarded by its own internal email check, so never actually
exploitable — still had a stray `EXECUTE` grant to `anon`, left over from Supabase's
default grant on newly created functions, which the original migration's
`revoke ... from public` didn't reach. All three in
`supabase/migrations/20260818090000_rls_perf_and_debug_grant_fix.sql`, applied to the
live project and confirmed clean against Supabase's own advisors.

A second pass, on the client this time, found something that actually mattered: four
places built an HTML attribute as `attr="${esc(value)}"` — the library grid's course
cards (aria-label, twice more on the rename/delete buttons) and the lesson breadcrumb.
`esc()` escapes by round-tripping a string through a text node, which is exactly right
inside an element's *text* — but a browser's HTML serializer never escapes a bare `"`
in text position, because a quote means nothing there. Used inside an attribute's own
quotes instead, that gap is the whole bug: a course titled `Biology" onmouseover="…`
closes the attribute early and opens a new one of its own. `escAttr()` — `esc()` plus
both quote characters — already existed for exactly this and was already used correctly
everywhere else; these four just used the wrong one. Fixed by swapping the call, proven
against a live page with Playwright (a course card carrying that exact payload renders
with five ordinary attributes and no `onmouseover`, confirmed via `getAttribute` rather
than trusted from a debug print), and guarded going forward: `tests/lesson-visuals.js`
now scans `app.js`'s own source for any double-quoted attribute interpolating a bare
`esc(...)` and fails if one exists, so the same mistake on a fifth call site fails a
test rather than shipping. Course titles turned out to be the one piece of this app
both stored and attacker-shaped — typed by the account that owns them, or landing
there from whatever a model made of an uploaded document — everything else
interpolated into an attribute anywhere in `app.js` turned out to be a number, a
boolean, an index, or one of the app's own fixed constant ids, none of which can
carry a quote character at all.
