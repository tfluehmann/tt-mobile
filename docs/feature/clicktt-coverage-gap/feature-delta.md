# Feature Delta: click-tt Coverage Gap

**Feature ID**: `clicktt-coverage-gap`
**Wave**: DISCOVER
**Date**: 2026-09-12
**Repo state**: branch `main` @ `879990c`
**Scope**: `client/` + `server/` only. `widgets/` and `widget-docs/` explicitly out of scope.

## Evidence standard for this wave — read before using any claim below

This wave was run under a declared constraint: **there is no external feedback channel** for this
product. No interviews, no issue tracker, no store reviews, no analytics. Evidence is limited to
(a) the codebase, (b) anonymous public pages on click-tt.ch, (c) the owner's judgement as
maintainer-and-player.

Consequences, stated plainly rather than worked around:

- No customer evidence was gathered, because none exists to gather. No interviews were conducted,
  no personas researched, no quotes collected. None are reported below.
- **Decision gates G1-G4 are NOT MET and are recorded as such.** They are not marked passed on
  substitute evidence. A truthful failed gate is the correct output here.
- The Opportunity Algorithm (`Importance + Max(0, Importance - Satisfaction)`) requires importance
  and satisfaction values sourced from 5+ interviews. Those inputs do not exist. Scores below are
  computed from a **declared proxy** and are labelled `[PROXY]` everywhere they appear. They rank
  options against each other; they do not validate any option.

Every claim carries a provenance tag:

| Tag | Meaning |
|-----|---------|
| `[CODE]` | Traced to a file:line in this repo. Verifiable now. |
| `[LIVE]` | Observed on an anonymous public click-tt.ch page. Fetch verified 2026-09-12. |
| `[JUDGEMENT]` | The owner's or this analysis's reasoning. Untested. Not evidence. |
| `[ASSUMPTION]` | Believed, unverified, and falsifiable. Test before relying on it. |

No authenticated click-tt page was accessed. The site root redirects to an OAuth login at
`ttch-id.liga.nu`; it was not followed.

## Wave: DISCOVER / [REF] Persona ID

**No researched persona exists.** What follows is a *structural sketch* inferred from what the
application's own surfaces presuppose. It is `[JUDGEMENT]`, carries no confidence, and must not be
cited downstream as a validated persona.

**P1 — Licensed club player (sketch, unvalidated)**

Inferred, with the surface that implies it:

- Holds a click-tt player profile, since the app's personalisation is literally a player-page href
  stored in `localStorage` `[CODE: client/src/lib/model.js:5, client/src/routes/player/index.js:22]`.
- Belongs to a club and one or more teams `[CODE: client/src/routes/home/index.js:128-155]`.
- Plays in one of nine regional associations `[CODE: client/src/routes/home/index.js:43-53]`.
- Is assumed to read German, since the UI is hardcoded German with no alternative
  `[CODE: client/src/components/app.js:43]`.

The last line is the interesting one: it is an assumption *encoded in the product*, not a finding.
See Opportunity O1.

**Segments the product currently cannot distinguish**: the system stores no user records at all
(see Constraint C1), so it has no notion of segments, cohorts, or returning users. Any
segment-by-job-to-be-done analysis is impossible from instrumentation and was not attempted.

## Wave: DISCOVER / [REF] Opportunity statement

**Framing**: this is a capability/data gap analysis, not customer development. The question is
"what does click-tt.ch expose that tt-mobile does not surface, and what does that make possible?"
Opportunities are derived from the delta between upstream capability and app coverage — not from
stated user need.

**Desired outcome (proposed, `[JUDGEMENT]`)**: a Swiss table-tennis player can resolve their own
match, team and rating context on a phone faster and more legibly than click-tt.ch's own pages
allow.

**A finding that shapes every opportunity below**: the gap is *not* "data is scraped but never
shown". Scraped fields are overwhelmingly rendered already — venue/locations at
`[CODE: client/src/routes/team/index.js:49]`, per-set scores at
`[CODE: client/src/routes/game/index.js:67]`, singles/doubles/seasons at
`[CODE: client/src/routes/player/index.js:169,197]` and
`[CODE: client/src/components/player-overview/index.js:91]`. The real gap is **click-tt surfaces
the scraper never requests at all**.

### Opportunity Solution Tree

```
Outcome: player resolves match/team/rating context on a phone, faster and more legibly than click-tt
  |
  +-- O1  French and Italian players get a German-only app  [PROXY 16] [no persistence]
  |     +-- S1a Thread preferredLanguage through the scraper
  |     +-- S1b Introduce client i18n; translate app-owned chrome
  |     +-- S1c Language switcher; default from navigator.language
  |
  +-- O2  Tournaments module is entirely uncovered           [PROXY 13] [no persistence]
  |     +-- S2a Scrape the tournament calendar, render as a list
  |     +-- S2b Surface tournaments filtered to the player's region
  |
  +-- O3  Win probability is computed but never shown        [PROXY 12] [no persistence]
  |     +-- S3a Show p(win) on an upcoming fixture's player pairing
  |     +-- S3b Show expected Elo delta for a prospective result
  |
  +-- O4  Season rollover requires a code change             [PROXY 11] [no persistence]
  |     +-- S4a Derive the current season instead of hardcoding it
  |     +-- S4b Drive the archive list from upstream rather than a literal array
  |
  +-- O5  Cross-device / historical / notified experience    [PROXY 10] [REQUIRES PERSISTENCE]
  |     +-- S5a Persistence + account model + scheduled ingest
  |     +-- S5b Cheaper partial: scrape past seasons on demand via existing links
  |
  +-- O6  click-tt's own Elo calculator is unsurfaced        [PROXY 6]  [no persistence]
  |     +-- S6a Link out to it
  |     +-- S6b Reimplement using the existing eloDiff function
  |
  +-- O7  Group-level player statistics (groupPortrait)      [PROXY 15] [no persistence]
  |     +-- S7a topRatingTotal -- Spieler-Rangliste (top-N singles)
  |     +-- S7b topRatingsDouble -- Doppel-Rangliste
  |     +-- S7d statisticOverview -- Bilanzuebersicht (every player, by team)
  |     +-- S7c Highlight the player's own row when "me" is set
  |
  +-- O8  displayTyp is never threaded -- CROSS-CUTTING ENABLER, not a feature
  |     +-- S8a Thread displayTyp {vorrunde|rueckrunde|gesamt} once
  |     +-- S8b Segmented control, reused by O7, O13 and the league route
  |     (unlocks 3 variants of every surface below it; do not rank against features)
  |
  +-- O9  Team contacts, captain and venues uncovered        [PROXY 5]  [no persistence]
  |     +-- S9a Scrape groupInfo?contentType=teamContacts
  |     +-- S9b Surface captain contact on the team page
  |
  +-- [Club level — 5 of 6 club sub-pages uncovered]
  |
  +-- O10 Club profile fields on an already-fetched page     [PROXY 7]  [no persistence]
  |     +-- S10a Add selectors for Kontaktadresse, Spiellokal, website URL
  |
  +-- O11 Licensed players of a club                          [PROXY 11] [no persistence]
  |     +-- S11a Scrape clubLicenceMembersPage; link rows to playerPortrait
  |
  +-- O12 Club officials with contact details                 [PROXY 7]  [GATED: privacy]
  |     +-- S12a Scrape clubMemberRoles -- owner decision required first
  |
  +-- O13 Stammspielermeldungen (lineup order)                [PROXY 13] [no persistence]
  |     +-- S13a groupPools -- whole league in one request (PRIMARY)
  |     +-- S13b clubPools -- one club at a time (fallback)
  |
  +-- O16 Zuschauer-Matrix (groupAttendances)                 [UNRESOLVED -- unscored]
  |     +-- content not established; needs a direct look before sizing
  |
  +-- O14 Club directory                                      [PROXY 5]  [no persistence]
  |     +-- S14a Scrape clubSearch?federation=STT
  |
  +-- O15 Captain is scraped today and never rendered         [PROXY 6]  [no persistence]
        +-- S15a Render the existing captain field -- no scraper change at all
```

### O1 — French- and Italian-speaking players are served a German-only interface

Statement: a player in Genève, Neuchâtel/Jura, Vaud or Ticino can read their own region's data on
click-tt.ch in their own language, but tt-mobile presents it only in German.

Evidence, independently fetch-verified 2026-09-12:

- click-tt.ch serves the same content in German, French and Italian via a `preferredLanguage`
  query parameter with values `German|French|Italian` `[LIVE]`. A `DE FR IT` switcher is present on
  every page, marked up as
  `<a data-language="French" href="...leaguePage?championship=NWTTV+26%2F27&preferredLanguage=French">FR</a>`
  `[LIVE]`.
- The switch is genuine, not a fallback. Group-page column headers render as `Rang / Mannschaft /
  Begegnungen / Spiele / Punkte` (DE), `rang / équipe / matches / jeux / points` (FR), `Rango /
  Squadra / Incontri / Partite / Punti` (IT), with identical row data across all three `[LIVE]`.
- The scraper never sets `preferredLanguage` — zero occurrences across the entire repository
  `[CODE: grep, whole repo]`. It therefore always receives the German default.
- The client hardcodes `lang: "de"` `[CODE: client/src/components/app.js:43]` and has no i18n.
  `translations` at `[CODE: client/src/routes/home/index.js:54]` is a one-entry label map
  (`{ STT: "Nationalliga" }`), not internationalisation.
- Four of the nine associations the app itself lists are in non-German-speaking regions: AGTT
  (Genève), ANJTT (Neuchâtel/Jura), AVVF (Vaud), TTVI (Ticino)
  `[CODE: client/src/routes/home/index.js:43-53]`. The app's own trophy list even carries the
  French spelling `"AVVF Coupe"` `[CODE: client/src/routes/home/index.js:61]` — the product already
  half-acknowledges the audience it does not serve.

**Constraint discovered during verification, and it materially limits this opportunity**: only UI
*chrome* is translated upstream. League and group names (`HE 1. Liga`, `HE 2. Liga Gr. 1`), category
headers (`Herren`, `Damen`, `Senioren O40`, `Veteranen O50`, `Jugend`) and team names remain German
on the French and Italian pages, because they are association-entered data rather than translated
strings `[LIVE]`. Weekday abbreviations do localize (`Mo` / `lun.` / `lun`); dates stay `dd.mm.yyyy`
`[LIVE]`. So a French-language build delivers a French *interface over partly German data*. That is
still a large improvement over a wholly German interface, but the brief should not promise a fully
French product. `[JUDGEMENT]`

Persistence required: **no.**

### O2 — The tournaments module is entirely uncovered

click-tt exposes a tournaments section: `Tournois 2026/27` (FR) / `Tornei 2026/27` (IT), alongside
`Compétitions` and `Coupe` `[LIVE]`. tt-mobile has no tournament surface of any kind — the scraper
exports no tournament function `[CODE: server/lib/scraper.js:840-853]`.

This corrects a prior negative finding; see Invalidated assumption IA-1 for why it was missed and
why that matters beyond tournaments.

Persistence required: **no** — it fits the existing scrape-and-render pattern exactly.

Caveat: the depth and structure of the tournament pages was not examined. Sizing this needs a spike.
`[ASSUMPTION]`

### O3 — Win probability already exists in code but is never shown to a player

`eloDiff` computes `pToWin = 1 / (1 + 10 ** ((eloB - eloA) / 200))`
`[CODE: server/lib/scraper.js:654-657]`. It is used only to project the Elo chart forward over
matches click-tt has not yet rated `[CODE: server/lib/scraper.js:634-642]`. The probability itself
is never surfaced.

The marginal cost of exposing "you vs this opponent: 62%" on a fixture is close to zero, because the
computation, the Elo values and the opponent pairing are all already in hand. `[JUDGEMENT]`

**Known limit, and where it could be fixed**: this works where the opponent is already known — a
past game, a player page. For an *upcoming team fixture* you know the opposing team, not which
player you will face on which board. O13 (`clubPools`, Stammspielermeldungen) is the lineup-order
data that would ground that, turning O3 from a retrospective curiosity into pre-match scouting. O3
is cheap on its own; O3 + O13 is the more valuable pairing. `[JUDGEMENT]`

Persistence required: **no.**

### O4 — Season rollover requires a code change and a redeploy

Two independent hardcoded literals govern the season:

- every league and trophy link is built with `+26%2F27` `[CODE: client/src/routes/home/index.js:70]`
- the archive list is a literal array beginning `"25/26"`
  `[CODE: client/src/routes/home/index.js:21-36]`

Both must be edited every summer. This is the mechanism behind the recurring `new season` commits
(`e4c2ddb`). It is maintainer pain rather than player value, but it is the most predictable
recurring cost in the system. `[JUDGEMENT]`

**Newly found: upstream publishes the archive itself.** `championshipArchive?federation=STT`
("Ergebnisarchiv") is click-tt's own results archive `[LIVE, page not fetched]`. That makes solution
S4b concrete rather than aspirational — the second literal (the archive array at
`client/src/routes/home/index.js:21-36`) can be replaced by scraping this page instead of maintaining
a hand-written list. The first literal (the `+26%2F27` season suffix) is a separate problem and this
does not obviously solve it; deriving the current season still needs its own answer. `[JUDGEMENT]`
Page structure is `[ASSUMPTION]` — verify before relying on it.

Persistence required: **no.**

### O5 — Anything cross-device, historical or notified

This is the expensive fork and the decision this brief exists to serve. Push notification of a
fixture, rating trend across seasons, a personal results digest, or simply "my team on my other
phone" all require what the system does not have: stored state.

But the cost is lower than it first appears, and this cuts against building it. Player season links
are **already scraped** (`seasons` in the player payload, rendered at
`[CODE: client/src/components/player-overview/index.js:91]`), so historical data is reachable
on demand by scraping a past season — no database required. Persistence is genuinely needed only
for notifications, cross-device identity and pre-computed trends. `[JUDGEMENT]`

Persistence required: **yes** — plus an account model and scheduled ingest. See Constraint C1.

### O6 — click-tt's own Elo calculator

The Italian navigation exposes `Calcolatore Elo` `[LIVE]`. The app has its own Elo chart already, so
coverage here is partial rather than absent, and O3 captures most of the available value more
cheaply. Listed for completeness; deprioritized.

Persistence required: **no.**

## The group sub-navigation is a parameter grammar, not a feature list

*Recorded after a corrected enumeration, 2026-09-12. This supersedes the partial list on which the
first versions of O7 and O8 were sized.*

The group level exposes **19 links** `[LIVE]`. They are not 19 features. They are a small orthogonal
grammar over five endpoint families, and reading them as a feature list is what made the earlier
sizing wrong:

| Endpoint family | Second axis | × `displayTyp` | Yields |
|-----------------|-------------|----------------|--------|
| `groupPage` | `displayDetail` ∈ {`table`, `meetings`} | × 3 | Tabelle, Spielplan |
| `groupPortrait?site=GroupPortraitPage` | `type` ∈ {`topRatingTotal`, `topRatingsDouble`, `statisticOverview`} | × 3 | Spieler-Rangliste, Doppel-Rangliste, Bilanzübersicht |
| `groupPools` | — | × 3 | Stammspielermeldungen |
| `groupAttendances` | — | × 3 | Zuschauer-Matrix |

`displayTyp` ∈ {`vorrunde`, `rueckrunde`, **`gesamt`**} `[LIVE]`. The `gesamt` value was missed in
the first enumeration.

**The consequence is a cost consequence, and it cuts across several opportunities.** One parameter,
threaded once, unlocks three variants of *every* surface beneath it. VR/RR is therefore not bespoke
work belonging to one opportunity — it is a shared dimension. O8 is re-framed accordingly (below),
and O7's cost is reduced because its three `type` values are one scraper function parameterised, not
three functions.

This also generalises: before sizing any click-tt surface, **look for the parameter axis first.**
Two of this brief's sizing errors came from treating parameters as features.

### O7 — Group-level player statistics and rankings

*Re-scored after the grammar correction: cost 5 → 4, scope widened to three `type` values.*

click-tt publishes per-group player statistics from a **different endpoint family** than the app
uses: `groupPortrait`, not `groupPage` `[LIVE]`. Three `type` values, each × three `displayTyp`
values — nine views from one scraper function:

- `type=topRatingTotal` — Spieler-Rangliste (top-N singles)
- `type=topRatingsDouble` — Doppel-Rangliste
- `type=statisticOverview` — **Bilanzübersicht**, newly found

**`statisticOverview` is the richest of the three and may make the others secondary.** Fetched and
verified: per-team sections, each listing every player, with columns `Rang`, `Name, Vorname`,
`Klassierung`, `Einsätze`, `Einzel/Doppel`, `gesamt`. Verbatim rows: `Spahiu, Belul | B13 | 2 | 2 |
5:1`; `Kreiner, Bruno | B13 | 2 | 2 | 4:2` `[LIVE]`. Names link to `playerPortrait`.

Where the Spieler-Rangliste is a top-N list, this is **every player in the league grouped by team** —
which is closer to what a player scouting an upcoming opponent actually needs, and it subsumes much
of the ranking's content. `[JUDGEMENT]`

Assessed as asked: **one opportunity, not two.** The three `type` values differ by one query
parameter over one endpoint family, and splitting them into separate opportunities would repeat
precisely the parameters-as-features error this section documents. They are separate *solutions*
(S7a, S7b, S7d) under one opportunity. Their content genuinely differs — top-N versus full roster —
so the choice of which to render first is a design question, not a scoping one. If only one ships,
`statisticOverview` is the stronger default. `[JUDGEMENT]`

The singles page was fetched and its structure confirmed: a table titled **"Top-Bilanzen"** with
columns `Top` (rank), `Name, Vorname`, `Mannschaft`, `gesamt` (win:loss, e.g. `5:1`), `+/-` (net
differential). Verbatim rows: `1 | Sill, Laurin | Basel II | 5:1 | +4`; `16 | Senn, Markus | Frick |
3:3 | 0` `[LIVE]`.

**Player names link to `playerPortrait`** — e.g.
`/cgi-bin/WebObjects/nuLigaTTCH.woa/wa/playerPortrait?federation=STT&season=2026%2F27&person=1825869&club=33048`
`[LIVE]`. That href shape is exactly what the app's existing player route already consumes
`[CODE: client/src/routes/player/index.js:28]`, so a ranking row links straight into a screen that
already works. This is the cheapest integration point in the whole gap set. `[JUDGEMENT]`

The gap is total:

- The scraper exports no `groupPortrait` function `[CODE: server/lib/scraper.js:840-853]`.
- `groupPortrait`, `Rangliste` and `type=topRating*` have **zero occurrences repo-wide**
  `[CODE: grep, case-insensitive, whole repo]`.
- `Doppel` appears in the client only as a tab on the *player* page
  `[CODE: client/src/routes/player/index.js:149]` — one player's own doubles results, not a league
  doubles ranking. These are different things and the app has only the former.

The Doppel-Rangliste page itself was **not fetched**; its column structure is `[ASSUMPTION]`,
presumed analogous to the singles table. Verify before building S7b.

Persistence required: **no** — pure scrape-and-render, same pattern as every existing surface.

### O8 — `displayTyp` is never threaded — a cross-cutting enabler, not a feature

*Re-framed after the grammar correction. It was previously sized as bespoke VR/RR work for the
league route; that was wrong.*

`displayTyp` ∈ {`vorrunde`, `rueckrunde`, `gesamt`} is **one parameter shared by every group-level
endpoint family** `[LIVE]`. Threading it once, plus one segmented control in the UI, yields three
variants of the table, the schedule, all three `groupPortrait` views (O7) and the lineup declarations
(O13).

**It should not be ranked against features, and its row in the prioritization table is marked
ENABLER rather than scored.** Ranking a shared parameter against the surfaces it multiplies would
double-count it: its value is almost entirely the value it adds to O7 and O13, not standalone. The
practical guidance is to build it as part of whichever `groupPage`/`groupPortrait` work happens
first, not as a separate item competing for a slot. `[JUDGEMENT]`

On its own — VR/RR splits of the league table — the value is genuinely modest and seasonal: the
aggregate view is what most players want mid-season, and VR/RR matters most at the half-way
boundary. `[JUDGEMENT]` That modest standalone value is exactly why it was mis-prioritised when
scored as a feature: cheap, low-value, and it floated up the cost-efficiency ranking.

Code-side gap:

- The league route has exactly two tabs, `Tabelle` and `Spielplan`
  `[CODE: client/src/routes/league/index.js:51-52]`.
- The `league` scraper reads only `h2:contains("Tabelle"):last` `[CODE: server/lib/scraper.js:158]`
  and `h2:contains("Spielplan")` `[CODE: server/lib/scraper.js:172]` — the aggregate view.
- `displayTyp` has zero occurrences repo-wide `[CODE: grep]`.
- Vorrunde/Rückrunde exist nowhere in client or server source as a user-facing concept
  `[CODE: grep of client/src and server/lib; the only hits were base64 font data]`. The sole trace is
  commit `f4ca65c` "handle leagues without rückrunde", which adjusted a fixtures selector
  `[CODE: server/lib/scraper.js:364]` — incidental robustness, not a feature.

Honest sizing caveat: the `displayDetail=table` pages may render a different heading structure than
the combined page, so the existing `h2:contains(...)` selectors may not transfer unchanged.
`[ASSUMPTION]` Value is also seasonal — the aggregate view is what most players want mid-season;
VR/RR matters most at the half-way boundary. `[JUDGEMENT]`

Persistence required: **no.**

### O9 — Team contacts, captain and venues

`groupInfo?contentType=teamContacts&championship=…&group=…` exposes contact addresses, captain and
playing venues `[LIVE]`. Coverage is partial rather than absent: the app already renders team
`locations` scraped from the team page `[CODE: client/src/routes/team/index.js:49]`, so the genuinely
new content is **captain and contact details**.

Flagged for the owner's decision rather than assumed: these are personal contact details of named
individuals. They are published on click-tt, but republishing them in a different product is a
choice with a privacy dimension, and one the owner should make deliberately rather than inherit as a
side effect of scraping. `[JUDGEMENT]` It sits oddly against a system that currently stores no
personal data at all (C1). O12 raises the same question at club level; both should be decided
together.

Persistence required: **no.**

## Club-level coverage: five of six sub-pages uncovered

click-tt exposes six club-specific sub-pages. The app uses two: `clubInfoDisplay?club=`
`[CODE: server/lib/scraper.js:237,243]` and `clubTeams?club=` `[CODE: server/lib/scraper.js:294,300]`.
The remaining five — `clubLicenceMembersPage`, `clubMemberRoles`, `clubPools`,
`clubFreeTimePassLicenceMembersPage`, `clubMeetings` — are untouched `[LIVE]`. Two federation-level
pages are also uncovered: `clubSearch?federation=STT` and `championshipArchive?federation=STT`.

**These are split into separate opportunities deliberately.** O11 (licensed players) carries no
contact data and is the same category of information the app already shows on team pages. O12 (club
officials) means republishing named volunteers' phone numbers and postal addresses. Collapsing them
into one "club data" item would smuggle the second past a decision that belongs to the owner.

### O10 — Club profile fields sit on a page the scraper already fetches

The cheapest item in this brief. "Kontaktadresse" (club postal address), "Spiellokal 1" (venue) and
the club website URL are section content on `clubInfoDisplay` `[LIVE]` — **the page
`club()` already requests on every club view** `[CODE: server/lib/scraper.js:243]`, from which it
currently extracts only Rückschau and Vorschau `[CODE: server/lib/scraper.js:248-290]`.

Cost is therefore additional selectors on an existing request: no new endpoint, no extra round trip,
no new failure mode beyond the selectors themselves. `[JUDGEMENT]` Partial overlap: venue already
appears at *team* level `[CODE: client/src/routes/team/index.js:49]`; this is the club-level address
and website, which do not.

Persistence required: **no.**

### O11 — Licensed players of a club

`clubLicenceMembersPage?club=` lists a club's licensed players — 130 rows for TTC Basel `[LIVE]`.
Columns: classification ranking, player name (**hyperlinked to `playerPortrait`**), licence number,
series/category, nationality. Classifications run A19→D1; series span U11–U19, active, and O40–O70
`[LIVE]`.

**No contact data appears on this page** — no address, phone, email or date of birth `[LIVE]`. It is
the same category of information the app already displays on team pages (name, classification), at
club scope rather than team scope.

As with O7, the player links are `playerPortrait` hrefs the existing player route already consumes
(VA-13), so rows integrate into a working screen at no extra cost. `[JUDGEMENT]`

Persistence required: **no.**

### O12 — Club officials, with published contact details — GATED

`clubMemberRoles?club=` lists Vereinsfunktionäre. Columns: `Name, Vorname`, **`E-Mail/Telefon`**,
**`Anschrift`**. Roles observed: Präsident, Finanzchef, Technischer Verantwortlicher,
Nachwuchsverantwortlicher `[LIVE]`.

**This page publishes personal contact details of named volunteers — mobile numbers and postal
addresses.** That is a different category of data from everything else in this brief, and this
opportunity is recorded as **gated, not prioritised**: it should not be built on the strength of
being technically easy.

The considerations, stated so the owner can decide rather than inherit: the data is already public
on click-tt, but republication in a second product broadens its reach, removes it from the context
it was published in, and would place personal data in a system whose defining property today is that
it stores none (C1). These are volunteers in an amateur sport, not public figures. `[JUDGEMENT]`
This is a decision for the owner alongside O9 — see open question 6. **No recommendation is offered
here.**

Persistence required: **no** (but note that caching personal data, even for 10 minutes, is a
different proposition from caching league tables).

### O13 — Stammspielermeldungen: the lineup order behind who you actually play

*Primary endpoint corrected: group level, not club level.*

**`groupPools` + `displayTyp` (PRIMARY)** — returns the lineup declarations for **every team in a
league in one request** `[LIVE, structure not fetched]`. This is strictly better than the club-level
endpoint for opponent scouting: one call per league rather than one per club, and it sits in the same
parameter grammar as O7, so it shares the `displayTyp` enabler (O8).

**`clubPools?club=` (FALLBACK)** — "Stammspielermeldungen und Bilanzen", one club at a time
`[LIVE, page not fetched]`. Retained as a fallback and for club-scoped views.

These are the nominated regular-player declarations that govern lineup order, which is what
determines who a player actually faces on which board.

This connects to O3 and strengthens it. O3 surfaces a win probability, but **assumes you already
know your opponent** — on a team fixture you do not; you know the opposing team. `groupPools` is
where that assumption could be grounded, turning "you vs this named player: 62%" from a player-page
curiosity into a pre-match scouting surface. `[JUDGEMENT]`

Structure is `[ASSUMPTION]` — neither page was fetched. Evidence strength stays 5, the lowest of any
non-O5 item; the group-level correction improves cost and value, not evidence. Verify before
committing to the O3 connection, which is the main reason this ranks as high as it does.

Persistence required: **no.**

### O14 — Club directory

`clubSearch?federation=STT` ("STT-Vereine" / "Vereine") is a federation-wide club directory
`[LIVE, page not fetched]`. Coverage is partial: the app has search, but `search()` resolves
*person* names via firstname/lastname `[CODE: server/lib/scraper.js:749-755]` — it is a player
search, not a club directory. Browsing clubs is therefore genuinely absent, though finding a known
club is partly served today.

Structure `[ASSUMPTION]` — not fetched. Lowest value in the club set.

Persistence required: **no.**

### O16 — Zuschauer-Matrix — `[UNRESOLVED]`, deliberately unscored

`groupAttendances` + `displayTyp` `[LIVE]`. An 8×8 home-versus-away team grid with `Gesamt`/`Schnitt`
(total/average) summary columns and the diagonal marked `***`.

**The page content is not established and this is recorded as unresolved, not as a finding.** The
fetch reported cells containing values like `25.01` and `13.02`, described as attendance figures in
date format — which is self-contradictory. Those read as dates (25 January, 13 February), not
spectator counts. Either the grid is a fixtures matrix, or attendance figures sit elsewhere on the
page and were conflated with fixture dates during summarisation.

**No value, evidence or cost score is offered, and it does not appear in the prioritization
ranking.** Scoring it would give a number to something whose content nobody has established. It
needs a direct look — raw HTML, not a summary — before anyone sizes it. See IA-7 for why that
distinction is now a standing methodological rule rather than a one-off caution.

Persistence required: unknown — cannot be assessed until the content is.

### O15 — Captain is already scraped and never rendered

`clubTeams()` extracts a `captain` field for every team `[CODE: server/lib/scraper.js:312]`. The
string `captain` does not appear anywhere in `client/src` `[CODE: grep, zero hits]`. The data is
already in the payload the client receives, and is discarded.

Displaying it requires **no scraper change and no additional request** — the smallest change in this
brief. Note it is the captain's *name* only; contact details are the separate, gated question (O9,
O12).

**This corrects VA-9**, which claimed the gap is unrequested surfaces rather than scraped-but-unshown
fields. That claim was recorded at Medium confidence with the caveat that no field-by-field audit had
been done. Here is a counterexample, found by grepping one field. VA-9 is downgraded accordingly and
a full field-level audit is added to the pre-requisites — there may be more.

Persistence required: **no.**

## Wave: DISCOVER / [REF] Validated assumptions

"Validated" here means **verified against code or a live public page**. It does not mean validated
with users — nothing in this wave was.

| ID | Assumption | Confidence | Evidence |
|----|-----------|-----------|----------|
| VA-1 | click-tt serves DE/FR/IT of the same content via `preferredLanguage=German\|French\|Italian` | High | `[LIVE]` fetch-verified; switcher markup quoted above |
| VA-2 | The scraper never requests a language; the client is hardcoded German | High | `[CODE]` zero repo-wide hits for `preferredLanguage`; `client/src/components/app.js:43` |
| VA-3 | The app already serves four non-German-speaking associations | High | `[CODE: client/src/routes/home/index.js:43-53,61]` |
| VA-4 | Only upstream chrome is translated; league/group/team names stay German | High | `[LIVE]` group page compared across three languages |
| VA-5 | The only persisted data in the system is a three-column `club` table | High | `[CODE: server/lib/models.js:3; server/migrations/20201031095251_club_table.js]` |
| VA-6 | `GET /clubPreview` is a dead route that 500s | High | `[CODE]` registered `server/lib/index.js:56`, absent from exports `server/lib/scraper.js:840-853`, so `scraper["clubPreview"]` is `undefined` |
| VA-7 | A win-probability function exists but is used only for chart projection | High | `[CODE: server/lib/scraper.js:654-657, 634-642]` |
| VA-8 | Season is hardcoded in two places, requiring an annual edit | High | `[CODE: client/src/routes/home/index.js:70, 21-36]` |
| VA-9 | ~~Scraped data is largely rendered; the gap is unrequested surfaces, not unused fields~~ **Downgraded — partly false** | **Low** | Mostly true, but `captain` is scraped `[CODE: server/lib/scraper.js:312]` and never rendered `[CODE: grep of client/src, zero hits]`. One counterexample found from one grep; no field-by-field audit has been done, so the true count is unknown. See O15. |
| VA-10 | Test coverage is thin: one server test file; the client "test" script runs only `eslint src` | Medium | `[CODE: server/lib/scraper.test.js]`; reported by team lead, spot-checked not re-run |
| VA-11 | click-tt exposes VR/RR table and schedule variants via `displayTyp` + `displayDetail`; the app requests only the aggregate | High | `[LIVE]` four variants enumerated; `[CODE: server/lib/scraper.js:158,172; client/src/routes/league/index.js:51-52]`; `displayTyp` zero repo-wide |
| VA-12 | click-tt publishes per-group singles and doubles rankings via a separate `groupPortrait` endpoint; the app has no ranking surface | High | `[LIVE]` "Top-Bilanzen" columns and rows verified; `[CODE]` no `groupPortrait` export at `server/lib/scraper.js:840-853`, zero repo-wide hits |
| VA-13 | Ranking rows link to `playerPortrait` hrefs the app's player route already consumes | High | `[LIVE]` href quoted in O7; `[CODE: client/src/routes/player/index.js:28]` |
| VA-14 | Vorrunde/Rückrunde is not a user-facing concept anywhere in the codebase | High | `[CODE]` grep of `client/src` and `server/lib`; only base64 font-data false positives |
| VA-15 | click-tt exposes six club sub-pages; the app uses two | High | `[LIVE]` six enumerated; `[CODE: server/lib/scraper.js:243 (clubInfoDisplay), :300 (clubTeams)]` |
| VA-16 | `clubInfoDisplay` is already fetched on every club view, and only last/next matches are extracted from it | High | `[CODE: server/lib/scraper.js:237,243,248-290]` |
| VA-17 | `clubLicenceMembersPage` carries no contact data; `clubMemberRoles` publishes phone numbers and postal addresses | High | `[LIVE]` columns of both verified |
| VA-18 | `captain` is scraped but rendered nowhere in the client | High | `[CODE: server/lib/scraper.js:312]`; grep of `client/src` returns zero hits |
| VA-19 | The app's existing search resolves person names, not clubs | High | `[CODE: server/lib/scraper.js:749-755]` firstname/lastname |
| VA-20 | The group sub-navigation is a parameter grammar: 19 links over 5 endpoint families × `displayTyp` × a second axis | High | `[LIVE]` re-enumeration 2026-09-12; supersedes the earlier 9-link list |
| VA-21 | `displayTyp` accepts `gesamt` as well as `vorrunde`/`rueckrunde` | High | `[LIVE]` |
| VA-22 | `type=statisticOverview` (Bilanzübersicht) lists every player grouped by team, richer than the top-N ranking | High | `[LIVE]` columns `Rang`/`Name, Vorname`/`Klassierung`/`Einsätze`/`Einzel/Doppel`/`gesamt`; rows quoted in O7 |
| VA-23 | `groupPools` exists at group level, returning all teams' lineup declarations in one request | Medium | `[LIVE]` link verified; **page structure not fetched** |

Confidence scale: High = directly verified this wave. Medium = verified in part, or reported and
consistent with what was checked. No assumption here is user-validated.

## Wave: DISCOVER / [REF] Invalidated assumptions

| ID | Assumption held at wave start | Verdict | Evidence |
|----|------------------------------|---------|----------|
| IA-1 | "click-tt has no tournament or ranking-list module on public navigation" | **Invalidated** | `[LIVE]` `Tournois 2026/27` (FR), `Tornei 2026/27` (IT), plus `Archivio dei risultati` and `Calcolatore Elo` in the IT nav |
| IA-2 | "A parameter-less click-tt page shows the same navigation as any other" | **Invalidated** | `[LIVE]` the bare URL returns an **empty** nav block (450 chars, no menu items) and `lang="en"`; adding `&preferredLanguage=German` returns a full menu |
| IA-3 | "The player page's two sequential scrapes could simply be parallelized" | **Invalidated** | `[CODE: client/src/routes/player/index.js:29-35,44-47]` each call supplies the other's href (`data.eloHref`, `elo.playerHref`); the dependency is genuine in both branches |
| IA-4 | "Surveying the association and league levels characterised click-tt's league coverage" | **Invalidated** | `[LIVE]` the `groupPage` level carries a sub-navigation neither survey examined: VR/RR splits, singles and doubles rankings on a separate `groupPortrait` endpoint, and team contacts via `groupInfo` |
| IA-5 | "The club level is covered — the app scrapes club pages already" | **Invalidated** | `[LIVE]` six club sub-pages exist; the app uses two `[CODE: server/lib/scraper.js:243,300]`. Plus `clubSearch` and `championshipArchive` at federation level |
| IA-6 | "The gap is unrequested surfaces, not scraped-but-unshown fields" (VA-9 as originally stated) | **Partly invalidated** | `[CODE]` `captain` scraped at `server/lib/scraper.js:312`, zero references in `client/src`. See O15 |
| IA-7 | "Having fetched the group page, its sub-navigation had been enumerated" | **Invalidated** | `[LIVE]` re-enumeration found 19 links where 9 were reported: `displayTyp=gesamt`, `type=statisticOverview`, `groupPools` and `groupAttendances` were all missed on a page that had already been fetched |
| IA-8 | "The group sub-navigation is a list of features" | **Invalidated** | `[LIVE]` it is an orthogonal parameter grammar — 5 endpoint families × `displayTyp` (3) × a second axis. O7 and O8 were both mis-sized as a result |

IA-1 and IA-2 are the same finding and it is the most operationally useful result of this wave:
**the parameter-less variant of every click-tt page hides the navigation menu.** Because the scraper
never sets `preferredLanguage` `[VA-2]`, tt-mobile has only ever seen the nav-less rendering of
click-tt. Any future survey of "what else does click-tt offer?" that fetches without the parameter
will under-report upstream capability in exactly the way this one did. Setting the parameter is
therefore both the O1 mechanism and the precondition for trustworthy gap analysis.

IA-3 matters for sizing: the player-page stall is not a free fix. A combined server endpoint would
save one client-to-server round trip but still perform two sequential upstream scrapes.

**IA-4 and IA-5 are the third and fourth misses of the same family, and that pattern is now the
finding.** Four attempts to characterise click-tt's surface have each under-reported it, for
different reasons each time: fetching without `preferredLanguage` hid the navigation (IA-1/IA-2);
surveying the association and league levels missed a sub-navigation one level down (IA-4); and the
club level turned out to have six sub-pages where the app uses two (IA-5). Every miss was found
because someone happened to look somewhere new — never because a method guaranteed coverage.

The conclusion is not "we now have the list". It is that **no systematic enumeration has ever been
performed, and the current inventory should be treated as a floor, not a census.** Registered as
standing constraint C7. Every "click-tt does not have X" statement in this brief inherits it —
including the confident ones.

**IA-6 extends the pattern inward.** The same blind spot exists on our own side of the boundary: one
grep found a scraped field the client silently discards. The surveys have under-reported both what
click-tt offers *and* what the app already receives.

**IA-7 is the fifth instance and introduces a mechanism the earlier four do not share — worth
stating separately because it will recur.** The earlier misses came from not looking (wrong URL
form, wrong level, wrong entity). This one came from *looking and being told less than was there*: a
summarising fetch silently dropped sub-navigation items from a page that had been retrieved in full.

The rule that follows: **"I fetched that page" is not evidence of having enumerated it.** A summary
is lossy in ways the reader cannot see, and it fails silently — there is no gap where the dropped
items were. Enumeration claims need the raw document, or an explicit count that can be checked.
Anything derived from a summarised fetch should carry that provenance, and O16 is recorded as
`[UNRESOLVED]` for exactly this reason: its reported content is internally contradictory, which is
what a lossy summary looks like when you are lucky enough to notice.

**IA-8 is the costly one.** Reading the sub-navigation as a feature list rather than a parameter
grammar mis-sized two opportunities in opposite directions: O8 was inflated into bespoke work when it
is one shared parameter, and O7 was under-scoped to two of its three `type` values. Both are
re-scored. The general lesson is recorded above the O7 section: **look for the parameter axis before
sizing any click-tt surface.**

## Wave: DISCOVER / [REF] Dropped options

| Option | Why dropped |
|--------|------------|
| User interviews, personas, JTBD from research | No feedback channel exists. Fabricating them was explicitly out of bounds and would have poisoned every downstream wave. |
| Analytics-driven segmentation | The system stores no user data (C1). There is nothing to segment. |
| Anything behind click-tt authentication | The root redirects to OAuth at `ttch-id.liga.nu`. Not accessed. Only anonymous pages are legitimate evidence here. |
| `widgets/` and `widget-docs/` coverage | Out of scope by instruction — different audience (club websites). |
| Treating known defects as opportunities | `clubPreview` 500, scraper fragility and the player-page stall are defects. They shape cost; they are not opportunities to validate. |
| Full French/Italian product parity as an O1 goal | Upstream leaves league, group and team names in German (VA-4). Promising parity would be promising something upstream cannot supply. |
| Elo calculator reimplementation (S6b) | O3 captures most of the value at lower cost. |

## Wave: DISCOVER / [REF] Decision gate G1-G4 status

**All four gates: NOT MET.** No gate should be reported as passed downstream.

| Gate | Requirement | Status | Reason |
|------|------------|--------|--------|
| **G1** Problem to Opportunity | 5+ interviews, >60% pain confirmation, problem in customer words, 3+ examples | **NOT MET** | Zero interviews. No customer words exist to quote. The problem is inferred from a capability gap, not confirmed by anyone who has it. |
| **G2** Opportunity to Solution | OST complete, top 2-3 score >8 from interview-derived importance/satisfaction, team aligned | **NOT MET** | OST is complete and opportunities exceed 8 on the proxy scale — but the scoring inputs are not interview-derived, so the threshold is not satisfied as specified. Team alignment not established. |
| **G3** Solution to Viability | 5+ users tested, >80% task completion, usability validated | **NOT MET** | No prototype built, no user tested. Not attempted. |
| **G4** Viability to Build | Lean Canvas complete, 4 big risks addressed, stakeholder sign-off | **NOT MET** | No Lean Canvas. Of the four risks, only Feasibility has evidence (the codebase). Value, Usability and Viability are untested. |

**Four Big Risks:**

| Risk | Status | Basis |
|------|--------|-------|
| Value — will players want this? | **Untested** | No evidence either way for any opportunity. |
| Usability — can players use it? | **Untested** | Nothing prototyped. |
| Feasibility — can it be built? | **Partly evidenced** | O1-O4 fit existing patterns `[CODE]`. O5 does not — it needs new infrastructure. |
| Viability — does it work as a business? | **Not applicable as posed** | Unofficial non-commercial client. The real viability constraint is maintainer time, not revenue. |

**Consequence for handoff**: the peer-review-and-handoff path to `product-owner` requires Phase 4
completion. Phase 4 cannot complete. This brief is therefore **an evidence package, not a validated
discovery handoff**, and should be consumed as input to a scoping decision rather than as a
green-lit requirements source.

**What would change this**: G1 needs the thing that does not exist — contact with players. The
cheapest honest route is a feedback path in the app itself (O1 ships to a French-speaking audience
that currently has no voice; a single "does this help?" link would create the first channel). Until
then, every opportunity here remains a hypothesis.

## Wave: DISCOVER / [REF] Constraints established

**C1 — The system is a stateless scraping proxy. This is the governing constraint.**
The only persisted data in the entire system is a `club` table with three columns (`id`, `name`,
`logo`) `[CODE: server/lib/models.js:3; server/migrations/20201031095251_club_table.js]`. Everything
else is scraped live per request and cached 10 minutes via `apicache`, disabled in development
`[CODE: server/lib/index.js:46-48]`. "Me" is not an account — it is one href string in
`localStorage` `[CODE: client/src/lib/model.js:5]`. Any feature needing history, trends,
notifications or cross-device state requires a new persistence layer, a scheduled ingest and an
account model.

**C2 — The scraper is demonstrably fragile against upstream change.**
Breakage recurs: `f4ca65c` (leagues without Rückrunde), `e4c2ddb` (new season), `70fd0b1` (new Elo
scale). Coverage is one server test file, and the client's `test` script runs `eslint src` — a
linter, not a test `[VA-10]`.

**C3 — C1 and C2 interact, and the interaction is the argument against persistence.**
A live scrape that breaks fails visibly, in front of one user, at the moment of use. A *scheduled
ingest* that breaks fails silently at 03:00 and quietly serves stale or wrong data until someone
notices. Adding a scheduled ingest on top of a scraper with this breakage history converts loud
failures into quiet ones, against a maintenance budget of one part-time maintainer. `[JUDGEMENT]`

**C4 — Upstream translates chrome only.** League, group, category and team names remain German in
all three languages `[VA-4]`. Bounds O1.

**C5 — Anonymous access only.** No authenticated click-tt surface may be used as evidence or as a
data source.

**C6 — Unofficial client.** tt-mobile has no agreement with Swiss Table Tennis that was examined in
this wave. Scraping volume, caching behaviour and any notification feature carry a relationship risk
that is unassessed. `[ASSUMPTION]` — flagged, not evaluated; it sits outside a code-and-fetch
analysis but belongs in any decision to expand scraping materially.

**C7 — Neither side of the boundary has been systematically enumerated. The inventory in this brief
is a floor, not a census.**
*Strengthened after a fifth instance.* Five successive surveys each under-reported upstream
capability (IA-1, IA-2, IA-4, IA-5, IA-7), and every gap was found by accident rather than by
method. Four distinct causes now, and the fourth is the one to watch:

1. Requests without `preferredLanguage` return a navigation-free page.
2. Sub-navigations exist below the levels surveyed (`groupPage` → `groupPortrait`, `groupInfo`).
3. Entity-level pages have sub-pages of their own (six club pages, two used).
4. **A summarising fetch silently drops items from a page that was retrieved in full** (IA-7). This
   one is different in kind: it produces a *confident, wrong* inventory rather than an obviously
   absent one, and it leaves no gap where the dropped items were.

Cause 4 means **"I fetched that page" is not evidence of having enumerated it.** Enumeration claims
need the raw document or a checkable count. O16 is held `[UNRESOLVED]` under this rule.

**Practical consequence: no negative claim in this brief — any "click-tt does not offer X" — is safe
to rely on.** Positive claims are verified; negative ones are merely un-found.

The constraint now cuts both ways. IA-6 showed the same blind spot on our own side: `captain` is
scraped and discarded, found by one grep with no audit behind it. So **"the app does not have X" is
also unreliable** — some of it may already be in the payload.

Closing this needs two passes, both in Tier-2: a deliberate upstream crawl with the language
parameter set at every level and into every sub-page (E5), and a field-level audit of what the
scraper already returns versus what the client renders (E12). Both should precede any strategic
commitment that depends on knowing the true size of the gap — including, note, the persistence
decision in D4, since a smaller real gap strengthens the case for sharpening and a larger one does
not obviously change it.

## Wave: DISCOVER / [REF] Pre-requisites

Before any build:

1. **Set `preferredLanguage` on scraper requests** — precondition for O1, and for any further gap
   analysis being trustworthy at all (IA-1, IA-2).
2. **Spike the tournament pages** — structure and depth unknown; O2 cannot be sized without it.
   Fetch a Doppel-Rangliste page at the same time; its structure is assumed, not verified (O7).
3. **Enumerate click-tt systematically** (Tier-2 E5) — raised in priority by C7. Five surveys have
   each under-reported the platform. Until a deliberate crawl is done with `preferredLanguage` set at
   every level and into every entity sub-page, the opportunity set here is a floor and further
   O-numbers should be expected. **Enumerate from raw HTML, not from summaries** (IA-7), and record
   link counts so the enumeration can be checked rather than trusted.
3b. **Resolve O16** — fetch `groupAttendances` directly and establish what the matrix contains. It is
   currently the only item whose content is unknown rather than merely unfetched.
4. **Audit scraper output against client rendering** (Tier-2 E12) — `captain` is scraped and
   discarded (O15, IA-6). That was found by one grep, not an audit. Cheap to run, and it may convert
   further items from "build this" to "render this".
5. **Decide persistence: yes or no.** Recommendation below. Everything in O5 blocks on it; **nothing
   in O1-O4 or O6-O15 does.**
6. **Decide the personal-data question** (O9, O12) before either is scheduled. It gates work that is
   otherwise cheap, which is exactly why it should be decided deliberately rather than at
   implementation time.
7. **Fix `GET /clubPreview`** — either export a `clubPreview` scraper function or remove the route
   from `[CODE: server/lib/index.js:56]`. It 500s today. Per "replace, don't deprecate", removal is
   the default unless the endpoint is wanted.
8. **Establish any feedback channel** — the binding constraint on this entire wave. Without one, the
   next discovery run reaches exactly these limits again.
9. **Add a scraper test before touching the scraper** — C2 makes this a precondition, not a
   follow-up. Doubly so now: the club-level opportunities add five new scrape targets to a scraper
   with a demonstrated breakage history.

## Wave Decisions Summary

### Decisions

**[D1] This wave is recorded as a capability gap analysis, not product discovery.**
No interviews, personas, quotes or user research were fabricated to satisfy gate criteria.
Rationale: fabricated evidence would propagate into DISCUSS and DESIGN as though it were real, and
no downstream reader could tell the difference.

**[D2] Gates G1-G4 are recorded NOT MET.**
A truthful failed gate is the correct output when the evidence to pass it does not exist.

**[D3] Opportunity scores are `[PROXY]` and cannot satisfy G2.**
The Opportunity Algorithm needs interview-derived importance and satisfaction. Proxy inputs are
declared below. They rank options; they validate nothing.

**[D4] Recommendation — sharpen the existing app; defer the persistence layer.**
This is the decision the brief was commissioned to inform. Grounds:
- The opportunity with the strongest structural evidence (O1) needs no persistence.
- **Fourteen of the fifteen identified opportunities need no persistence.** O5 remains the sole
  exception. The near-term backlog is unblocked without a database, and has grown with every round
  of evidence rather than shrinking.
- Historical data is partly reachable already via scraped season links, weakening the main pull
  toward a database `[CODE: client/src/components/player-overview/index.js:91]`.
- C3 is the decisive argument: scheduled ingest over a fragile scraper turns visible failures into
  silent ones, against a one-maintainer budget.
- Persistence also brings an account model and personal-data handling to a project that today
  stores no user data at all (C1) — a step-change in obligation for a hobby project.

**Confidence, split — because the two halves of this recommendation are not equally supported:**

- *Sequencing* (do the no-persistence work first): **High**, raised again from Medium-High. Three
  rounds of evidence have added nine no-persistence opportunities (O7-O15) and zero new
  persistence-requiring ones. The runway of valuable work needing no database is now long enough that
  the persistence question need not be answered for some time. This half rests on verified evidence
  and the trend across rounds is one-directional.
- *The long-run judgement that persistence is not needed*: **Low-Medium**, unchanged. O5's value is
  entirely untested. Nothing found this wave bears on whether players want notifications; the new
  evidence expanded the alternative, it did not weaken O5's case on its own merits.

The caveat from the first revision stands undiminished: if notification value turned out to be the
one thing players care about, D4 would be wrong, and **nothing available in this wave could detect
that.** C7 adds a second limit — the upstream surface is not fully enumerated, so the opportunity
set itself may still be incomplete.

**[D5] Ship O1 first, and use it to create the missing feedback channel.**
O1 has the strongest evidence, needs no persistence, and reaches an audience that currently has no
way to be heard. Pairing it with a feedback link is the cheapest route out of the constraint that
made G1 unmeetable.

### Prioritization — (player value x evidence strength) / cost

Scoring inputs are `[PROXY]`, declared here rather than implied:
- **Player value (1-10)**: `[JUDGEMENT]` — reasoned from breadth of audience affected and depth of
  gap. Not measured.
- **Evidence strength (1-10)**: defensible — how directly the gap is verified by `[CODE]`/`[LIVE]`.
- **Cost (1-10)**: `[JUDGEMENT]` — implementation effort against existing patterns. Not estimated
  in hours.

Sorted by ratio. The final column is the Opportunity Algorithm score, which ignores cost.

| # | Opportunity | Value | Evidence | Cost | Ratio | Persistence | Opp. Algorithm `[PROXY]` |
|---|-------------|-------|----------|------|-------|-------------|--------------------------|
| O10 | Club profile fields (already-fetched page) | 5 | 9 | 1 | **45.0** | No | 7 (I=5, S=3) |
| O15 | Render the already-scraped captain | 3 | 10 | 1 | **30.0** | No | 6 (I=4, S=2) |
| O3 | Win probability surfaced | 6 | 9 | 2 | **27.0** | No | 12 (I=7, S=2) |
| O7 | Group player statistics (3 `type` values) | 8 | 9 | 4 | **18.0** | No | 15 (I=8, S=1) |
| O11 | Licensed players of a club | 6 | 9 | 3 | **18.0** | No | 11 (I=6, S=1) |
| O1 | FR/IT multilingual | 8 | 10 | 5 | **16.0** | No | 16 (I=9, S=1) |
| O4 | Season rollover automation | 4 | 10 | 3 | **13.3** | No | 11 (I=6, S=1) |
| O13 | Stammspielermeldungen (`groupPools`) | 7 | 5 | 3 | **11.7** | No | 13 (I=7, S=1) |
| O2 | Tournaments coverage | 7 | 8 | 6 | **9.3** | No | 13 (I=7, S=1) |
| O9 | Team contacts (group level) | 3 | 8 | 3 | **8.0** | No | 5 (I=4, S=3) |
| O6 | Elo calculator | 3 | 7 | 3 | **7.0** | No | 6 (I=4, S=2) |
| O14 | Club directory | 3 | 6 | 3 | **6.0** | No | 5 (I=4, S=3) |
| O5 | History / trends / notifications | 7 | 3 | 9 | **2.3** | **Yes** | 10 (I=6, S=2) |
| O8 | `displayTyp` threading | — | 9 | 2 | **ENABLER** | No | — |
| O12 | Club officials + contact details | — | 9 | 3 | **GATED** | No | — |
| O16 | Zuschauer-Matrix | — | — | — | **UNRESOLVED** | ? | — |

Three items are deliberately unscored, for three different reasons:

- **O8 is an enabler**, not a feature. Its value is almost entirely the value it adds to O7 and O13;
  ranking it against them would double-count. Build it as part of whichever group-level work goes
  first. *(Previously scored 15.0 and ranked third — that was the parameters-as-features error.)*
- **O12 is gated** on a decision that is not about cost. See open question 6.
- **O16 is unresolved** — its content has not been established, so any score would be invented.

**The two rankings disagree, and the disagreement is now the most useful thing in this table.** The
ratio divides by cost, so it systematically rewards cheap-and-small over valuable-and-large. With
fifteen items the distortion is stark:

- By ratio: **O10 (45), O15 (30), O3 (27), O7 (18), O11 (18), O1 (16)**
- By opportunity score, cost ignored: **O1 (16), O7 (15), O2 (13), O13 (13), O3 (12), O4 (11),
  O11 (11)**

O10 and O15 top the ratio while ranking tenth and twelfth by value. They are near-free, not
important. Read literally, the ratio says "spend the next session adding selectors to a page you
already fetch" — which is a reasonable afternoon and a poor quarter.

The honest reading: **O10 and O15 are worth doing because they are nearly free, not because they
matter.** Bundle them into whatever else is being touched rather than treating them as a plan.

**O1 and O7 can no longer be separated by these numbers, and the brief should stop implying they
can.** O1 scores 16, O7 scores 15. That one point is well inside the noise of a proxy scale whose
importance and satisfaction inputs are my own judgement rather than measurements (see the evidence
standard at the top). After the grammar correction O7 also ties for fourth on ratio, above O1. **The
honest statement is that they are tied, and the choice between them is not a scoring question.**

The grounds that do distinguish them are qualitative, and they point in different directions:

- **O1** removes a barrier to using the app at all for a whole language community, and it is the only
  item that opens the feedback channel (D5) — which is what would let every other item here be
  tested rather than assumed.
- **O7** is now broader than when first recorded (three `type` values, nine views) and reaches every
  player rather than a regional subset. Its rows link to `playerPortrait` hrefs the existing player
  route already handles (VA-13).

**O1 remains the recommendation, on the feedback-channel argument rather than on score.** If that
argument is set aside, this brief contains nothing that would settle the choice.

**A theme has emerged across the rounds of evidence: player-identity surfaces.** O7 (group player
statistics), O11 (club roster) and O13 (lineup order) all answer variants of "who am I playing, and
where do I stand among them", and all three link into the player route that already works (VA-13).
The grammar correction strengthened the bundle's coherence considerably: O7 and O13 sit in the *same
parameter grammar*, share the `displayTyp` enabler (O8), and `statisticOverview` plus `groupPools`
between them cover both halves of the scouting question — how everyone is performing, and who will
actually be on which board. `[JUDGEMENT]`

Two cautions, both unchanged by the new evidence. **Their combined score is not a computable
number** — Opportunity Algorithm scores are per-opportunity measures and are not additive; the case
rests on shared cost and coherence, not arithmetic. And **bundling correlated bets concentrates
risk**: all three rest on the single untested premise that this is what players want. O13's evidence
strength is still 5 — neither pools page has been fetched — so a third of the theme remains
assumption.

O5 ranks last chiefly on evidence strength 3: there is no evidence players want notifications, only
that the platform cannot currently provide them.

### Constraints registered

C1 stateless scraping proxy (governing) · C2 scraper fragility · C3 the two combined argue against
scheduled ingest · C4 upstream translates chrome only · C5 anonymous access only · C6 unofficial
client, relationship risk unassessed · C7 **strengthened** — neither side of the boundary
systematically enumerated; negative claims about click-tt *and* about the app are both unreliable.

### Validated

VA-1 through VA-19 — all verified against code or live public pages. **None user-validated.**
VA-9 is downgraded to Low and partly retracted; see IA-6.

### Invalidated

IA-1 tournaments module does exist · IA-2 parameter-less pages hide the navigation (the root cause
of IA-1) · IA-3 the player-page scrapes are genuinely sequential and cannot simply be parallelized ·
IA-4 the group level carries an unexamined sub-navigation (VR/RR splits, rankings, team contacts) ·
IA-5 five of six club sub-pages are uncovered · IA-6 the scraped-but-unshown category does exist
(`captain`), partly retracting VA-9.

IA-7 incomplete enumeration of an already-fetched page (summarising fetch dropped items) · IA-8 the
group sub-navigation is a parameter grammar, not a feature list — O7 and O8 were mis-sized as a
result.

IA-1, IA-2, IA-4, IA-5 and IA-7 form a pattern rather than five incidents: every survey so far has
under-reported click-tt, each time for a different reason. IA-6 shows the same blind spot pointed at
our own code. That pattern, not any individual miss, is what C7 records. IA-7's mechanism is recorded
separately because it produces confident wrong inventories rather than visibly absent ones.

### Open questions for the owner

1. Is the French/Italian audience one you want to serve? O1's entire case rests on four
   associations appearing in a config array — that they exist is fact, that their players want this
   app is assumption.
2. What is the actual maintenance budget? D4 leans on it heavily and it was never quantified.
3. Is there any relationship with Swiss Table Tennis that constrains scraping volume or a
   notification feature? (C6)
4. Is `clubPreview` wanted, or should the route be deleted?
5. **Rankings or multilingual first?** O1 and O7 are the top two by opportunity score and this brief
   cannot separate them on evidence. As a player rather than as maintainer: does "where do I rank in
   my league" beat "read the app in French"?
6. **Should the app republish named individuals' contact details?** Now arises twice: O9 (team
   contacts, group level) and O12 (club officials — phone numbers and postal addresses of
   volunteers). Published upstream, but republishing broadens reach and moves the data out of its
   original context, into a system that today stores no personal data at all (C1). Decide both
   together. No recommendation is offered; this is the owner's call, not a cost question.
7. Is the **player-identity direction** (O7 + O11 + O13) the right frame for the next phase of work?
   It is the first coherent theme to emerge, it shares integration cost, and it is entirely untested
   as demand.

## Tier-2 expansion catalog (listed, not rendered)

Available on request; none generated:

1. **E1 — O1 implementation sketch**: where `preferredLanguage` threads through `server/lib/scraper.js`, i18n library selection, chrome string inventory, language detection and persistence of choice.
2. **E2 — Tournament module spike plan**: URL patterns, page structures, scraper function shape, effort sizing for O2.
3. **E3 — Persistence layer design** (only if D4 is overturned): schema, account model, ingest scheduling, failure detection for C3, data-protection obligations.
4. **E4 — Scraper resilience plan**: test strategy against C2, upstream-change detection, fixture-based regression suite.
5. **E5 — Full click-tt surface inventory**: systematic anonymous crawl *with* `preferredLanguage` set, descending to every sub-navigation level and every entity sub-page, closing the IA-1/IA-2/IA-4/IA-5 blind spot. Priority raised by C7.
6. **E6 — Season rollover automation design**: deriving current season and archive list upstream (O4).
7. **E7 — Feedback channel options**: in-app feedback, lightweight instrumentation, and what each would make measurable (unblocks G1).
8. **E8 — Defect register**: `clubPreview` 500, player-page stall, hardcoded literals, with fix sketches.
9. **E9 — Lean Canvas**: deferred — cannot be completed without Value and Viability evidence.
10. **E10 — Group statistics implementation sketch (O7)**: one `groupPortrait` scraper function parameterised over three `type` values × three `displayTyp` values, league-route navigation, whether `statisticOverview` should be the default view, and highlighting the player's own row when `me` is set.
11. **E11 — `displayTyp` enabler design (O8)**: threading one parameter across `groupPage`, `groupPortrait` and `groupPools`, whether existing `h2:contains(...)` selectors survive `displayDetail=table`, and a segmented control reused by every surface beneath it.
12. **E12 — Scraper-to-client field audit**: every field the scraper returns versus every field the client renders, closing the IA-6 blind spot. `captain` was found by one grep; the true count of discarded fields is unknown.
13. **E13 — Club-level coverage sketch (O10/O11/O13/O14)**: the four uncovered club sub-pages, additional `clubInfoDisplay` selectors, and how a club roster links into the existing player route.
14. **E14 — Personal-data position (O9/O12)**: what republishing volunteers' contact details would mean for a system that stores none today — to inform open question 6, not to pre-empt it.
