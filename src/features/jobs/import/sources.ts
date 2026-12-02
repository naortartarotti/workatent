import "server-only";
import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";

export class ImportError extends Error {
  constructor(public readonly code: "invalidUrl" | "blockedSite" | "fetchFailed" | "notHtml" | "fileType" | "fileSize" | "noText" | "tooShort") {
    super(code);
    this.name = "ImportError";
  }
}

// ---------------------------------------------------------------------------------------------
// Link → HTML. The URL is user-supplied, so this is an SSRF surface: https only, default port,
// no credentials, every hop's address must be public, small timeout and response cap.

const MAX_PAGE_BYTES = 3 * 1024 * 1024;
const MAX_REDIRECTS = 4;
// Sites that refuse automated reads (login walls / bot protection). Fail fast with a clear message.
const BLOCKED = /(^|\.)(linkedin\.com|indeed\.[a-z.]+|glassdoor\.[a-z.]+|ziprecruiter\.com)$/i;

// Every address range that is not the public internet. node:net's BlockList also matches the
// IPv4-mapped / IPv4-compatible IPv6 spellings (`[::ffff:7f00:1]` → 127.0.0.1) against the IPv4 rules,
// which a hand-written regex missed.
const NON_PUBLIC = (() => {
  const b = new BlockList();
  const v4: [string, number][] = [
    ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
    ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
    ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 3],
  ];
  const v6: [string, number][] = [
    ["::", 96], // unspecified, loopback and IPv4-compatible
    // No "::ffff:0:0/96" rule: BlockList matches IPv4 addresses against it too, which would block
    // every IPv4 site. Mapped addresses are already checked against the IPv4 rules above.
    ["64:ff9b::", 96], ["64:ff9b:1::", 48], // NAT64
    ["100::", 64], // discard
    ["2001::", 32], // Teredo
    ["2001:db8::", 32], // documentation
    ["2002::", 16], // 6to4 (embeds an IPv4 address)
    ["fc00::", 7], ["fe80::", 10], ["fec0::", 10], ["ff00::", 8],
  ];
  for (const [net, prefix] of v4) b.addSubnet(net, prefix, "ipv4");
  for (const [net, prefix] of v6) b.addSubnet(net, prefix, "ipv6");
  return b;
})();

function isPrivate(ip: string): boolean {
  const family = isIP(ip);
  if (family === 0) return true; // not an address we understand: refuse
  return NON_PUBLIC.check(ip, family === 4 ? "ipv4" : "ipv6");
}

async function assertPublic(url: URL) {
  if (url.protocol !== "https:" || url.username || url.password || (url.port && url.port !== "443")) throw new ImportError("invalidUrl");
  if (BLOCKED.test(url.hostname)) throw new ImportError("blockedSite");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  let addrs: { address: string }[];
  try {
    addrs = isIP(host) ? [{ address: host }] : await lookup(host, { all: true, verbatim: true });
  } catch {
    throw new ImportError("fetchFailed");
  }
  if (!addrs.length || addrs.some((a) => isPrivate(a.address))) throw new ImportError("invalidUrl");
}

export function normalizeUrl(raw: string): URL {
  const s = raw.trim();
  try {
    return new URL(/^[a-z]+:\/\//i.test(s) ? s : `https://${s}`);
  } catch {
    throw new ImportError("invalidUrl");
  }
}

export type FetchedDocument = { kind: "html"; html: string; url: URL } | { kind: "pdf"; bytes: Uint8Array; url: URL };

/**
 * Fetches a public page (or, with `allowPdf`, a PDF) through the SSRF checks above.
 * HTML is capped at 3 MB (the content is near the top); a PDF must fit `maxPdfBytes` whole.
 */
export async function fetchDocument(raw: string, opts: { allowPdf?: boolean; maxPdfBytes?: number } = {}): Promise<FetchedDocument> {
  let url = normalizeUrl(raw);
  // Note: fetch re-resolves DNS, so a rebinding host could still slip between check and connect.
  // Residual risk is low: https on 443 only with TLS verification, so an internal target would also
  // need a certificate valid for the attacker's hostname. Extracted text IS shown to the caller.
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertPublic(url);
    let res: Response;
    try {
      res = await fetch(url, {
        redirect: "manual",
        signal: AbortSignal.timeout(opts.allowPdf ? 15000 : 8000),
        headers: {
          "user-agent": "Workatent-Import/1.0",
          accept: `text/html,application/xhtml+xml,text/plain;q=0.8${opts.allowPdf ? ",application/pdf;q=0.9" : ""}`,
        },
        cache: "no-store",
      });
    } catch {
      throw new ImportError("fetchFailed");
    }
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      await res.body?.cancel();
      if (!loc) throw new ImportError("fetchFailed");
      url = new URL(loc, url);
      continue;
    }
    if ([401, 403, 429, 999].includes(res.status)) {
      await res.body?.cancel();
      throw new ImportError("blockedSite");
    }
    if (!res.ok || !res.body) throw new ImportError("fetchFailed");
    const type = res.headers.get("content-type") ?? "";
    if (opts.allowPdf && /application\/pdf/i.test(type)) {
      const max = opts.maxPdfBytes ?? MAX_IMPORT_FILE_BYTES;
      const { bytes, truncated } = await readBytes(res.body, max);
      if (truncated) throw new ImportError("fileSize");
      if (String.fromCharCode(...bytes.subarray(0, 5)) !== "%PDF-") throw new ImportError("notHtml");
      return { kind: "pdf", bytes, url };
    }
    if (!/text\/html|application\/xhtml|text\/plain/i.test(type)) {
      await res.body.cancel();
      throw new ImportError("notHtml");
    }
    const { bytes } = await readBytes(res.body, MAX_PAGE_BYTES); // keep what we have: the posting is near the top
    return { kind: "html", html: new TextDecoder("utf-8", { fatal: false }).decode(bytes), url };
  }
  throw new ImportError("fetchFailed");
}

/**
 * Fetches a public text resource (CSV export, JSON feed) through the same SSRF checks as pages:
 * https only, public addresses on every redirect hop, timeout and size cap.
 */
export async function fetchPublicText(raw: string, opts: { accept: string; maxBytes?: number; timeoutMs?: number }): Promise<{ text: string; contentType: string; url: URL }> {
  let url = normalizeUrl(raw);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertPublic(url);
    let res: Response;
    try {
      res = await fetch(url, {
        redirect: "manual",
        signal: AbortSignal.timeout(opts.timeoutMs ?? 15000),
        headers: { "user-agent": "Workatent-Connector/1.0", accept: opts.accept },
        cache: "no-store",
      });
    } catch {
      throw new ImportError("fetchFailed");
    }
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      await res.body?.cancel();
      if (!loc) throw new ImportError("fetchFailed");
      url = new URL(loc, url);
      continue;
    }
    if ([401, 403, 429].includes(res.status)) {
      await res.body?.cancel();
      throw new ImportError("blockedSite");
    }
    if (!res.ok || !res.body) throw new ImportError("fetchFailed");
    const { bytes, truncated } = await readBytes(res.body, opts.maxBytes ?? MAX_PAGE_BYTES);
    if (truncated) throw new ImportError("fileSize");
    return { text: new TextDecoder("utf-8", { fatal: false }).decode(bytes), contentType: res.headers.get("content-type") ?? "", url };
  }
  throw new ImportError("fetchFailed");
}

export async function fetchPage(raw: string): Promise<{ html: string; url: URL }> {
  const doc = await fetchDocument(raw);
  if (doc.kind !== "html") throw new ImportError("notHtml");
  return doc;
}

async function readBytes(body: ReadableStream<Uint8Array>, max: number): Promise<{ bytes: Uint8Array; truncated: boolean }> {
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      return { bytes: new Uint8Array(Buffer.concat(chunks)), truncated: true };
    }
    chunks.push(value);
  }
  return { bytes: new Uint8Array(Buffer.concat(chunks)), truncated: false };
}

// ---------------------------------------------------------------------------------------------
// File → text. PDF (text layer only — scanned PDFs have none), DOCX, TXT. Type is checked by magic bytes.

export const MAX_IMPORT_FILE_BYTES = 5 * 1024 * 1024;

export type ImportFile = { name: string; text: string | null; pdf: Uint8Array | null };

/**
 * Reads an uploaded posting / resume. `text` is null when a PDF has no text layer (scanned):
 * callers with AI enabled can then hand `pdf` to the model; without AI that is a "noText" error.
 */
export async function readImportFile(file: File, maxBytes = MAX_IMPORT_FILE_BYTES): Promise<ImportFile> {
  if (file.size === 0) throw new ImportError("noText");
  if (file.size > maxBytes) throw new ImportError("fileSize");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const name = file.name.toLowerCase();
  const head = String.fromCharCode(...bytes.subarray(0, 5));

  let text: string;
  let pdf: Uint8Array | null = null;
  if (head === "%PDF-") {
    pdf = bytes;
    const { extractText } = await import("unpdf");
    try {
      text = (await extractText(bytes.slice(), { mergePages: true })).text;
    } catch {
      text = ""; // encrypted or malformed PDF: only the AI path may still read it
    }
  } else if (head.startsWith("PK\u0003\u0004") && name.endsWith(".docx")) {
    const mammoth = await import("mammoth");
    text = (await mammoth.extractRawText({ buffer: Buffer.from(bytes) })).value;
  } else if (name.endsWith(".txt") || name.endsWith(".md")) {
    text = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  } else {
    throw new ImportError("fileType");
  }
  const hasText = text.replace(/\s/g, "").length >= 40;
  if (!hasText && !pdf) throw new ImportError("noText");
  return { name: file.name.slice(0, 120) || "document.pdf", text: hasText ? text : null, pdf };
}

export async function readFileText(file: File): Promise<string> {
  const f = await readImportFile(file);
  if (!f.text) throw new ImportError("noText");
  return f.text;
}
