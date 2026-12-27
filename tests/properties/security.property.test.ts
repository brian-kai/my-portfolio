// Property-based tests for the request-filtering and output-encoding layer (bug class from PR #15:
// unsafe hrefs, script breakout in JSON-LD, scanner probes, spoofed internal headers, rate limits, CSP).
// Every test states a rule that must hold for all inputs, not for one hand-picked example.
import assert from "node:assert/strict";
import test from "node:test";
import fc from "fast-check";
import {
  RateLimiter,
  buildContentSecurityPolicy,
  getClientIp,
  getStaticSecurityHeaders,
  hasBlockedInternalHeaders,
  isAllowedMethod,
  isApiPath,
  isBlockedProbePath,
  isBlockedUserAgent,
  isSafeHref,
  safeJsonLdStringify,
} from "../../lib/security";
import { siteSurfacePaths } from "../site-surface";

const BASE = new URL("https://safe.invalid/");
const NAVIGABLE_PROTOCOLS = new Set(["http:", "https:", "mailto:"]);

// ---------------------------------------------------------------------------------------------
// isSafeHref
// ---------------------------------------------------------------------------------------------

const hrefPrefix = fc.constantFrom(
  "javascript:", "JaVaScRiPt:", "java\tscript:", "java\nscript:", " javascript:", "\u0000javascript:",
  "data:text/html,", "vbscript:", "file:///", "blob:", "//", "/\\", "\\\\", "\\/", "/\t/", "/ /", "/\n/",
  "http:", "https:", "http://", "https://", "HTTPS://", "mailto:", "MAILTO:", "#", "/", "./", "../", "?", "",
);

/** What an author (or attacker-controlled data) could put in an href. */
const anyHref = fc.oneof(
  fc.string({ unit: "binary", maxLength: 40 }),
  fc.string({ unit: "binary-ascii", maxLength: 40 }),
  fc.tuple(hrefPrefix, fc.string({ unit: "binary-ascii", maxLength: 30 })).map(([a, b]) => a + b),
  fc.tuple(hrefPrefix, fc.domain(), fc.webPath()).map(([a, b, c]) => a + b + c),
);

test("isSafeHref: an accepted href navigates only to http(s)/mailto, and a relative one stays on this origin", () => {
  fc.assert(
    fc.property(anyHref, (href) => {
      if (!isSafeHref(href)) return;
      // Browsers silently drop surrounding spaces/C0 controls and every tab or newline before
      // parsing a URL, so an accepted href must not contain any of them.
      assert.equal(href, href.trim());
      assert.doesNotMatch(href, /[\u0000-\u001F\u007F]/);
      const target = new URL(href, BASE);
      assert.ok(NAVIGABLE_PROTOCOLS.has(target.protocol), `${JSON.stringify(href)} → ${target.protocol}`);
      if (href.startsWith("/") || href.startsWith("#")) {
        assert.equal(target.origin, BASE.origin, `${JSON.stringify(href)} leaves the site`);
      }
    }),
    { numRuns: 3000 },
  );
});

test("isSafeHref rejects script-capable schemes however they are disguised", () => {
  const noise = fc.constantFrom("\t", "\n", "\r", "\u0000", "\u000B", " ");
  const disguised = fc
    .tuple(
      fc.constantFrom("javascript", "data", "vbscript", "file", "blob"),
      fc.array(fc.tuple(fc.nat(), noise), { maxLength: 3 }),
      fc.boolean(),
      fc.string({ maxLength: 20 }),
    )
    .chain(([scheme, insertions, leadingSpace, payload]) =>
      fc.mixedCase(fc.constant(scheme)).map((cased) => {
        let disguisedScheme = cased;
        for (const [position, char] of insertions) {
          const at = position % (disguisedScheme.length + 1);
          disguisedScheme = disguisedScheme.slice(0, at) + char + disguisedScheme.slice(at);
        }
        return `${leadingSpace ? " " : ""}${disguisedScheme}:${payload}`;
      }),
    );
  fc.assert(fc.property(disguised, (href) => !isSafeHref(href)));

  const offSite = fc.tuple(fc.constantFrom("//", "/\\", "\\\\", "\\/", "/\t/", "/\n/", "/ /"), fc.domain());
  fc.assert(fc.property(offSite, ([prefix, host]) => !isSafeHref(`${prefix}${host}`)));
});

test("isSafeHref accepts every well-formed http(s) URL, site path, fragment and RFC 6068 mailto", () => {
  fc.assert(
    fc.property(
      fc.webUrl({ validSchemes: ["http", "https"], withQueryParameters: true, withFragments: true }),
      (url) => isSafeHref(url),
    ),
  );
  fc.assert(
    fc.property(fc.webPath(), (path) => {
      fc.pre(path.startsWith("/") && !path.startsWith("//"));
      return isSafeHref(path);
    }),
  );
  fc.assert(fc.property(fc.webFragments(), (fragment) => isSafeHref(`#${fragment}`)));
  fc.assert(
    fc.property(fc.emailAddress(), (address) => {
      const at = address.lastIndexOf("@");
      // RFC 6068: the address part of a mailto URL is percent-encoded.
      const href = `mailto:${encodeURIComponent(address.slice(0, at))}@${address.slice(at + 1)}`;
      return isSafeHref(href);
    }),
  );
});

// ---------------------------------------------------------------------------------------------
// safeJsonLdStringify
// ---------------------------------------------------------------------------------------------

test("safeJsonLdStringify is lossless and can never end the <script> element it is embedded in", () => {
  const htmlish = fc.string({
    unit: fc.constantFrom("<", ">", "&", "/", "!", "-", "s", "c", "r", "i", "p", "t", "S", "C", "R", "I", "P", "T",
      " ", " ", '"', "\\", " ", "\n"),
  });
  const value = fc.oneof(
    fc.jsonValue(),
    htmlish,
    fc.dictionary(htmlish, fc.oneof(htmlish, fc.jsonValue())),
    fc.array(htmlish),
  );
  fc.assert(
    fc.property(value, (input) => {
      const output = safeJsonLdStringify(input);
      // The HTML tokenizer leaves script data only on "</script" or "<!--"; both need "<".
      assert.doesNotMatch(output, /[<>&]/);
      assert.deepEqual(JSON.parse(output), JSON.parse(JSON.stringify(input) ?? "null"));
    }),
    { numRuns: 1000 },
  );
});

// ---------------------------------------------------------------------------------------------
// isAllowedMethod
// ---------------------------------------------------------------------------------------------

const READ_ONLY_METHODS = ["GET", "HEAD", "OPTIONS"];
const KNOWN_METHODS = [
  ...READ_ONLY_METHODS, "POST", "PUT", "PATCH", "DELETE", "CONNECT", "TRACE", "PROPFIND", "PROPPATCH",
  "MKCOL", "COPY", "MOVE", "LOCK", "UNLOCK", "SEARCH", "QUERY", "PURGE",
];

test("isAllowedMethod admits exactly the read-only methods, in any letter case and padding", () => {
  const padding = fc.constantFrom("", " ", "\t", "  ");
  fc.assert(
    fc.property(
      fc.constantFrom(...KNOWN_METHODS).chain((method) => fc.mixedCase(fc.constant(method))),
      padding,
      padding,
      (method, before, after) =>
        isAllowedMethod(`${before}${method}${after}`) === READ_ONLY_METHODS.includes(method.toUpperCase()),
    ),
  );
  fc.assert(
    fc.property(fc.string({ unit: "binary-ascii" }), (method) =>
      !isAllowedMethod(method) || READ_ONLY_METHODS.includes(method.trim().toUpperCase()),
    ),
  );
});

// ---------------------------------------------------------------------------------------------
// isBlockedProbePath / isApiPath
// ---------------------------------------------------------------------------------------------

const safeSegment = fc.stringMatching(/^[a-z0-9][a-z0-9-]{0,11}$/);
const probeSuffix = fc.string({ unit: fc.constantFrom("a", "Z", "0", "-", "_", ".", "/", "~"), maxLength: 12 });

/** Paths that scanners request, one generator per family of rule in isBlockedProbePath. */
const probePath = fc.oneof(
  // Root prefixes, followed by anything.
  fc.tuple(
    fc.constantFrom("/.env", "/.git", "/.svn", "/.htaccess", "/.ds_store", "/wp-admin", "/wp-login", "/wp-content",
      "/wp-includes", "/xmlrpc.php", "/phpinfo", "/phpmyadmin", "/cgi-bin", "/actuator", "/admin", "/console"),
    probeSuffix,
  ).map(([prefix, suffix]) => prefix + suffix),
  // Exact paths and their sub-paths.
  fc.tuple(fc.constantFrom("/server-status", "/graphql"), fc.option(fc.array(safeSegment, { maxLength: 3 }))).map(
    ([path, sub]) => (sub === null ? path : `${path}/${sub.join("/")}`),
  ),
  // Hidden VCS / secret files at any depth.
  fc.tuple(
    fc.array(safeSegment, { maxLength: 3 }),
    fc.oneof(
      fc.tuple(fc.constantFrom(".env", ".git", ".svn"), probeSuffix.filter((s) => !s.includes("/"))).map(([a, b]) => a + b),
      fc.constantFrom(".htaccess", ".ds_store"),
    ),
  ).map(([dirs, file]) => `/${[...dirs, file].join("/")}`),
  // Server-side source, dumps, backups and config files at any depth.
  fc.tuple(
    fc.array(safeSegment, { maxLength: 3 }),
    safeSegment,
    fc.constantFrom(".php", ".asp", ".aspx", ".jsp", ".sql", ".bak", ".old", ".orig", ".ini", ".log", ".sh", ".yml",
      ".yaml", ".toml", ".env"),
  ).map(([dirs, name, extension]) => `/${[...dirs, name + extension].join("/")}`),
);

const asciiMixedCase = (path: string) => fc.mixedCase(fc.constant(path));

function percentEncodeSome(path: string, mask: boolean[], lowerHex: boolean[]): string {
  return Array.from(path, (char, index) => {
    if (!mask[index] || char === "/") return char;
    const hex = char.charCodeAt(0).toString(16).padStart(2, "0");
    return `%${lowerHex[index] ? hex : hex.toUpperCase()}`;
  }).join("");
}

test("isBlockedProbePath blocks every scanner path family, in any letter case", () => {
  fc.assert(fc.property(probePath.chain(asciiMixedCase), (path) => isBlockedProbePath(path)), { numRuns: 2000 });
});

test("isBlockedProbePath sees through percent-encoding, whatever else the path contains", () => {
  const junk = fc.constantFrom("", "/%zz", "/%", "/100%", "/%e0%a4", "/%E0%A4%A", "/caf%C3%A9");
  const encodedProbe = probePath.chain((path) =>
    fc.tuple(
      fc.constant(path),
      fc.array(fc.boolean(), { minLength: path.length, maxLength: path.length }),
      fc.array(fc.boolean(), { minLength: path.length, maxLength: path.length }),
      junk,
    ),
  );
  fc.assert(
    fc.property(encodedProbe, ([path, mask, lowerHex, tail]) =>
      isBlockedProbePath(percentEncodeSome(path, mask, lowerHex) + tail),
    ),
    { numRuns: 2000 },
  );
});

test("isBlockedProbePath never blocks a page, file or image the site actually serves", async () => {
  const surface = await siteSurfacePaths();
  assert.ok(surface.length > 20, "expected the site surface to be discovered");
  for (const path of [...surface, "/.WELL-KNOWN/security.txt", "/old-page"]) {
    assert.equal(isBlockedProbePath(path), false, `${path} is part of the site but is blocked`);
  }
});

test("isApiPath matches /api and everything below it, and nothing else", () => {
  fc.assert(
    fc.property(fc.mixedCase(fc.constant("/api")), fc.string(), (api, rest) =>
      isApiPath(api) && isApiPath(`${api}/${rest}`),
    ),
  );
  fc.assert(
    fc.property(
      fc.mixedCase(fc.constant("/api")),
      fc.string({ minLength: 1 }).filter((rest) => !rest.startsWith("/")),
      (api, rest) => !isApiPath(api + rest),
    ),
  );
});

// ---------------------------------------------------------------------------------------------
// isBlockedUserAgent / hasBlockedInternalHeaders / getClientIp
// ---------------------------------------------------------------------------------------------

const SCANNER_TOKENS = [
  "sqlmap", "nikto", "nessus", "masscan", "zgrab", "nmap", "nuclei", "dirbuster", "gobuster", "ffuf", "wpscan",
  "acunetix", "havij", "openvas", "netsparker", "burpsuite", "httrack", "scrapy",
];

const LEGITIMATE_USER_AGENTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 14.7; rv:133.0) Gecko/20100101 Firefox/133.0",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
  "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
  "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
  "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
  "DuckDuckBot/1.1; (+http://duckduckgo.com/duckduckbot.html)",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.1 Safari/605.1.15 (Applebot/0.1; +http://www.apple.com/go/applebot)",
  "LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)",
  "Twitterbot/1.0",
  "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
  "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)",
  "Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)",
  "WhatsApp/2.23.20.0",
  "Line/14.0.0", "OpenMapClient/1.0",
  "TelegramBot (like TwitterBot)",
  "Mozilla/5.0 (compatible; YandexBot/3.0; +http://yandex.com/bots)",
  "Mozilla/5.0 (compatible; Baiduspider/2.0; +http://www.baidu.com/search/spider.html)",
  "Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 Chrome-Lighthouse",
  "curl/8.11.0",
];

test("isBlockedUserAgent blocks every scanner token as a word, in any case and position", () => {
  const nonLetter = fc.constantFrom(" ", "/", "-", "_", "(", ")", ";", "0", "1", "9", ".", "+", ":");
  const ua = fc
    .tuple(
      fc.option(fc.tuple(fc.string({ maxLength: 15 }), nonLetter).map(([text, boundary]) => text + boundary)),
      fc.constantFrom(...SCANNER_TOKENS).chain((token) => fc.mixedCase(fc.constant(token))),
      fc.option(fc.tuple(nonLetter, fc.string({ maxLength: 15 })).map(([boundary, text]) => boundary + text)),
    )
    .map(([before, token, after]) => `${before ?? ""}${token}${after ?? ""}`);
  fc.assert(fc.property(ua, (userAgent) => isBlockedUserAgent(userAgent)), { numRuns: 1000 });
});

test("isBlockedUserAgent never blocks real browsers and crawlers, or a token inside a longer word", () => {
  for (const userAgent of LEGITIMATE_USER_AGENTS) {
    assert.equal(isBlockedUserAgent(userAgent), false, userAgent);
  }
  assert.equal(isBlockedUserAgent(null), false);
  assert.equal(isBlockedUserAgent(""), false);

  const letters = fc.string({ unit: fc.constantFrom("x", "q", "w", "k", "X", "Q"), maxLength: 4 });
  const embedded = fc
    .tuple(letters, fc.constantFrom(...SCANNER_TOKENS), letters)
    .filter(([before, , after]) => before.length + after.length > 0)
    .map(([before, token, after]) => `Mozilla/5.0 ${before}${token}${after}/1.0`);
  fc.assert(fc.property(embedded, (userAgent) => !isBlockedUserAgent(userAgent)));
});

const INTERNAL_HEADERS = [
  "x-middleware-subrequest", "x-middleware-invoke", "x-invoke-path", "x-invoke-query",
  "x-middleware-override-headers", "x-now-route-matches",
];

test("hasBlockedInternalHeaders flags a request iff it carries any Next.js internal header, in any case", () => {
  const benignNames = fc.uniqueArray(
    fc.constantFrom("accept", "user-agent", "x-forwarded-for", "x-request-id", "x-middleware", "x-invoke", "referer",
      "x-nextjs-data", "next-router-prefetch", "rsc", "cookie"),
    { maxLength: 5 },
  );
  for (const name of INTERNAL_HEADERS) assert.ok(hasBlockedInternalHeaders(new Headers({ [name]: "1" })), name);
  const internalNames: fc.Arbitrary<string[]> = fc
    .subarray(INTERNAL_HEADERS)
    .chain((names) => fc.tuple(...names.map((name) => fc.mixedCase(fc.constant(name)))))
    .map((names) => [...names]);
  fc.assert(
    fc.property(internalNames, benignNames, (internal, benign) => {
      const headers = new Headers();
      for (const name of [...benign, ...internal]) headers.set(name, "1");
      return hasBlockedInternalHeaders(headers) === internal.length > 0;
    }),
  );
});

test("getClientIp returns a bounded, header-safe key, and the first forwarded hop when it is an IP", () => {
  const headerValue = fc.string({ unit: "binary-ascii", maxLength: 80 });
  fc.assert(
    fc.property(fc.option(headerValue), fc.option(headerValue), (forwardedFor, realIp) => {
      const init: Record<string, string> = {};
      if (forwardedFor !== null) init["x-forwarded-for"] = forwardedFor;
      if (realIp !== null) init["x-real-ip"] = realIp;
      let headers: Headers;
      try {
        headers = new Headers(init);
      } catch {
        fc.pre(false); // Not a value an HTTP request can carry.
        return;
      }
      assert.match(getClientIp(headers), /^(?:unknown|[A-Za-z0-9.:_-]{1,64})$/);
    }),
    { numRuns: 1000 },
  );
  fc.assert(
    fc.property(fc.oneof(fc.ipV4(), fc.ipV6()), fc.array(fc.ipV4(), { maxLength: 3 }), (ip, laterHops) => {
      const headers = new Headers({ "x-forwarded-for": [ip, ...laterHops].join(", "), "x-real-ip": "10.9.9.9" });
      return getClientIp(headers) === ip;
    }),
  );
});

// ---------------------------------------------------------------------------------------------
// RateLimiter: model-based test against an executable specification
// ---------------------------------------------------------------------------------------------

type Entry = { key: string; count: number; resetAt: number };

/** The specification: fixed windows per key; at capacity, drop expired entries, then the oldest. */
class SpecLimiter {
  entries: Entry[] = [];
  readonly max: number;
  readonly windowMs: number;
  readonly capacity: number;

  constructor(max: number, windowMs: number, capacity: number) {
    this.max = max;
    this.windowMs = windowMs;
    this.capacity = capacity;
  }

  check(key: string, now: number) {
    const index = this.entries.findIndex((entry) => entry.key === key);
    if (index >= 0) {
      const entry = this.entries[index];
      if (entry.resetAt > now) {
        if (entry.count >= this.max) return { allowed: false, limit: this.max, remaining: 0, resetAt: entry.resetAt };
        entry.count += 1;
        return { allowed: true, limit: this.max, remaining: Math.max(0, this.max - entry.count), resetAt: entry.resetAt };
      }
      this.entries.splice(index, 1);
    }
    if (this.entries.length >= this.capacity) {
      this.entries = this.entries.filter((entry) => entry.resetAt > now);
      while (this.entries.length >= this.capacity) this.entries.shift();
    }
    const allowed = this.max >= 1;
    this.entries.push({ key, count: allowed ? 1 : 0, resetAt: now + this.windowMs });
    return { allowed, limit: this.max, remaining: Math.max(0, this.max - 1), resetAt: now + this.windowMs };
  }
}

const limiterScenario = fc.record({
  max: fc.integer({ min: 0, max: 5 }),
  windowMs: fc.integer({ min: 1, max: 300 }),
  capacity: fc.integer({ min: 1, max: 6 }),
  requests: fc.array(
    fc.record({
      key: fc.constantFrom("a", "b", "c", "d", "e", "f", "g", "h"),
      advance: fc.oneof(fc.constant(0), fc.integer({ min: 0, max: 40 }), fc.integer({ min: 0, max: 400 })),
    }),
    { maxLength: 150 },
  ),
});

test("RateLimiter behaves exactly like its specification on every request sequence (monotonic clock)", () => {
  fc.assert(
    fc.property(limiterScenario, ({ max, windowMs, capacity, requests }) => {
      const limiter = new RateLimiter({ maxRequests: max, windowMs, maxEntries: capacity });
      const spec = new SpecLimiter(max, windowMs, capacity);
      let now = 1_000;
      for (const { key, advance } of requests) {
        now += advance;
        assert.deepEqual(limiter.check(key, now), spec.check(key, now));
      }
    }),
    { numRuns: 1000 },
  );
});

test("a rate-limit window lasts windowMs of elapsed time, even if the wall clock is set back", (t) => {
  // Windows are measured on a monotonic clock. On Date.now() a clock step (NTP, a VM resuming)
  // would keep a client blocked for as long as the clock was set back.
  let elapsed = 0;
  t.mock.method(performance, "now", () => elapsed);
  const limiter = new RateLimiter({ maxRequests: 1, windowMs: 40 });
  assert.equal(limiter.check("client").allowed, true);
  assert.equal(limiter.check("client").allowed, false);
  const wallClock = Date.now();
  t.mock.method(Date, "now", () => wallClock - 10 * 60_000);
  elapsed = 39;
  assert.equal(limiter.check("client").allowed, false);
  elapsed = 40;
  assert.equal(limiter.check("client").allowed, true, "still blocked after the window ended");
});

test("RateLimiter: while every client fits, no key gets more than the limit in one window", () => {
  fc.assert(
    fc.property(limiterScenario, ({ max, windowMs, requests }) => {
      const clients = new Set(requests.map(({ key }) => key)).size;
      const limiter = new RateLimiter({ maxRequests: max, windowMs, maxEntries: Math.max(1, clients) });
      const allowedPerWindow = new Map<string, number>();
      let now = 1_000;
      for (const { key, advance } of requests) {
        now += advance;
        const result = limiter.check(key, now);
        assert.ok(result.resetAt > now && result.resetAt <= now + windowMs);
        if (result.allowed) {
          const window = `${key}@${result.resetAt}`;
          const used = (allowedPerWindow.get(window) ?? 0) + 1;
          allowedPerWindow.set(window, used);
          assert.ok(used <= max, `${used} requests allowed in one window, limit ${max}`);
          assert.equal(result.remaining, max - used);
        } else {
          assert.equal(result.remaining, 0);
        }
      }
    }),
    { numRuns: 1000 },
  );
});

test("RateLimiter memory stays within capacity, and a full table never locks out a new client", () => {
  // At capacity the oldest live client is forgotten and starts a fresh window: the limiter fails
  // open for that client rather than refusing every newcomer (which spoofed keys could force).
  fc.assert(
    fc.property(limiterScenario, ({ max, windowMs, capacity, requests }) => {
      const limiter = new RateLimiter({ maxRequests: max, windowMs, maxEntries: capacity });
      const entries = Reflect.get(limiter, "entries") as Map<string, { resetAt: number }>;
      let now = 1_000;
      for (const { key, advance } of requests) {
        now += advance;
        const known = entries.get(key);
        const result = limiter.check(key, now);
        if (!known || known.resetAt <= now) assert.equal(result.allowed, max >= 1, `new client ${key} refused`);
        assert.ok(result.remaining >= 0 && result.remaining <= Math.max(0, max - 1));
        assert.ok(entries.size <= capacity, `limiter holds ${entries.size} keys, capacity ${capacity}`);
      }
    }),
    { numRuns: 1000 },
  );
});

// ---------------------------------------------------------------------------------------------
// Content-Security-Policy and static headers
// ---------------------------------------------------------------------------------------------

function parsePolicy(policy: string) {
  const directives = policy
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => part.split(/\s+/));
  return new Map(directives.map(([name, ...sources]) => [name, sources] as const));
}

test("buildContentSecurityPolicy: no nonce value can add, remove or weaken a directive", () => {
  fc.assert(
    fc.property(fc.string({ unit: "binary", maxLength: 60 }), fc.boolean(), fc.boolean(), (nonce, isDev, isHttps) => {
      const policy = buildContentSecurityPolicy({ nonce, isDev, isHttps });
      assert.doesNotMatch(policy, /[\r\n,]/, "a header value must stay one line and one policy");
      const directives = parsePolicy(policy);
      assert.equal(directives.size, policy.split(";").length, "directive names are unique");

      const expectedNames = ["default-src", "script-src", "style-src", "img-src", "font-src", "connect-src",
        "object-src", "base-uri", "form-action", "frame-ancestors", "frame-src",
        ...(isHttps ? ["upgrade-insecure-requests"] : [])];
      assert.deepEqual([...directives.keys()], expectedNames);

      const scriptSources = directives.get("script-src") ?? [];
      assert.equal(scriptSources.length, isDev ? 4 : 3, `script-src was ${scriptSources.join(" ")}`);
      assert.equal(scriptSources[0], "'self'");
      assert.match(scriptSources[1], /^'nonce-[A-Za-z0-9+/_=-]*'$/);
      assert.equal(scriptSources[2], "'strict-dynamic'");
      assert.equal(scriptSources.includes("'unsafe-eval'"), isDev);
      assert.equal(scriptSources.includes("'unsafe-inline'"), false);

      assert.deepEqual(directives.get("default-src"), ["'self'"]);
      assert.deepEqual(directives.get("style-src"), ["'self'", "'unsafe-inline'"]);
      assert.deepEqual(directives.get("img-src"), ["'self'", "data:", "blob:"]);
      assert.deepEqual(directives.get("font-src"), ["'self'"]);
      assert.deepEqual(directives.get("connect-src"), isDev ? ["'self'", "ws:", "wss:"] : ["'self'"]);
      assert.deepEqual(directives.get("frame-src"), ["'none'"]);
      assert.deepEqual(directives.get("object-src"), ["'none'"]);
      assert.deepEqual(directives.get("base-uri"), ["'self'"]);
      assert.deepEqual(directives.get("frame-ancestors"), ["'none'"]);
      assert.deepEqual(directives.get("form-action"), ["'self'"]);
    }),
    { numRuns: 2000 },
  );
});

test("buildContentSecurityPolicy keeps any base64 nonce verbatim", () => {
  const base64Nonce = fc.stringMatching(/^[A-Za-z0-9+/]{8,64}={0,2}$/);
  fc.assert(
    fc.property(base64Nonce, fc.boolean(), fc.boolean(), (nonce, isDev, isHttps) =>
      buildContentSecurityPolicy({ nonce, isDev, isHttps }).includes(`'nonce-${nonce}'`),
    ),
  );
});

test("getStaticSecurityHeaders: unique names, single-line values, and framing denied consistently with the CSP", () => {
  const headers = getStaticSecurityHeaders();
  const names = headers.map(({ key }) => key.toLowerCase());
  assert.equal(new Set(names).size, names.length);
  for (const { key, value } of headers) {
    assert.match(key, /^[A-Za-z0-9-]+$/);
    assert.doesNotMatch(value, /[\r\n]/);
  }
  const get = (name: string) => headers.find(({ key }) => key.toLowerCase() === name)?.value ?? "";
  const maxAge = Number(/max-age=(\d+)/.exec(get("strict-transport-security"))?.[1]);
  assert.ok(maxAge >= 31_536_000, "HSTS preload needs max-age of at least one year");
  assert.match(get("strict-transport-security"), /includeSubDomains/);
  assert.match(get("strict-transport-security"), /preload/);
  assert.equal(get("x-frame-options"), "DENY");
  const csp = parsePolicy(buildContentSecurityPolicy({ nonce: "abc", isDev: false, isHttps: true }));
  assert.deepEqual(csp.get("frame-ancestors"), ["'none'"]);
  for (const feature of get("permissions-policy").split(",")) {
    assert.match(feature.trim(), /^[a-z-]+=\(\)$/, "every listed feature is disabled for all origins");
  }
});
