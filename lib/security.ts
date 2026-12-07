const CONTROL_CHAR_REGEX = /[\u0000-\u001F\u007F]/;

const ALLOWED_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

// Scanner probes: admin consoles and CMS paths, secrets, version control, server-side scripts and
// backups. Matched case-insensitively against the raw and the percent-decoded path.
const PROBE_PREFIX =
  /^\/(wp-admin|wp-login|wp-content|wp-includes|xmlrpc\.php|phpinfo|phpmyadmin|cgi-bin|actuator|admin|console|\.htaccess|\.ds_store)/;
const PROBE_PATH = /^\/(server-status|graphql)(\/|$)/;
const PROBE_SEGMENT = /^\.(env|git|svn)|^\.(htaccess|ds_store)$|\.(php|aspx?|jsp|sql|bak|old|orig|ini|log|sh|ya?ml|toml|env)$/;

const BLOCKED_USER_AGENT_PATTERN =
  /(?<![a-z])(sqlmap|nikto|nessus|masscan|zgrab|nmap|nuclei|dirbuster|gobuster|ffuf|wpscan|acunetix|havij|openvas|netsparker|burpsuite|httrack|scrapy)(?![a-z])/i;

const BLOCKED_INTERNAL_HEADERS = [
  "x-middleware-subrequest",
  "x-middleware-invoke",
  "x-invoke-path",
  "x-invoke-query",
  "x-middleware-override-headers",
  "x-now-route-matches",
] as const;

export type RateLimitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
};

function parseUrl(href: string, base?: string): URL | null {
  try {
    return new URL(href, base);
  } catch {
    return null;
  }
}

/**
 * Validates href values used in links and buttons.
 * Allows only relative paths starting with `/` (rejecting `//` protocol-relative URLs
 * and whitespace/control-char tricks), `#...` fragment anchors, `https://`, `http://`, or `mailto:`.
 */
export function isSafeHref(href: string): boolean {
  if (typeof href !== "string" || href.length === 0 || href.trim() !== href || CONTROL_CHAR_REGEX.test(href)) {
    return false;
  }
  if (href.startsWith("#")) {
    return !/\s/.test(href);
  }
  if (href.startsWith("/")) {
    return !/^\/[/\s\\]/.test(href) && parseUrl(href, "https://safe.invalid")?.origin === "https://safe.invalid";
  }
  const lower = href.toLowerCase();
  if (lower.startsWith("https://") || lower.startsWith("http://")) {
    return Boolean(parseUrl(href)?.hostname);
  }
  if (lower.startsWith("mailto:")) {
    const [address] = href.slice("mailto:".length).split("?");
    return (
      !/\s/.test(href) &&
      parseUrl(href)?.protocol === "mailto:" &&
      /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(address)
    );
  }
  return false;
}

/**
 * Serializes JSON-LD safely for embedding inside `<script type="application/ld+json">`,
 * escaping `<`, `>`, and `&` to prevent premature script-tag breakout.
 */
export function safeJsonLdStringify(data: unknown): string {
  const serialized = JSON.stringify(data) ?? "null";
  return serialized
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

/** Allows only read-only / preflight HTTP methods (`GET`, `HEAD`, `OPTIONS`, case-insensitive). */
export function isAllowedMethod(method: string): boolean {
  return typeof method === "string" && ALLOWED_METHODS.has(method.trim().toUpperCase());
}

/**
 * Decodes every well-formed percent-escape. Each run of escapes is decoded on its own, so a
 * malformed escape elsewhere in the path (e.g. `/%zz`) cannot switch decoding off for the rest.
 */
function decodePathname(pathname: string): string {
  return pathname.replace(/(?:%[0-9A-Fa-f]{2})+/g, (run) => {
    try {
      return decodeURIComponent(run);
    } catch {
      // Not valid UTF-8: still decode the ASCII escapes, which are all the probe rules look at.
      return run.replace(/%[0-7][0-9A-Fa-f]/g, (escape) => String.fromCharCode(parseInt(escape.slice(1), 16)));
    }
  });
}

function isProbe(lowerPath: string): boolean {
  return (
    PROBE_PREFIX.test(lowerPath) ||
    PROBE_PATH.test(lowerPath) ||
    lowerPath.split("/").some((segment) => PROBE_SEGMENT.test(segment))
  );
}

/**
 * Identifies vulnerability scanner & secret-harvesting probes case-insensitively
 * while explicitly allowing `/.well-known/security.txt`.
 */
export function isBlockedProbePath(pathname: string): boolean {
  if (typeof pathname !== "string" || pathname.length === 0) {
    return false;
  }
  const raw = pathname.toLowerCase();
  if (raw === "/.well-known/security.txt") {
    return false;
  }
  const decoded = decodePathname(pathname).toLowerCase();
  return isProbe(raw) || (decoded !== raw && isProbe(decoded));
}

/** Matches `/api` or `/api/*` case-insensitively. */
export function isApiPath(pathname: string): boolean {
  return typeof pathname === "string" && /^\/api(\/|$)/i.test(pathname);
}

/**
 * Blocks known vulnerability scanners / exploit tools while preserving legitimate
 * browsers and crawlers (e.g., Googlebot, Bingbot, LinkedInBot, etc.).
 */
export function isBlockedUserAgent(userAgent: string | null): boolean {
  return userAgent ? BLOCKED_USER_AGENT_PATTERN.test(userAgent) : false;
}

/** Detects spoofed Next.js internal routing/middleware headers. */
export function hasBlockedInternalHeaders(headers: Headers): boolean {
  return BLOCKED_INTERNAL_HEADERS.some((header) => headers.has(header));
}

/**
 * Extracts and sanitizes the client IP from `x-forwarded-for` (first hop) or, only when that
 * gives none, `x-real-ip`, keeping only `[a-zA-Z0-9.:_-]` and capping at 64 characters.
 */
export function getClientIp(headers: Headers): string {
  return ipCharacters(headers.get("x-forwarded-for")?.split(",")[0]) || ipCharacters(headers.get("x-real-ip")) || "unknown";
}

function ipCharacters(value: string | null | undefined): string {
  return (value ?? "").replace(/[^a-zA-Z0-9.:_-]/g, "").slice(0, 64);
}

/**
 * Milliseconds since the Unix epoch on a clock that never steps back or jumps (Date.now() does
 * when the system clock is adjusted), so rate-limit windows last exactly their length.
 */
export function monotonicNow(): number {
  return performance.timeOrigin + performance.now();
}

/** A client's window, and its place in the list of clients from oldest to newest. */
type Client = { key: string; count: number; resetAt: number; older: Client | null; newer: Client | null };

/**
 * Fixed-window in-memory rate limiter backed by a bounded Map so IP spoofing cannot cause OOM.
 * Entries are kept in insertion order, which on a monotonic clock is also resetAt order, so the
 * expired entries are always a prefix (see docs/INVARIANTS.md).
 */
export class RateLimiter {
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly maxEntries: number;
  private readonly entries = new Map<string, Client>();
  // The same clients, linked from oldest to newest (insertion order, which is resetAt order: see
  // INVARIANTS.md, L2), so eviction takes them from the front in O(1). Iterating the Map from its
  // start instead costs O(n) once the table is full: V8 walks over every slot deleted since it
  // last compacted the table.
  private oldest: Client | null = null;
  private newest: Client | null = null;

  constructor(options: { maxRequests: number; windowMs: number; maxEntries?: number }) {
    this.maxRequests = options.maxRequests;
    this.windowMs = options.windowMs;
    this.maxEntries = Math.max(1, options.maxEntries ?? 10_000);
  }

  check(key: string, now: number = monotonicNow()): RateLimitResult {
    const limit = this.maxRequests;
    const existing = this.entries.get(key);
    if (existing && existing.resetAt > now) {
      if (existing.count >= limit) {
        return { allowed: false, limit, remaining: 0, resetAt: existing.resetAt };
      }
      existing.count += 1;
      return { allowed: true, limit, remaining: Math.max(0, limit - existing.count), resetAt: existing.resetAt };
    }
    if (existing) this.remove(existing);

    if (this.entries.size >= this.maxEntries) {
      // Full: drop the expired clients (a prefix, by L2), or the oldest client if none has expired.
      while (this.oldest && !(this.oldest.resetAt > now && this.entries.size < this.maxEntries)) {
        this.remove(this.oldest);
      }
    }

    const resetAt = now + this.windowMs;
    const allowed = limit >= 1;
    const client: Client = { key, count: allowed ? 1 : 0, resetAt, older: this.newest, newer: null };
    if (this.newest) this.newest.newer = client;
    else this.oldest = client;
    this.newest = client;
    this.entries.set(key, client);
    return { allowed, limit, remaining: Math.max(0, limit - 1), resetAt };
  }

  private remove(client: Client) {
    this.entries.delete(client.key);
    if (client.older) client.older.newer = client.newer;
    else this.oldest = client.newer;
    if (client.newer) client.newer.older = client.older;
    else this.newest = client.older;
  }
}

/** Builds a strict nonce-based Content-Security-Policy header value. */
export function buildContentSecurityPolicy(options: {
  nonce: string;
  isDev: boolean;
  isHttps: boolean;
}): string {
  // A nonce is base64 (CSP3 `base64-value`); anything else could end the source expression
  // (`'`, spaces) or the directive (`;`, `,`, line breaks) and inject sources.
  const safeNonce = options.nonce.replace(/[^A-Za-z0-9+/_=-]/g, "");
  const scriptSrc = options.isDev
    ? `'self' 'nonce-${safeNonce}' 'strict-dynamic' 'unsafe-eval'`
    : `'self' 'nonce-${safeNonce}' 'strict-dynamic'`;
  const connectSrc = options.isDev ? `'self' ws: wss:` : `'self'`;

  const directives = [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src ${connectSrc}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "frame-src 'none'",
  ];

  if (options.isHttps) {
    directives.push("upgrade-insecure-requests");
  }

  return directives.join("; ");
}

/** Returns static defense-in-depth HTTP security headers applied globally in Next.js config. */
export function getStaticSecurityHeaders(): Array<{ key: string; value: string }> {
  return [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value:
        "camera=(), microphone=(), geolocation=(), payment=(), usb=(), magnetometer=(), gyroscope=(), accelerometer=(), browsing-topics=()",
    },
    { key: "X-DNS-Prefetch-Control", value: "off" },
    { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
    {
      key: "Strict-Transport-Security",
      value: "max-age=63072000; includeSubDomains; preload",
    },
  ];
}
