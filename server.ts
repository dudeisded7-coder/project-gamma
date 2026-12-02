import express from "express";
import https from "node:https";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_PDF_HOSTS = [
  "ncert.nic.in",
  "epathshala.nic.in",
  "epathshala.ncert.gov.in",
  "cbseacademic.nic.in",
  "jeeadv.ac.in",
  "archive.org",
  "openstax.org",
  "d3bxy9euw4e147.cloudfront.net",
  "raw.githubusercontent.com",
  "objects.githubusercontent.com",
  "github.com",
];

function isAllowedPdfUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    if (ALLOWED_PDF_HOSTS.includes(host)) return true;
    if (host.endsWith(".us.archive.org") || host.endsWith(".archive.org")) return true;
    return false;
  } catch {
    return false;
  }
}

function isNicDomain(hostname) {
  const host = hostname.toLowerCase();
  return host === "ncert.nic.in" || host.endsWith(".nic.in") || host.endsWith(".gov.in");
}

function sanitizeDownloadFilename(requestedName, fallbackPath) {
  const fallbackBase = path.basename(decodeURIComponent(fallbackPath || "")) || "study-shelf-resource.pdf";
  const rawBase = typeof requestedName === "string" && requestedName.trim()
    ? path.basename(requestedName.trim())
    : fallbackBase;
  const cleaned = rawBase
    .replace(/[\r\n"\\/:*?<>|]+/g, "_")
    .replace(/[^a-zA-Z0-9._()-]/g, "_")
    .replace(/^_+/, "")
    .slice(0, 120);
  if (!cleaned) return "study-shelf-resource.pdf";
  const fallbackExt = path.extname(fallbackBase).toLowerCase();
  if (!path.extname(cleaned) && [".pdf", ".rar", ".zip"].includes(fallbackExt)) {
    return `${cleaned}${fallbackExt}`;
  }
  return cleaned;
}

function fetchPdfStream(targetUrl, redirectCount = 0) {
  return new Promise((resolve, reject) => {
    if (redirectCount > 5) {
      reject(new Error("Too many redirects"));
      return;
    }
    const parsed = new URL(targetUrl);
    const useRelaxedNicCa = isNicDomain(parsed.hostname);
    const req = https.get(
      targetUrl,
      {
        headers: {
          "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          Accept: "application/pdf,application/octet-stream,*/*;q=0.8",
          Referer: `${parsed.origin}/`,
        },
        timeout: 25000,
        rejectUnauthorized: !useRelaxedNicCa,
      },
      (upstreamRes) => {
        const status = upstreamRes.statusCode || 500;
        if ([301, 302, 303, 307, 308].includes(status) && upstreamRes.headers.location) {
          upstreamRes.resume();
          const nextUrl = new URL(upstreamRes.headers.location, targetUrl).toString();
          if (!isAllowedPdfUrl(nextUrl)) {
            reject(new Error("Redirect target is not in allowlist"));
            return;
          }
          fetchPdfStream(nextUrl, redirectCount + 1).then(resolve, reject);
          return;
        }
        resolve(upstreamRes);
      },
    );
    req.on("timeout", () => {
      req.destroy(new Error("Upstream PDF request timed out"));
    });
    req.on("error", reject);
  });
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT || 3000);

  app.get("/api/pdf-proxy", async (req, res) => {
    const rawUrl = typeof req.query.url === "string" ? req.query.url : "";
    const forceDownload = req.query.download === "1";
    const requestedName = typeof req.query.name === "string" ? req.query.name : "";

    if (!rawUrl || !isAllowedPdfUrl(rawUrl)) {
      res.status(400).json({ error: "Invalid or disallowed PDF URL" });
      return;
    }

    try {
      const upstream = await fetchPdfStream(rawUrl);
      const status = upstream.statusCode || 502;
      const contentType = (upstream.headers["content-type"] || "").toLowerCase();
      const parsed = new URL(rawUrl);
      const ext = path.extname(parsed.pathname).toLowerCase();
      const isArchiveExt = ext === ".rar" || ext === ".zip";
      const isBinaryType =
        contentType.includes("pdf") ||
        contentType.includes("octet-stream") ||
        contentType.includes("rar") ||
        contentType.includes("zip");

      if (status >= 400 || (!isBinaryType && !isArchiveExt)) {
        upstream.resume();
        res.status(502).json({
          error: "The publisher returned a web page instead of a direct PDF or archive.",
          fallbackUrl: rawUrl,
          status,
        });
        return;
      }

      const safeFilename = sanitizeDownloadFilename(requestedName, parsed.pathname);

      res.status(200);
      res.setHeader("Content-Type", isArchiveExt ? "application/octet-stream" : "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `${forceDownload || isArchiveExt ? "attachment" : "inline"}; filename="${safeFilename}"`,
      );
      if (upstream.headers["content-length"]) {
        res.setHeader("Content-Length", upstream.headers["content-length"]);
      }
      res.setHeader("Cache-Control", "public, max-age=3600");

      upstream.pipe(res);
    } catch (error) {
      res.status(502).json({
        error: error instanceof Error ? error.message : "Could not load PDF from source",
        fallbackUrl: rawUrl,
      });
    }
  });

  if (process.env.NODE_ENV === "production") {
    const distDir = path.join(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(port, "0.0.0.0", () => {
    console.log(`Study Shelf server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start Study Shelf server:", err);
  process.exit(1);
});
