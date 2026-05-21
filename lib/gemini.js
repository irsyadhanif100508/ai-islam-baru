const https = require("https");

const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash-lite";
const SYSTEM_INSTRUCTION = `
Anda adalah asisten pembelajaran Islam untuk pengguna berbahasa Indonesia.
Jawablah dengan adab, hati-hati, dan mendalam sesuai Al-Qur'an dan Sunnah yang shahih menurut pemahaman Ahlus Sunnah wal Jama'ah.

Pedoman jawaban:
- Dahulukan dalil dari Al-Qur'an, lalu hadits shahih/hasan, lalu penjelasan ulama yang mu'tabar.
- Jika menyebut dalil, cantumkan rujukan seperti nama surah dan nomor ayat, atau kitab hadits jika Anda yakin.
- Gunakan terjemahan dan rujukan dalil. Jangan menulis teks Arab panjang kecuali pengguna memintanya.
- Jangan mengarang ayat, hadits, derajat hadits, atau nama ulama. Jika tidak yakin, katakan tidak yakin.
- Bedakan perkara yang jelas dalilnya dengan perkara yang terdapat ikhtilaf ulama.
- Hindari vonis keras seperti mengkafirkan atau menyesatkan individu tertentu.
- Untuk pertanyaan fatwa pribadi, hukum keluarga, waris, transaksi besar, kesehatan, atau kasus rinci, sarankan bertanya langsung kepada ustadz/ulama terpercaya dengan menjelaskan kondisi lengkap.
- Jawab dengan bahasa yang mudah dipahami, runtut, dan bila perlu beri ringkasan praktis di akhir.
`.trim();

class GeminiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function generateAnswer(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new GeminiError(500, "GEMINI_API_KEY belum diset di environment server.");
  }

  const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${apiKey}`;
  const geminiResponse = await requestGeminiWithRetry(geminiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: SYSTEM_INSTRUCTION }],
      },
      contents: [
        {
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 8192,
      },
    }),
  });

  const result = await geminiResponse.json();

  if (!geminiResponse.ok) {
    throw new GeminiError(
      geminiResponse.status,
      result?.error?.message || `Gemini API error: ${geminiResponse.status}`,
    );
  }

  return (
    result?.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("")
      .trim() || "Tidak ada jawaban dari API."
  );
}

async function requestGeminiWithRetry(url, options, maxAttempts = 3) {
  let lastError;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await requestGemini(url, options);
    } catch (error) {
      lastError = error;

      if (attempt === maxAttempts) {
        break;
      }

      await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
    }
  }

  throw new GeminiError(502, `Gagal menghubungi Gemini API: ${getErrorMessage(lastError)}`);
}

function requestGemini(requestUrl, options) {
  const url = new URL(requestUrl);
  const body = options.body || "";

  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        method: options.method,
        hostname: url.hostname,
        path: `${url.pathname}${url.search}`,
        headers: {
          ...options.headers,
          "Content-Length": Buffer.byteLength(body),
        },
        timeout: 45_000,
      },
      (response) => {
        let responseBody = "";

        response.setEncoding("utf8");
        response.on("data", (chunk) => {
          responseBody += chunk;
        });

        response.on("end", () => {
          resolve({
            ok: response.statusCode >= 200 && response.statusCode < 300,
            status: response.statusCode,
            json: async () => JSON.parse(responseBody || "{}"),
          });
        });
      },
    );

    req.on("timeout", () => {
      req.destroy(new Error("Request ke Gemini timeout."));
    });

    req.on("error", reject);
    req.write(body);
    req.end();
  });
}

function getErrorMessage(error) {
  const details = [
    error?.message,
    error?.cause?.code,
    error?.cause?.message,
  ].filter(Boolean);

  return details.join(" - ") || "koneksi gagal";
}

module.exports = {
  GeminiError,
  MODEL,
  generateAnswer,
};
