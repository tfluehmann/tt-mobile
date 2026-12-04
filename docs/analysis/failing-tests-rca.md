# Why five scraper tests fail

**Date**: 2026-09-12 · **Branch point**: `main` @ `879990c` · **Suite**: `server/lib/scraper.test.js`

Five of the 37 tests on `main` failed against click-tt: they asserted on personal data from
earlier seasons, which click-tt no longer serves without a login. The suite now reads saved
pages, so these tests no longer depend on the network or on the current season.

## The failures

| # | Test | Assertion | Observed |
|---|---|---|---|
| 17 | `player response` | `typeof player.balances[0].team` (`:65`) | `TypeError` — `balances[0]` undefined |
| 27 | `short player response` | `isUrl(player.teams[0].href)` (`:109`) | `TypeError` — `teams[0]` undefined |
| 29 | `game` | `typeof response.summary.game` (`:122`) | `undefined`, expected `string` |
| 30 | `game` | `typeof response.summary.sets` (`:123`) | `undefined`, expected `string` |
| 36 | `typical league` | `isUrl(chunks[0].games[0].href)` (`:138`) | `''` |

## Root cause

**click-tt has put personal content from earlier seasons behind authentication, and every
one of these tests is pinned to the 2021/22 season.**

The pages still return HTTP 200. They render, they carry the right `<h1>`, and the scraper
runs without throwing. What is missing is the data, replaced on the player and league pages
by this notice:

> Der Zugriff auf personenbezogene Inhalte früherer Spielzeiten ist click-TT-Nutzern
> vorbehalten, die über Benutzernamen und Passwort verfügen und sich im Rahmen ihres Zugangs
> den Datenschutzbestimmungen unterworfen haben. Die Freischaltung erfolgt für einen Zeitraum
> von 30 Minuten.

*Access to personal content from earlier seasons is reserved for click-TT users who hold a
username and password and have accepted the data-protection terms. Access is granted for 30
minutes at a time.*

The tests hardcode these URLs:

- `playerPortrait?federation=STT&person=1714709&club=33123` — tests 17 and 27
- `groupMeetingReport?meeting=6456522&championship=MTTV+21%2F22&group=208325` — tests 29 and 30
- `groupPage?championship=MTTV+21%2F22&group=208325` — test 36

## The evidence that settles it

The same scraper functions, against the current season, return complete data:

| Call | 2021/22 URL | 2026/27 URL |
|---|---|---|
| `league` schedule | 7 games, **0 with a result, 0 with an href** | played game: `result: "10:0"`, `href: "/groupMeetingReport?meeting=6603209…"` |
| `player` | `balances: []`, `teams: undefined`, `singles: undefined` | `balances: [{team: "Herren II", data: "PR 5:1 Total 5:1"}]`, teams and singles populated |

So the selectors are correct and the parsing is correct. Only the input has changed.

Adding an explicit `&season=2021/22` or `&season=2022/23` to the player URL does not help —
the gate is on the content, not on which season the request names.

## Why the three pages fail differently

- **Player** (`playerPortrait`) — serves the notice in place of the balance, team and match
  tables. Three selectors report `no results for …`; the scraper logs and continues, which is
  why the tests fail on `undefined` rather than on an error.
- **League** (`groupPage`) — table and schedule still parse (10 clubs, 7 fixtures), but every
  fixture comes back with an empty `result` and an empty `href`. The link to a match report is
  personal content, so it is withheld.
- **Game** (`groupMeetingReport`) — the only page of the three that carries *no* notice. It
  returns the right heading and **zero** `table.result-set` elements, so `summary` is never
  populated.

## What this is not

- Not a regression in this repo. A clean `main` fails the same five.
- Not the `preferredLanguage` problem. These pages were fetched with and without it; the
  notice appears either way.
- Not a 404 or a moved URL. All three return HTTP 200 with the correct title.
- Not fixable by naming the old season explicitly.

## Resolution

The suite reads saved pages from `server/lib/fixtures/` through the same selector chain the
scrapers use in production, so it stays green across a season rollover and needs no network.
Anonymous access to earlier-season personal data is not available; reading it would need an
authenticated session, or data captured season by season while it is still current.
