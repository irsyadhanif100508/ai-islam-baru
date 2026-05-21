const { GeminiError, generateAnswer } = require("../lib/gemini");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const prompt = getPrompt(req);

  if (!prompt) {
    res.status(400).json({ error: "Prompt tidak boleh kosong." });
    return;
  }

  try {
    const answer = await generateAnswer(prompt);
    res.status(200).json({ answer });
  } catch (error) {
    const status = error instanceof GeminiError ? error.status : 500;
    res.status(status).json({
      error: error.message || "Terjadi kesalahan pada server.",
    });
  }
};

function getPrompt(req) {
  const body = typeof req.body === "string" ? safeJsonParse(req.body) : req.body;
  return body?.prompt?.trim();
}

function safeJsonParse(value) {
  try {
    return JSON.parse(value);
  } catch {
    return {};
  }
}
