const { parse, resolve } = require("url");

const R = require("ramda");
const ical = require("ical-generator");
const moment = require("moment");
const models = require("./models");

const osmosis = require("osmosis");

const host = "https://click-tt.ch";

function unique(arr) {
  return arr.filter(
    (entry, index, self) =>
      self.findIndex((t) => {
        return t.data === entry.data && t.team === entry.team;
      }) === index,
  );
}

const logger = R.curry((level, prefix, val) => {
  console[level](prefix, val);
  return val;
});

const log = logger("log");
const error = logger("error");

const arrayify = R.unless(Array.isArray, (a) => [a]);

const removeIfNotList = (obj, prop) => {
  return !Array.isArray(obj[prop]) ? R.omit([prop], obj) : obj;
};

const simplifyObject = (prop) => (obj) => ({
  ...obj,
  [prop]: simplify(obj[prop]),
});
const simplifyLinks = simplifyObject("href");

const _extractTime = (time) => time.match(/\d+:\d+/)?.[0];
const extractTime = (obj) => ({
  ...obj,
  time: _extractTime(obj.time),
});

const formatTime = (obj) => ({
  ...obj,
  time: obj.time.split(" ")[0],
});

// strip "/cgi-bin/WebObjects/nuLigaTTCH.woa/wa/" from URL
const simplify = (href) => (href ? href.substring(href.lastIndexOf("/")) : "");

const toArray = (arr) => (Array.isArray(arr) ? arr : []);

const splitTitle = (title) => {
  return title
    ? title
        .split("\n")
        .map((i) => i.trim())
        .filter((i) => !!i)
        .filter((i) => i != "-")
    : [];
};

const asChunks = (games) => {
  const chunks = [];
  games.forEach((g) => {
    if (g.date !== "" || !chunks.length) {
      chunks.push({ date: g.date, games: [] });
    }
    chunks[chunks.length - 1].games.push(g);
  });
  return chunks;
};

const getClubId = (clubHref) =>
  clubHref && Number(parse(clubHref, true).query.club);

const parsePromotion = (promotion) => {
  return {
    Aufsteiger: "up",
    Absteiger: "down",
  }[promotion];
};

function assocHistory({ step }) {
  const url =
    "/cgi-bin/WebObjects/nuLigaTTCH.woa/wa/championshipArchive?federation=STT";
  return new Promise((res, rej) => {
    osmosis
      .get(resolve(host, url))
      .find(`table.matrix tr:eq(${step}) td:first-child`)
      .set({
        regular: osmosis.find("a").set("name").set({
          href: "@href",
        }),
      })
      .find(`table.matrix tr:eq(${step}) td:last-child`)
      .set({
        trophy: osmosis.find("a").set("name").set({
          href: "@href",
        }),
      })
      .error(R.pipe(error("assocHistory"), rej))
      .data(({ regular, trophy }) => {
        res({
          regular: toArray(regular).map(simplifyLinks),
          trophy: toArray(trophy).map(simplifyLinks),
        });
      });
  });
}

function assoc({ url }) {
  return new Promise((res, rej) => {
    osmosis
      .get(resolve(host, url))
      .find("#content")
      .set({
        title: "#content-col1 h1",
        leagues: osmosis.find("table.matrix td ul li span").set({
          name: "a",
          href: "a@href",
        }),
      })
      .error(R.pipe(error("assoc"), rej))
      .data(({ title, leagues }) => {
        res({
          title: splitTitle(title)[0],
          leagues: toArray(leagues).map(simplifyLinks),
        });
      });
  });
}

// Where a scrape reads from: saved markup when html is given, otherwise the
// click-tt page at url. Both go through the same selector chain.
const sourceFor = ({ url, html }) =>
  html ? osmosis.parse(html) : osmosis.get(resolve(host, url));

// Keeps url, format and step from a request query and drops every other field,
// including html, which the scrapers would parse instead of fetching.
const endpointQuery = ({ url, format, step }) => ({ url, format, step });

const findBreadcrumbs = (osmosis) =>
  osmosis.find("#breadcrumb a").set("name").set({
    href: "@href",
  });

const extractBreadcrumbs = ({ breadcrumbs }) =>
  toArray(breadcrumbs).map(simplifyLinks).slice(2);

function league(query) {
  return new Promise((res, rej) => {
    sourceFor(query)
      .set({
        breadcrumbs: findBreadcrumbs(osmosis),
      })
      .find("#content")
      .set({
        title: "#content-col1 h1",
        clubs: osmosis
          .find(
            'h2:contains("Tabelle"):last ~ table.result-set:first tr:not(:first-child)',
          )
          .set({
            promotion: "td:nth-child(1) img@title",
            rank: "td:nth-child(2)",
            name: "td:nth-child(3)",
            href: "td:nth-child(3) a@href",
            nrOfGames: "td:nth-child(4)",
            games: "td:nth-child(8)",
            balance: "td:nth-child(9)",
            score: "td:last-child",
          }),
        games: osmosis
          .find(
            'h2:contains("Spielplan") ~ table.result-set:first tr:not(:first-child)',
          )
          .set({
            date: "td:nth-child(2)",
            time: "td:nth-child(3)",
            col6: "td:nth-child(6)",
            col7: "td:nth-child(7)",
            col8: "td:nth-child(8)",
            col9: "td:nth-child(9)",
            col10: "td:nth-child(10)",
            col10href: "td:nth-child(10) a@href",
            col11: "td:nth-child(11)",
            col11href: "td:nth-child(11) a@href",
          }),
      })
      .error(error("scraping error in /league, continuing anyway"))
      .data((data) => {
        const titleParts = splitTitle(data.title);
        const games = toArray(data.games)
          .map(simplifyLinks)
          .map(formatTime)
          .map((game) => {
            // Cup leagues have an extra column "Nr."
            if (isNaN(game.col6)) {
              return {
                date: game.date,
                time: game.time,
                home: game.col6,
                guest: game.col8,
                result: game.col10,
                href: simplify(game.col10href),
              };
            }
            return {
              date: game.date,
              time: game.time,
              home: game.col7,
              guest: game.col9,
              result: game.col11,
              href: simplify(game.col11href),
            };
          });

        res({
          assoc: titleParts[0],
          league: titleParts[1],
          title: data.title,
          breadcrumbs: extractBreadcrumbs(data),
          chunks: asChunks(games),
          clubs: toArray(data.clubs)
            .map((club) => ({
              ...club,
              score: club.score.startsWith("zurückgezogen")
                ? "-:-"
                : club.score,
              promotion: parsePromotion(club.promotion),
              games: club.games || "",
              balance: club.balance || "",
            }))
            .map(simplifyLinks),
        });
      });
  });
}

const stripTags = (html) =>
  html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

const textLines = (html) =>
  html
    .split(/<br\s*\/?>/i)
    .map(stripTags)
    .filter(Boolean);

// The block between one <h2> and whatever ends it: the next heading, the
// link list, or the end of the column.
const headingBlock = (html, heading) =>
  html.match(
    new RegExp(`<h2>\\s*${heading}[^<]*</h2>([\\s\\S]*?)(?=<h2|<ul|$)`, "i")
  )?.[1] ?? "";

// An href read out of markup still carries its entities. Preact escapes what
// it renders, so an "&amp;" left in one reaches the browser as "&amp;amp;".
const decodeHref = (href) => href?.replace(/&amp;/g, "&");

const withoutLinks = (html) => html.replace(/<a\b[\s\S]*?<\/a>/gi, "");

// Club address, venues and founding year from the page header.
//
// The email is not returned. Upstream writes it with a script call;
// stripTags removes script elements, so no part of the call reaches the
// output.
//
// The header is malformed markup (an unclosed <p> wraps the address block),
// so it is taken as HTML and picked apart here rather than addressed with
// selectors. Link elements are dropped before the text is split into lines;
// the website and directions links are read from the markup separately.
const parseClubProfile = (html) => {
  // A whitespace-only string counts as no header.
  if (!html || !html.trim()) return null;

  const text = stripTags(html);
  const contact = headingBlock(html, "Kontaktadresse");
  const venues = [
    ...html.matchAll(/<h2>\s*(Spiellokal[^<]*)<\/h2>([\s\S]*?)(?=<h2|<ul|$)/gi),
  ].map(([, name, body]) => ({
    name: stripTags(name),
    address: textLines(withoutLinks(body)),
    directions: decodeHref(
      body.match(/href="(https:\/\/www\.google\.com\/maps[^"]*)"/)?.[1]
    ),
  }));

  const address = textLines(withoutLinks(contact));
  const website = decodeHref(contact.match(/href="(https?:\/\/[^"]*)"/)?.[1]);

  // A club number alone is not a profile. Without an address, a venue or a
  // website there is nothing for the page to show, and returning an object
  // anyway renders a heading over an empty section — which is what happens
  // when click-tt answers in a language these headings do not match.
  if (!address.length && !venues.length && !website) return null;

  return {
    clubNumber: text.match(/VNr\.:\s*(\d+)/)?.[1],
    founded: text.match(/Gründungsjahr:\s*(\d{4})/)?.[1],
    address,
    website,
    venues,
  };
};

function club({ id, html }) {
  return new Promise((res, rej) => {
    sourceFor({
      html,
      // Without preferredLanguage click-tt answers in English, so the
      // headings this page is parsed by would read "Contact Address" and
      // "Matchlocation 1" instead. The app is German; asking for German
      // keeps the page and the parser in step.
      url: `/cgi-bin/WebObjects/nuLigaTTCH.woa/wa/clubInfoDisplay?club=${id}&preferredLanguage=German`,
    })
      .find("#content")
      .set({
        // The club header is in row 2. Row 1 exists on this page but is
        // empty, and reads as ten characters of whitespace.
        profileHtml: "#content-row2:html",
        lastMatches: osmosis
          .find(
            "//table[@class='result-set'][count(preceding-sibling::*[1][self::h2][contains(.,'Rückschau')]) > 0]//tr",
          )
          .set({
            date: "td:nth-child(2)",
            time: "td:nth-child(3)",
            league: "td:nth-child(6)",
            home: "td:nth-child(7)",
            guest: "td:nth-child(9)",
            href: "td:nth-child(11) a@href",
            result: "td:nth-child(11)",
          }),
        nextMatches: osmosis
          .find(
            "//table[@class='result-set'][count(preceding-sibling::*[1][self::h2][contains(.,'Vorschau')]) > 0]//tr",
          )
          .set({
            date: "td:nth-child(2)",
            time: "td:nth-child(3)",
            league: "td:nth-child(6)",
            home: "td:nth-child(7)",
            guest: "td:nth-child(9)",
          }),
      })
      .error(error("scraping error in /club, continuing anyway"))
      .data((data) => {
        res({
          profile: parseClubProfile(data.profileHtml),
          lastMatches: asChunks(
            toArray(data.lastMatches)
              .filter((m) => m.time)
              .map(simplifyLinks)
              .map(extractTime),
          ),
          nextMatches: asChunks(
            toArray(data.nextMatches)
              .filter((m) => !m.result && m.time)
              .map(extractTime),
          ),
          // deprecated
          chunks: asChunks(arrayify(data.lastMatches).map(simplifyLinks)),
        });
      });
  });
}

// A team row is a row whose second cell holds a link. The heading rows and the
// rows that split associations have no link there, so they are skipped. If
// this matches nothing the team list is empty and no error is raised.
const TEAM_ROWS = "#content-row1 table.result-set tr:has(td:nth-child(2) a)";

const TEAM_COLUMNS = {
  name: "td:nth-child(1)",
  league: "td:nth-child(2)",
  href: "td:nth-child(2) a@href",
  captain: "td:nth-child(3)",
  rank: "td:nth-child(4)",
  points: "td:nth-child(5)",
};

// Header rows have no link in the name column, so they are skipped. If this
// matches nothing the player list is empty and no error is raised.
const LICENCE_ROWS = "#content table.result-set tr:has(td:nth-child(2) a)";

// The licence number (third column) is left out: it identifies a person and
// the roster does not need it.
const LICENCE_COLUMNS = {
  classification: "td:nth-child(1)",
  name: "td:nth-child(2)",
  href: "td:nth-child(2) a@href",
  series: "td:nth-child(4)",
  nationality: "td:nth-child(5)",
};

// The federation's roster of licensed players for one club. A failed request
// (HTTP status 400 or above) rejects; a page that loads without matching rows
// resolves with no players.
function clubLicenceMembers({ id, html }) {
  return new Promise((res, rej) => {
    const players = [];
    let pageLoaded = false;
    sourceFor({
      html,
      url: `/cgi-bin/WebObjects/nuLigaTTCH.woa/wa/clubLicenceMembersPage?club=${id}`,
    })
      .then((context, data, next) => {
        // No response object when the markup comes from osmosis.parse(html).
        const response = context.doc().response;
        pageLoaded = !response || response.statusCode < 400;
        next(context, data);
      })
      .find(LICENCE_ROWS)
      .set(LICENCE_COLUMNS)
      .error((e) => {
        error("scraping error in /clubLicenceMembers")(e);
        // An empty .find() reports through this handler too; only a page
        // that never loaded is a failure.
        if (!pageLoaded) rej(e);
      })
      .data((row) => players.push(simplifyLinks(row)))
      .done(() => res({ players }));
  });
}

// Upstream publishes each ranking for the first half of the season, the
// second half, or both combined.
const ROUNDS = ["vorrunde", "rueckrunde", "gesamt"];

// The two ranking tables are not the same shape: the singles table carries
// an empty column between the team and the balance, the doubles table does
// not. Reading one with the other's offsets empties both score columns
// without failing, so the offsets live with the type.
const RANKING_TYPES = {
  singles: { ratingType: "topRatingTotal", balance: 5, diff: 6 },
  doubles: { ratingType: "topRatingsDouble", balance: 4, diff: 5 },
};

const rankingColumns = ({ balance, diff }) => ({
  rank: "td:nth-child(1)",
  name: "td:nth-child(2)",
  href: "td:nth-child(2) a@href",
  team: "td:nth-child(3)",
  balance: `td:nth-child(${balance})`,
  diff: `td:nth-child(${diff})`,
});

// A ranking lives on a different endpoint than the group page but is
// addressed by the same championship and group, so those are lifted off
// whatever league URL the client already holds.
const groupPortraitUrl = (url, ratingType, displayTyp) => {
  const { query } = parse(url, true);
  const params = new URLSearchParams({
    site: "GroupPortraitPage",
    displayTyp,
    type: ratingType,
    championship: query.championship ?? "",
    group: query.group ?? "",
  });
  return resolve(
    host,
    `/cgi-bin/WebObjects/nuLigaTTCH.woa/wa/groupPortrait?${params}`
  );
};

// Every row of the result table, headings included; isPlayerRow keeps the
// players. If it matches nothing the ranking is empty.
const RANKING_ROWS = "#content table.result-set tr";

// Both tables put their headings in ordinary rows, so a player has to be
// told apart by content. A balance is the marker: every player has one and
// no heading does. Rank is blank on tied rows, so it cannot mark a player row.
const isPlayerRow = (row) => /^\d+:\d+$/.test((row.balance ?? "").trim());

// Upstream numbers only the first row of an equal-ranked block and leaves
// the rest blank, so a tied player arrives with no rank of their own. The
// blank is a non-breaking space, which trim() removes, so it cannot be
// distinguished from a missing cell — the last rank seen is carried down
// instead.
const carryRank = () => {
  let current = "";
  return (row) => {
    const rank = (row.rank ?? "").trim();
    if (rank) current = rank;
    return { ...row, rank: current };
  };
};

// An error for input the caller got wrong, as opposed to a scrape that failed.
const badRequest = (message) =>
  Object.assign(new Error(message), { status: 400 });

const collectPlayers = (chain, pageLoaded) =>
  new Promise((res, rej) => {
    const rows = [];
    chain
      .data((row) => {
        if (isPlayerRow(row)) rows.push(simplifyLinks(row));
      })
      .error((e) => {
        error("scraping error in /groupRanking")(e);
        // An empty .find() reports through this handler too; only a page
        // that never loaded is a failure.
        if (!pageLoaded()) rej(e);
      })
      .done(() => res(rows.map(carryRank())));
  });

// The players of one league ranking. With html, that markup is parsed
// instead of fetching; otherwise url is a league URL carrying championship
// and group, and type ("singles" or "doubles") and displayTyp ("vorrunde",
// "rueckrunde" or "gesamt") choose the table. Resolves with
// { type, displayTyp, players }, where players is empty for a page without
// ranking rows. Rejects with an error whose status is 400 for an unknown
// type or round or a url without championship and group. Rejects with the
// scraper's error when the page could not be fetched (connection failure,
// empty body, or an HTTP status of 400 or above).
function groupRanking({ url, html, type = "singles", displayTyp = "gesamt" }) {
  if (!Object.hasOwn(RANKING_TYPES, type)) {
    return Promise.reject(
      badRequest(
        `unknown ranking type "${type}", expected one of ${Object.keys(
          RANKING_TYPES
        )}`
      )
    );
  }
  if (!ROUNDS.includes(displayTyp)) {
    return Promise.reject(
      badRequest(`unknown round "${displayTyp}", expected one of ${ROUNDS}`)
    );
  }
  const ranking = RANKING_TYPES[type];

  let portraitUrl;
  if (!html) {
    const { query } = parse(url, true);
    if (!query.championship || !query.group) {
      return Promise.reject(
        badRequest("league url needs a championship and a group")
      );
    }
    portraitUrl = groupPortraitUrl(url, ranking.ratingType, displayTyp);
  }

  let pageLoaded = false;
  return collectPlayers(
    sourceFor({ html, url: portraitUrl })
      .then((context, data, next) => {
        // No response object when the markup comes from osmosis.parse(html).
        const response = context.doc().response;
        pageLoaded = !response || response.statusCode < 400;
        next(context, data);
      })
      .find(RANKING_ROWS)
      .set(rankingColumns(ranking)),
    () => pageLoaded
  ).then((players) => ({ type, displayTyp, players }));
}

function clubTeams({ id, html }) {
  return new Promise((res, rej) => {
    sourceFor({
      html,
      url: `/cgi-bin/WebObjects/nuLigaTTCH.woa/wa/clubTeams?club=${id}`,
    })
      .find("#content")
      .set({
        title: "#content-row1 h1",
        teams: osmosis.find(TEAM_ROWS).set(TEAM_COLUMNS),
      })
      .error(error("scraping error in /clubTeams, continuing anyway"))
      .data((data) => {
        const name = splitTitle(data.title)[0];
        // Caching the club's name is keyed on its id, so there is nothing to
        // record when the page came from somewhere other than a club request.
        if (id) {
          models.Club.forge({ id })
            .save({ name })
            .catch(() => {
              models.Club.forge().save({ id, name });
            });
        }

        res({
          name,
          teams: toArray(data.teams).map(simplifyLinks),
        });
      });
  });
}

function team(query, expressRes) {
  const { format } = query;
  return new Promise((res, rej) => {
    sourceFor(query)
      .set({
        breadcrumbs: findBreadcrumbs(osmosis),
      })
      .find("#content")
      .do(
        osmosis.set({
          title: "#content-row1 h1",
          club: "#content-row1 table.result-set tr:first-child td a",
          clubHref: "#content-row1 table.result-set tr:first-child td a@href",
          locations:
            "#content-row1 table.result-set tr:first-child td:last-child:html",
        }),
        osmosis.set({
          players: osmosis
            .find("#content-row2 table.result-set tr:has(td:nth-child(2) a)")
            .set({
              name: "td:nth-child(2)",
              href: "td:nth-child(2) a@href",
              classification: "td:nth-child(3)",
              appearances: "td:nth-child(5)",
              balance: "td:nth-child(8)",
            }),
        }),
        osmosis.set({
          games: osmosis
            .find(
              "//table[@class='result-set'][count(preceding-sibling::*[1][self::h2][contains(.,'Spieltermine')]) > 0]//tr[position() != 1]",
            )
            .set({
              date: "td:nth-child(2)",
              time: "td:nth-child(3)",
              home: "td:nth-child(6)",
              guest: "td:nth-child(8)",
              result: "td:nth-child(10)",
              href: "td:nth-child(10) a@href",
            }),
        }),
      )
      .error(error("scraping error in /team, continuing anyway"))
      .data((data) => {
        if (format === "ics") {
          const cal = ical({ domain: "tt-mobile.ch", name: data.club });
          const league = `(${extractBreadcrumbs(data)[1]?.name || ""})`;
          cal.events(
            toArray(data.games)
              .map(simplifyLinks)
              .map((game) => ({
                ...game,
                isHome: !game.guest.includes(data.club),
              }))
              .map((game) => {
                const start = moment(
                  `${game.date} ${game.time}`,
                  "DD.MM.YYYY H:m",
                );
                return {
                  start: start.toDate(),
                  end: start.add(3, "h").toDate(),
                  summary: `${game.home} - ${game.guest} ${league}`,
                  description: game.isHome ? "Heimspiel" : "Auswärtsspiel",
                };
              }),
          );

          return cal.serve(expressRes);
        }

        const games = toArray(data.games)
          .map(simplifyLinks)
          .map(formatTime)
          .map((game) => ({
            ...game,
            opponent: game.guest.includes(data.club) ? game.home : game.guest,
            isHome: !game.guest.includes(data.club),
          }))
          .map((game) => ({
            ...game,
            result: game.isHome
              ? game.result
              : game.result.split(":").reverse().join(":"),
          }));
        res({
          ...data,
          games,
          locations: extractLocations(data.locations),
          league: splitTitle(data.title)[1],
          breadcrumbs: extractBreadcrumbs(data),
          name: splitTitle(data.title)[2],
          clubId: getClubId(data.clubHref),
          players: toArray(data.players).map(simplifyLinks),
        });
      });
  });
}

function extractLocations(html) {
  const rows = splitTitle(html);
  const result = [];
  for (const [i, row] of rows.entries()) {
    if (row.includes("Matchlocation")) {
      result.push(rows[i + 1]);
    }
  }
  return result.map((row) => row.split("<br>").join(", "));
}

const player1Lens = R.lensProp("player1");
const matchesLens = R.lensProp("matches");
const trimPlayers = R.over(
  matchesLens,
  R.map(R.over(player1Lens, R.toUpper())),
);

function game(query) {
  return new Promise((res, rej) => {
    sourceFor(query)
      .set({
        breadcrumbs: findBreadcrumbs(osmosis),
      })
      .find("#content")
      .set({
        title: "#content-row1 h1:html",
        matches: osmosis
          .find("table.result-set tr:has(td:nth-child(2) a)")
          .set({
            player1: "td:nth-child(2)",
            player1href: "td:nth-child(2) a@href",
            player1class: "td:nth-child(3)",
            player2: "td:nth-child(4)",
            player2href: "td:nth-child(4) a@href",
            player2class: "td:nth-child(5)",
            s1: "td:nth-child(6)",
            s2: "td:nth-child(7)",
            s3: "td:nth-child(8)",
            s4: "td:nth-child(9)",
            s5: "td:nth-child(10)",
            sets: "td:nth-child(11)",
            game: "td:nth-child(12)",
          }),
        summary: osmosis.find("table.result-set tr:last").set({
          balls: "td:nth(2)",
          sets: "td:nth(3)",
          game: "td:last",
        }),
      })
      .error(error("scraping error in /game, continuing anyway"))
      .data((data) => {
        const split = data.title.split("<br>").map((i) => i.trim());
        const lastParts = splitTitle(split[2]);
        res({
          ...data,
          breadcrumbs: extractBreadcrumbs(data),
          assoc: split[0],
          league: split[1],
          home: lastParts[0],
          guest: lastParts[1],
          date: lastParts[2]?.split(",")[1],
          time: lastParts[3],
          matches: toArray(data.matches).map((match) => ({
            ...match,
            player1href: simplify(match.player1href),
            player2href: simplify(match.player2href),
          })),
        });
      });
  });
}

function player(query) {
  return new Promise((res, rej) => {
    sourceFor(query)
      .set({
        breadcrumbs: findBreadcrumbs(osmosis),
      })
      .find("#content")
      .set({
        title: "#content-row1 h1",
        club: "#content-row1 > table.result-set:first tr:first-child td:last a",
        clubHref:
          "#content-row1 > table.result-set:first tr:first-child td:last a@href",
        classification:
          "#content-row1 > table.result-set:first tr:nth-child(4) td:last",
        seasons: osmosis
          .find("table.result-set:nth(1) tr:first-child td a")
          .set("name")
          .set({
            href: "@href",
          }),
        teams: osmosis
          .find("table.result-set table.result-set tr:nth-child(2) > td a")
          .set("name")
          .set({
            href: "@href",
          }),
        balances: osmosis
          .find(
            "table.result-set table.result-set tr:last-child > td:last-child",
          )
          .set("balance"),
        singles: osmosis
          .find(
            "#content-row1 > table.result-set:nth(2) tr:has(td:nth-child(3) a)",
          )
          .set({
            opponent: "td:nth-child(3)",
            href: "td:nth-child(3) a@href",
            classification: "td:nth-child(4)",
            sets: "td:nth-child(6)",
          }),
        doubles: osmosis
          .find(
            "#content-row1 > table.result-set:nth(3) tr:has(td:nth-child(3) a)",
          )
          .set({
            partner: "td:nth-child(3)",
            partnerHref: "td:nth-child(3) a@href",
            partnerClass: "td:nth-child(4)",
            opponent1: "td:nth-child(5) a:first",
            opponent2: "td:nth-child(5) a:last",
            sets: "td:nth-child(8)",
            game: "td:last-child",
          }),
        eloHref: "ul.content-tabs > li:first-child a@href",
      })
      .error(error("scraping error in /player, continuing anyway"))
      .data((data) => {
        let gender;
        if (data.classification) {
          gender = data.classification.includes("/") ? "f" : "m";
        }
        res({
          ...data,
          name: splitTitle(data.title)[1],
          clubId: getClubId(data.clubHref),
          breadcrumbs: extractBreadcrumbs(data),
          seasons: arrayify(data.seasons).map(simplifyLinks),
          teams: arrayify(data.teams)
            .map(simplifyLinks)
            .filter((t) => t.href),
          balances: unique(
            arrayify(data.balances)
              .map((b) => b.balance)
              .join("\n")
              .split("\n")
              .filter((str) => str.trim())
              .map((str) => ({
                team: str.substr(0, str.indexOf(":")).trim(),
                data: str.substr(str.indexOf(":") + 1).trim(),
              }))
              .filter((e) => e.team.trim()),
          ),
          singles: toArray(data.singles).map(simplifyLinks),
          doubles: toArray(data.doubles).map(simplifyObject("partnerHref")),
          eloHref: simplify(data.eloHref),
          gender,
        });
      });
  });
}

function elo(query) {
  return new Promise((res, rej) => {
    sourceFor(query)
      .find("#content")
      .set({
        playerHref: "ul.content-tabs > li:last-child a@href",
        start: "table tr:has(td > b:contains('Elo-Wert')):first td:last",
        endDate:
          "table.result-set.table-layout-fixed:first tbody tr:first td:first-child",
        startDate:
          "table.result-set.table-layout-fixed:last tbody tr:last td:first-child",
        data: osmosis.find("table.result-set.table-layout-fixed tbody tr").set({
          myElo: "td:nth-child(3)",
          opponentElo: "td:nth-child(5)",
          won: "td:nth-child(6):has(img)",
          delta: "td:last-child",
        }),
      })
      .error(error("scraping error in /elo, continuing anyway"))
      .data((data) => {
        let current = parseInt(data.start);
        const start = current;
        let result = [start];

        arrayify(data.data)
          .filter((row) => row.delta)
          .forEach((row) => {
            current = current - parseFloat(row.delta.replace(",", "."));
            result.push(current);
          });
        result.reverse();
        current = result[result.length - 1];
        // preview: elo values for both players, but no delta yet on click-tt
        arrayify(data.data)
          .filter((row) => !row.delta && row.myElo && row.opponentElo)
          .reverse()
          .forEach((row) => {
            current =
              current +
              eloDiff(row.myElo, row.opponentElo, row.won !== undefined);
            result.push(current);
          });

        res({
          ...data,
          playerHref: simplify(data.playerHref),
          start,
          data: result.map((x) => Math.round(100 * x) / 100),
        });
      });
  });
}

function eloDiff(eloA, eloB, won = true) {
  const pToWin = 1 / (1 + 10 ** ((eloB - eloA) / 200));
  return won ? 15 * (1 - pToWin) : -15 * pToWin;
}

function me(query) {
  return new Promise((res, rej) => {
    sourceFor(query)
      .set({
        breadcrumbs: findBreadcrumbs(osmosis),
      })
      .find("#content")
      .set({
        title: "#content-row1 h1",
        club: "#content-row1 > table.result-set:first tr:first-child td:last a",
        clubHref:
          "#content-row1 > table.result-set:first tr:first-child td:last a@href",
        classification:
          "#content-row1 > table.result-set:first tr:nth-child(4) td:last",
        teams: osmosis
          .find("table.result-set table.result-set tr:nth-child(2) > td a")
          .set("name")
          .set({
            href: "@href",
          }),
        balances: osmosis
          .find(
            "table.result-set table.result-set tr:last-child > td:last-child",
          )
          .set("balance"),
      })
      .error(error("scraping error in /me, continuing anyway"))
      .data((data) => {
        res({
          ...data,
          name: splitTitle(data.title)[1],
          clubId: getClubId(data.clubHref),
          breadcrumbs: extractBreadcrumbs(data),
          teams: arrayify(data.teams)
            .map(simplifyLinks)
            .filter((t) => t.href),
          balance: unique(
            arrayify(data.balances)
              .map((b) => b.balance)
              .join("\n")
              .split("\n")
              .filter((str) => !!str.trim())
              .map((str) => ({
                team: str.substr(0, str.indexOf(":")).trim(),
                data: str.substr(str.indexOf(":") + 1).trim(),
              })),
          ),
        });
      });
  });
}

function _search(filters) {
  return new Promise((res, rej) => {
    osmosis
      .post(resolve(host, `/cgi-bin/WebObjects/nuLigaTTCH.woa/wa/eloFilter`), {
        ...filters,
        WOSubmitAction: "eloFilter",
        federation: "STT",
        rankingDate: "10.07.2026",
      })
      .set({
        name: osmosis.find("table.result-set > tbody > tr").set({
          name: "td:first-child a",
          href: "td:first-child a@href",
          club: "td:nth-child(3)",
          elo: "td:nth-child(4)",
        }),
      })
      .error(R.pipe(error("search"), rej))
      .data((data) => res(arrayify(data.name).filter(Boolean).map(simplifyLinks)));
  });
}

function termToNames(term) {
  if (term.includes(",")) {
    const parts = term.split(",")
    return { lastName: parts[0].trim(), firstName: parts[1].trim()}
  }
  if (term.includes(" ")) {
    const [lastName, ...firstNames] = term.split(" ").reverse()
    return {
      lastName: lastName.trim(),
      firstName: firstNames.join(" ").trim()
    }
  }
  return null;
}

async function search(term) {
  const parts = termToNames(term);

  if (parts) {
    const results = await _search({
      firstname: parts.firstName,
      lastname: parts.lastName
    });
    if (!results.length) {
      // no results? try the other way around
      return await _search({
        firstname: parts.lastName,
        lastname: parts.firstName
      });
    }
    return results;
  }

  const values = await Promise.all([
    _search({lastname: term}),
    _search({firstname: term}),
  ]);

  return [...values?.[0], ...values?.[1]];
}

function regionSchedule({ championship, date }) {
  const monday = date.startOf("isoWeek");
  const dayOfYear = monday.format("DDD");
  const month = monday.format("M") - 1;

  return new Promise((res, rej) => {
    osmosis
      .post(
        resolve(
          host,
          `/cgi-bin/WebObjects/nuLigaTTCH.woa/wa/regionMeetingFilter`,
        ),
        {
          championship,
          dayOfYear,
          month,
          filterHomeGuestBackup: false,
        },
      )
      .set({
        games: osmosis.find("table.result-set > tr:not(:first-child)").set({
          date: "td:nth-child(2)",
          time: "td:nth-child(3)",
          col5: "td:nth-child(5)",
          col6: "td:nth-child(6)",
          col7: "td:nth-child(7)",
          col8: "td:nth-child(8)",
          col9: "td:nth-child(9)",
          col10: "td:nth-child(10)",
          col10href: "td:nth-child(10) a@href",
          col11: "td:nth-child(11)",
          col11href: "td:nth-child(11) a@href",
        }),
      })
      .error(error("scraping error in /regionSchedule, continuing anyway"))
      .data((data) => {
        data.games = (data.games || []).map((game) => {
          // sometimes the "Runde" column is missing
          if (isNaN(game.col5)) {
            return {
              date: game.date,
              time: game.time,
              league: game.col5,
              home: game.col6,
              guest: game.col8,
              result: game.col10,
              resultHref: simplify(game.col10href),
            };
          }
          return {
            date: game.date,
            time: game.time.match(/[0-9]{2}:[0-9]{2}/)[0],
            league: game.col6,
            home: game.col7,
            guest: game.col9,
            result: game.col11,
            resultHref: simplify(game.col11href),
          };
        });
        const chunks = asChunks(toArray(data.games).filter(Boolean));
        return res({ chunks });
      });
  });
}

module.exports = {
  endpointQuery,
  arrayify,
  parseClubProfile,
  assocHistory,
  assoc,
  league,
  team,
  club,
  clubTeams,
  groupRanking,
  groupPortraitUrl,
  clubLicenceMembers,
  game,
  player,
  elo,
  me,
  search,
  regionSchedule,
};
