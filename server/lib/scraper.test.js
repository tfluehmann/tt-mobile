const test = require("tape");
const moment = require("moment");
const fs = require("fs");
const path = require("path");
const scraper = require("./scraper");

// Saved click-tt pages, so the suite runs without a network. click-tt requires
// a login for personal content from earlier seasons, so a live URL stops
// returning this data after a season change. See
// docs/analysis/failing-tests-rca.md. Person names in the fixtures are invented.
const fixture = (name) => ({
  html: fs.readFileSync(path.join(__dirname, "fixtures", name), "utf8"),
});

// helpers
async function rejection(t, promise, status) {
  try {
    await promise;
  } catch (e) {
    t.equal(e.status, status, `rejected with status ${status}: ${e.message}`);
    return;
  }
  t.fail("expected a rejection");
}

function isClass(str) {
  return str.match(/^[A-Z][1-2][0-9]$/) || str.match(/^[A-Z][1-9]$/);
}

function isSets(str) {
  return ["0:3", "1:3", "2:3", "3:2", "3:1", "3:0"].indexOf(str) > -1;
}

function isUrl(str) {
  return (
    str && str.indexOf("/") === 0 && str.length > 10 && str.indexOf(" ") === -1
  );
}

function isDate(str) {
  return moment(str, "DD.MM.YYYY").isValid();
}

test("class regex works", (t) => {
  t.ok(isClass("A20"));
  t.ok(isClass("D1"));
  t.notok(isClass("A00"));
  t.notok(isClass("a00"));
  t.notok(isClass("Z31"));
  t.notok(isClass("A200"));
  t.notok(isClass("A"));
  t.end();
});

test("isSets", (t) => {
  t.ok(isSets("2:3"));
  t.notok(isSets("3:3"));
  t.end();
});

test("isUrl", (t) => {
  t.ok(
    isUrl(
      "/cgi-bin/WebObjects/nuLigaTTCH.woa/wa/playerPortrait?federation=STT&season=2016%2F17&person=1714709&club=33123"
    )
  );
  t.notok(isUrl("hello"));
  t.notok(isUrl("/foo/ barasdslda"));
  t.end();
});

test("arrayify", (t) => {
  t.deepEqual(scraper.arrayify(2), [2]);
  t.deepEqual(scraper.arrayify([3]), [3]);
  t.end();
});

test("player response", async (t) => {
  const player = await scraper.player(fixture("player-portrait.html"));
  t.ok(isClass(player.classification), "classification");
  t.equal(typeof player.title, "string", "title");
  t.equal(typeof player.balances[0].team, "string", "balance:team");
  t.equal(typeof player.balances[0].data, "string", "balance:data");

  t.equal(typeof player.singles[0].opponent, "string", "singles:opponent");
  t.ok(isUrl(player.singles[0].href), "singles:href");
  t.ok(isSets(player.singles[0].sets));
  t.ok(isClass(player.singles[0].classification));

  t.ok(player.teams);
  t.ok(isUrl(player.teams[0].href));
  t.ok(player.teams[0].name);

  t.equal(
    player.eloHref.startsWith("/eloFilter?federation=STT&rankingDate"),
    true
  );
  t.end();
});

test("elo response", async (t) => {
  const start = Date.now();
  const elo = await scraper.elo(fixture("elo-filter.html"));
  console.log("elo request ", Date.now() - start);
  t.equal(typeof elo.data[0], "number", "elo");
  t.equal(typeof elo.start, "number", "elostart");
  t.equal(isDate(elo.startDate), true, "startDate");
  t.equal(isDate(elo.endDate), true, "endDate");
  t.end();
});

test("short player response", async (t) => {
  const player = await scraper.me(fixture("player-portrait.html"));
  t.ok(isClass(player.classification), "classification");
  t.equal(typeof player.title, "string", "title");
  t.equal(typeof player.balance[0].team, "string", "balance:team");
  t.equal(typeof player.balance[0].data, "string", "balance:data");

  t.ok(player.teams);
  t.ok(isUrl(player.teams[0].href));
  t.ok(player.teams[0].name);

  t.end();
});

test("game", async (t) => {
  // Royal Bern
  const response = await scraper.game(fixture("group-meeting-report.html"));
  t.equal(typeof response.title, "string");
  t.equal(typeof response.summary.game, "string");
  t.equal(typeof response.summary.sets, "string");
  t.end();
});

test("typical league", async (t) => {
  // MTTV 2. Liga Gruppe 1
  const response = await scraper.league(fixture("group-page.html"));
  t.equal(typeof response.title, "string");
  t.equal(typeof response.clubs[0].name, "string");
  t.ok(isUrl(response.clubs[0].href));
  t.equal(typeof response.chunks[0].games[0].home, "string");
  t.equal(typeof response.chunks[0].games[0].guest, "string");
  t.ok(isUrl(response.chunks[0].games[0].href));
  t.end();
});

test.skip("limited league", async (t) => {
  // Nati A Playoff 1/4 Final
  const response = await scraper.league({
    url:
      "http://click-tt.ch/cgi-bin/WebObjects/nuLigaTTCH.woa/wa/groupPage?championship=STT+16%2F17&group=201044",
  });
  t.deepEqual(response.clubs, []);
  t.equal(typeof response.chunks[0].games[0].home, "string");
  t.equal(typeof response.chunks[0].games[0].guest, "string");
  t.ok(isUrl(response.chunks[0].games[0].href));
  t.end();
});

test("team", async (t) => {
  // Royal Bern 1. Herren
  const response = await scraper.team(fixture("team-portrait.html"));
  t.equal(typeof response.breadcrumbs[1].name, "string");
});

test("endpointQuery keeps a request from supplying its own markup", (t) => {
  const query = scraper.endpointQuery({
    url: "/groupPage?championship=X&group=1",
    format: "ics",
    html: "<h1>INJECTED</h1>",
    displayTyp: "gesamt",
  });

  t.deepEqual(Object.keys(query).sort(), ["format", "step", "url"]);
  t.equal(query.html, undefined, "html never survives a request");
  t.equal(query.url, "/groupPage?championship=X&group=1", "url is kept");
  t.equal(query.format, "ics", "format is kept, the ics export needs it");
  t.equal(
    scraper.endpointQuery({ step: "2" }).step,
    "2",
    "step is kept, assocHistory needs it"
  );
  t.end();
});

const clubHeader = () =>
  fs.readFileSync(path.join(__dirname, "fixtures", "club-header.html"), "utf8");

test("parseClubProfile reads the club header", (t) => {
  const profile = scraper.parseClubProfile(clubHeader());

  t.equal(profile.clubNumber, "60097");
  t.equal(profile.founded, "1931");
  t.deepEqual(profile.address, [
    "TTC Basel",
    "Schwarzwaldallee 107, 4058 Basel, Schweiz",
  ]);
  t.equal(profile.website, "http://www.ttcbasel.ch");
  t.equal(profile.venues.length, 1);
  t.equal(profile.venues[0].name, "Spiellokal 1");
  t.ok(profile.venues[0].directions.startsWith("https://www.google.com/maps"));
  // Entities must be decoded here: Preact escapes what it renders, so an
  // "&amp;" surviving this far reaches the browser as "&amp;amp;".
  t.notok(profile.venues[0].directions.includes("&amp;"));
  t.ok(profile.venues[0].directions.includes("&destination="));
  t.end();
});

test("parseClubProfile decodes entities in text and website", (t) => {
  t.deepEqual(
    scraper.parseClubProfile("<h2>Kontaktadresse</h2><p>A &amp; B</p>").address,
    ["A & B"]
  );
  const profile = scraper.parseClubProfile(
    '<h2>Kontaktadresse</h2><p>X<br><a href="https://x.example/?a=1&amp;b=2">x.example</a></p>'
  );
  t.equal(profile.website, "https://x.example/?a=1&b=2");
  t.deepEqual(profile.address, ["X"], "link text is not an address line");
  t.end();
});

test("parseClubProfile drops the script that hides the email", (t) => {
  // Upstream builds the address in JavaScript so that scrapers cannot read
  // it. The script body is dropped rather than evaluated. This does not
  // claim no fragment of the address appears anywhere: the club's domain
  // legitimately reaches the output through its website link.
  const profile = scraper.parseClubProfile(clubHeader());
  const dumped = JSON.stringify(profile);

  t.ok(profile, "a profile was parsed, so the checks below mean something");
  t.notok(dumped.includes("encodeEmail"), "no call survives");
  t.notok(dumped.includes("'info'"), "no argument of it survives");
  t.end();
});

test("parseClubProfile survives a header it cannot read", (t) => {
  // Nothing to show means no profile, not an empty one: the club page
  // renders a heading for any object it is given.
  t.equal(scraper.parseClubProfile(undefined), null);
  t.equal(scraper.parseClubProfile("<div></div>"), null);
  t.equal(
    scraper.parseClubProfile("<h2>Contact Address</h2><p>x</p>"),
    null,
    "headings in another language leave nothing to render"
  );
  t.end();
});

test("parseClubProfile treats a whitespace-only element as absent", (t) => {
  // #content-row1 exists on the club page and holds ten characters of
  // whitespace, which must not render an empty heading.
  t.equal(scraper.parseClubProfile("\n\t    \n\t  "), null);
  t.equal(scraper.parseClubProfile("   "), null);
  t.end();
});

test("club reads the profile out of the page it fetches", async (t) => {
  // Runs club() on a saved page, so the #content-row2 selector is covered
  // as well as the parsing.
  const data = await scraper.club(fixture("club-info.html"));

  t.ok(data.profile, "a profile was found, so the selector points somewhere");
  t.deepEqual(data.profile.address, [
    "TTC Basel",
    "Schwarzwaldallee 107, 4058 Basel, Schweiz",
  ]);
  t.equal(data.profile.venues.length, 1);
  t.equal(data.profile.venues[0].name, "Spiellokal 1");

  // The match tables are read from the same German page as the profile.
  t.ok(data.lastMatches.length > 0, "Rückschau still parses");
  t.ok(data.nextMatches.length > 0, "Vorschau still parses");
  t.end();
});

test("clubTeams keeps the captain", async (t) => {
  const html = fs.readFileSync(
    path.join(__dirname, "fixtures", "club-teams.html"),
    "utf8"
  );
  const { teams } = await scraper.clubTeams({ html });

  // Pins which column each field is read from, against a saved page. That
  // catches an edit to TEAM_COLUMNS here; it cannot catch click-tt moving
  // the column, because the fixture does not move with it.
  t.equal(teams.length, 14, "heading and split rows are not teams");
  t.deepEqual(teams[0], {
    name: "Herren",
    league: "Herren Nationalliga B Gruppe 2",
    href: "/groupPage?championship=STT+26%2F27&group=219284",
    captain: "Muster, Anna",
    rank: "8",
    points: "0:4",
  });
  t.end();
});

test("clubLicenceMembers reads the club roster", async (t) => {
  const html = fs.readFileSync(
    path.join(__dirname, "fixtures", "club-licences.html"),
    "utf8"
  );
  const { players } = await scraper.clubLicenceMembers({ html });

  t.equal(players.length, 5);
  t.equal(players[0].classification, "A19");
  t.equal(players[0].name, "Muster, Anna");
  t.equal(players[0].series, "Aktive");
  t.equal(players[0].nationality, "GER");
  t.ok(players[0].href.startsWith("/playerPortrait"));
  // Each row links to its own portrait; one shared href would mean the
  // column is being read from the wrong place.
  t.equal(new Set(players.map((p) => p.href)).size, players.length);
  t.end();
});

test("clubLicenceMembers resolves with no players for a page without rows", async (t) => {
  const html =
    "<html><body><div id='content'><table class='result-set'><tr><th>Name</th></tr></table></div></body></html>";
  const result = await scraper.clubLicenceMembers({ html });

  t.deepEqual(result, { players: [] });
  t.end();
});

test("clubLicenceMembers leaves the licence number out", async (t) => {
  const html = fs.readFileSync(
    path.join(__dirname, "fixtures", "club-licences.html"),
    "utf8"
  );
  const { players } = await scraper.clubLicenceMembers({ html });

  // The licence number identifies a person, so it is not in the output: each
  // player has these five fields and no others.
  t.ok(players.length > 0, "there are players to check");
  t.deepEqual(
    Object.keys(players[0]).sort(),
    ["classification", "href", "name", "nationality", "series"],
    "these fields and no others"
  );
  t.end();
});

test("groupPortraitUrl carries the championship and group over", (t) => {
  // The championship is read as decoded text and has to be encoded again
  // for the new URL.
  const url =
    "/cgi-bin/WebObjects/nuLigaTTCH.woa/wa/groupPage?championship=NWTTV 26/27&group=219333";
  const built = scraper.groupPortraitUrl(url, "topRatingTotal", "gesamt");

  t.ok(built.includes("championship=NWTTV+26%2F27"));
  t.ok(built.includes("group=219333"));
  t.ok(built.includes("type=topRatingTotal"));
  t.ok(built.includes("displayTyp=gesamt"));
  t.end();
});

test("groupRanking reads the singles table", async (t) => {
  const { players } = await scraper.groupRanking({
    html: fixture("group-ranking-singles.html").html,
    type: "singles",
  });

  t.ok(players.length > 0);
  t.equal(players[0].rank, "1");
  t.ok(players[0].team, "has a team");
  t.match(players[0].balance, /^\d+:\d+$/, "balance looks like a W:L score");
  t.match(players[0].diff, /^[+-]?\d+$/, "diff looks like a signed number");
  t.end();
});

test("groupRanking reads the doubles table, which has one column fewer", async (t) => {
  // The singles table carries an empty column between team and balance and
  // the doubles table does not. Reading doubles with the singles offsets
  // silently empties both score columns.
  const { players } = await scraper.groupRanking({
    html: fixture("group-ranking-doubles.html").html,
    type: "doubles",
  });

  t.equal(players.length, 3);
  t.deepEqual(
    players.map((p) => p.rank),
    ["1", "2", "2"],
    "a blank rank takes the rank above it, a new rank replaces it"
  );
  t.equal(players[0].rank, "1");
  t.match(players[0].balance, /^\d+:\d+$/, "balance looks like a W:L score");
  t.match(players[0].diff, /^[+-]?\d+$/, "diff looks like a signed number");
  t.end();
});

test("groupRanking rejects an unknown type or round", async (t) => {
  const { html } = fixture("group-ranking-singles.html");

  await rejection(t, scraper.groupRanking({ html, type: "mixed" }), 400);
  await rejection(t, scraper.groupRanking({ html, type: "toString" }), 400);
  await rejection(t, scraper.groupRanking({ html, displayTyp: "herbst" }), 400);
  t.end();
});

test("groupRanking rejects a url without championship and group", async (t) => {
  await rejection(t, scraper.groupRanking({ url: "/groupPage" }), 400);
  t.end();
});

test("groupRanking resolves with no players for a page without rows", async (t) => {
  const html =
    "<html><body><div id='content'><table class='result-set'><tr><th>Name</th></tr></table></div></body></html>";
  const result = await scraper.groupRanking({ html });

  t.deepEqual(result, { type: "singles", displayTyp: "gesamt", players: [] });
  t.end();
});

test("clubTeams resolves with no teams for a page without rows", async (t) => {
  const html =
    "<html><body><div id='content'><div id='content-row1'><h1>Club</h1><table class='result-set'><tr><th>Name</th></tr></table></div></div></body></html>";
  const { teams } = await scraper.clubTeams({ html });

  t.deepEqual(teams, []);
  t.end();
});

test("groupRanking keeps players who share a rank", async (t) => {
  // Upstream numbers only the first row of an equal-ranked block and blanks
  // the rest with a non-breaking space. Those rows are kept and take the
  // rank above them.
  const { players } = await scraper.groupRanking({
    html: fixture("group-ranking-singles.html").html,
    type: "singles",
  });

  t.equal(players.length, 3, "every player row survives, tied or not");
  t.deepEqual(
    players.map((p) => p.rank),
    ["1", "1", "1"],
    "a tied row carries the rank of the block it belongs to"
  );
  t.ok(
    players.every((p) => /^\d+:\d+$/.test(p.balance)),
    "every row kept has a balance"
  );
  t.end();
});

test("groupRanking drops the header rows", async (t) => {
  const { players } = await scraper.groupRanking({
    html: fixture("group-ranking-singles.html").html,
    type: "singles",
  });

  // "Top" and "Top-Bilanzen" are table headings, not players. They are
  // excluded by having no balance, not by their rank.
  t.notok(players.some((p) => p.name === "Name, Vorname"));
  t.notok(players.some((p) => p.rank === "Top"));
  t.ok(players.every((p) => /^\d+$/.test(p.rank)));
  t.end();
});
