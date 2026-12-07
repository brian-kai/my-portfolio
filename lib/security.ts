const CONTROL_CHAR_REGEX = /[\u0000-\u001F\u007F]/;

const ALLOWED_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

const BLOCKED_PROBE_PREFIXES = [
  "/.env",
  "/.git",
  "/.svn",
  "/.htaccess",
  "/.ds_store",
  "/wp-admin",
  "/wp-login",
  "/wp-content",
  "/wp-includes",
  "/xmlrpc.php",
  "/phpinfo",
  "/phpmyadmin",
  "/cgi-bin",
  "/actuator",
  "/admin",
  "/console",
] as const;

const BLOCKED_EXACT_OR_SUBPATH = ["/server-status", "/graphql"] as const;

const BLOCKED_EXTENSIONS = [
  ".php",
  ".asp",
  ".aspx",
  ".jsp",
  ".sql",
  ".bak",
  ".old",
  ".orig",
  ".ini",
  ".log",
  ".sh",
  ".yml",
  ".yaml",
  ".toml",
  ".env",
] as const;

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

type RateLimitEntry = {
  count: number;
  resetAt: number;
};

/**
 * Validates href values used in links and buttons.
 * Allows only relative paths starting with `/` (rejecting `//` protocol-relative URLs
 * and whitespace/control-char tricks), `#...` fragment anchors, `https://`, `http://`, or `mailto:`.
 */
export function isSafeHref(href: string): boolean {
  if (typeof href !== "string" || href.length === 0) {
    return false;
  }

  if (href.trim() !== href || CONTROL_CHAR_REGEX.test(href)) {
    return false;
  }

  if (href.startsWith("#")) {
    return !/\s/.test(href);
  }

  if (href.startsWith("/")) {
    if (href.startsWith("//") || href.startsWith("/\\") || /^\/[\s\\]/.test(href)) {
      return false;
    }
    try {
      const parsed = new URL(href, "https://safe.invalid");
      return parsed.origin === "https://safe.invalid";
    } catch {
      return false;
    }
  }

  const lower = href.toLowerCase();
  if (lower.startsWith("https://") || lower.startsWith("http://")) {
    try {
      const parsed = new URL(href);
      return (
        (parsed.protocol === "https:" || parsed.protocol === "http:") &&
        parsed.hostname.length > 0
      );
    } catch {
      return false;
    }
  }

  if (lower.startsWith("mailto:")) {
    const afterScheme = href.slice("mailto:".length);
    const [address] = afterScheme.split("?");
    if (!address || /\s/.test(href)) {
      return false;
    }
    try {
      const parsed = new URL(href);
      return (
        parsed.protocol === "mailto:" &&
        /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(address)
      );
    } catch {
      return false;
    }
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
  if (typeof method !== "string") {
    return false;
  }
  return ALLOWED_METHODS.has(method.trim().toUpperCase());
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

/**
 * Identifies vulnerability scanner & secret-harvesting probes case-insensitively
 * while explicitly allowing `/.well-known/security.txt`.
 */
export function isBlockedProbePath(pathname: string): boolean {
  if (typeof pathname !== "string" || pathname.length === 0) {
    return false;
  }

  const rawLower = pathname.toLowerCase();
  if (rawLower === "/.well-known/security.txt") {
    return false;
  }

  const decodedLower = decodePathname(pathname).toLowerCase();
  const candidates = decodedLower === rawLower ? [rawLower] : [rawLower, decodedLower];

  for (const candidate of candidates) {
    if (BLOCKED_PROBE_PREFIXES.some((prefix) => candidate.startsWith(prefix))) {
      return true;
    }

    if (
      BLOCKED_EXACT_OR_SUBPATH.some(
        (prefix) => candidate === prefix || candidate.startsWith(`${prefix}/`),
      )
    ) {
      return true;
    }

    const segments = candidate.split("/").filter(Boolean);
    for (const segment of segments) {
      if (
        segment.startsWith(".env") ||
        segment.startsWith(".git") ||
        segment.startsWith(".svn") ||
        segment === ".htaccess" ||
        segment === ".ds_store"
      ) {
        return true;
      }

      if (BLOCKED_EXTENSIONS.some((ext) => segment.endsWith(ext))) {
        return true;
      }
    }
  }

  return false;
}

/** Matches `/api` or `/api/*` case-insensitively. */
export function isApiPath(pathname: string): boolean {
  if (typeof pathname !== "string") {
    return false;
  }
  const lower = pathname.toLowerCase();
  return lower === "/api" || lower.startsWith("/api/");
}

/**
 * Blocks known vulnerability scanners / exploit tools while preserving legitimate
 * browsers and crawlers (e.g., Googlebot, Bingbot, LinkedInBot, etc.).
 */
export function isBlockedUserAgent(userAgent: string | null): boolean {
  if (!userAgent) {
    return false;
  }
  return BLOCKED_USER_AGENT_PATTERN.test(userAgent);
}

/** Detects spoofed Next.js internal routing/middleware headers. */
export function hasBlockedInternalHeaders(headers: Headers): boolean {
  return BLOCKED_INTERNAL_HEADERS.some((header) => headers.has(header));
}

/**
 * Extracts and sanitizes the client IP from `x-forwarded-for` (first hop) or `x-real-ip`,
 * keeping only `[a-zA-Z0-9.:_-]` and capping at 64 characters.
 */
export function getClientIp(headers: Headers): string {
  const forwardedFirst = (headers.get("x-forwarded-for")?.split(",")[0] ?? "")
    .trim()
    .replace(/[^a-zA-Z0-9.:_-]/g, "")
    .slice(0, 64);
  if (forwardedFirst.length > 0) {
    return forwardedFirst;
  }

  const realIp = (headers.get("x-real-ip") ?? "")
    .trim()
    .replace(/[^a-zA-Z0-9.:_-]/g, "")
    .slice(0, 64);
  if (realIp.length > 0) {
    return realIp;
  }

  return "unknown";
}

/**
 * Milliseconds since the Unix epoch on a clock that never steps back or jumps (Date.now() does
 * when the system clock is adjusted), so rate-limit windows last exactly their length.
 */
export function monotonicNow(): number {
  return performance.timeOrigin + performance.now();
}

/**
 * Fixed-window in-memory rate limiter backed by a bounded Map so IP spoofing cannot cause OOM.
 * Entries are kept in insertion order, which on a monotonic clock is also resetAt order, so the
 * expired entries are always a prefix of the Map (see docs/INVARIANTS.md).
 */
export class RateLimiter {
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly maxEntries: number;
  private readonly entries: Map<string, RateLimitEntry>;

  constructor(options: { maxRequests: number; windowMs: number; maxEntries?: number }) {
    this.maxRequests = options.maxRequests;
    this.windowMs = options.windowMs;
    this.maxEntries = Math.max(1, options.maxEntries ?? 10_000);
    this.entries = new Map<string, RateLimitEntry>();
  }

  check(key: string, now: number = monotonicNow()): RateLimitResult {
    const existing = this.entries.get(key);
    if (existing) {
      if (existing.resetAt > now) {
        if (existing.count >= this.maxRequests) {
          return {
            allowed: false,
            limit: this.maxRequests,
            remaining: 0,
            resetAt: existing.resetAt,
          };
        }
        existing.count += 1;
        return {
          allowed: true,
          limit: this.maxRequests,
          remaining: Math.max(0, this.maxRequests - existing.count),
          resetAt: existing.resetAt,
        };
      }
      this.entries.delete(key);
    }

    if (this.entries.size >= this.maxEntries) {
      this.evictBeforeInsert(now);
    }

    const resetAt = now + this.windowMs;
    const allowed = this.maxRequests >= 1;
    this.entries.set(key, { count: allowed ? 1 : 0, resetAt });
    return {
      allowed,
      limit: this.maxRequests,
      remaining: Math.max(0, this.maxRequests - 1),
      resetAt,
    };
  }

  private evictBeforeInsert(now: number): void {
    for (const [entryKey, entry] of this.entries) {
      if (entry.resetAt <= now) {
        this.entries.delete(entryKey);
      } else {
        break;
      }
    }

    while (this.entries.size >= this.maxEntries) {
      const oldestKey = this.entries.keys().next().value;
      if (oldestKey === undefined) {
        break;
      }
      this.entries.delete(oldestKey);
    }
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
