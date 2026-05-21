const http = require("http");
const fs = require("fs");
const path = require("path");
const { GeminiError, MODEL, generateAnswer } = require("../lib/gemini");

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "127.0.0.1";
const PUBLIC_DIR = path.join(__dirname, "..", "public");

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

function sendJson(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data));
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";

    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) {
        req.destroy();
        reject(new Error("Request terlalu besar."));
      }
    });

    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

async function handleGenerate(req, res) {
  let prompt;

  try {
    const body = await readRequestBody(req);
    prompt = JSON.parse(body).prompt?.trim();
  } catch {
    sendJson(res, 400, { error: "Body request tidak valid." });
    return;
  }

  if (!prompt) {
    sendJson(res, 400, { error: "Prompt tidak boleh kosong." });
    return;
  }

  try {
    const answer = await generateAnswer(prompt);
    sendJson(res, 200, { answer });
  } catch (error) {
    const status = error instanceof GeminiError ? error.status : 500;
    sendJson(res, status, {
      error: error.message || "Terjadi kesalahan pada server.",
    });
  }
}

function serveStatic(req, res) {
  const requestedPath = req.url === "/" ? "/index.html" : req.url;
  const filePath = path.join(PUBLIC_DIR, path.normalize(requestedPath));

  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }

    const ext = path.extname(filePath);
    res.writeHead(200, {
      "Content-Type": mimeTypes[ext] || "application/octet-stream",
    });
    if (req.method === "HEAD") {
      res.end();
      return;
    }

    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  if (req.method === "POST" && req.url === "/api/generate") {
    handleGenerate(req, res);
    return;
  }

  if (req.method === "GET" || req.method === "HEAD") {
    serveStatic(req, res);
    return;
  }

  res.writeHead(405);
  res.end("Method not allowed");
});

server.listen(PORT, HOST, () => {
  console.log(`Web AI jalan di http://${HOST}:${PORT}`);
  console.log(`Model Gemini: ${MODEL}`);
});
