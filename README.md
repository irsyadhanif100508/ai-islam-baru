# Asisten AI Islam

Web sederhana untuk belajar Islam dengan bantuan Gemini API. Frontend statis ada di folder `public`; backend Vercel memakai serverless function di `api/generate.js`.

## Jalankan Lokal

```bash
export GEMINI_API_KEY="API_KEY_ANDA"
npm start
```

Buka:

```text
http://127.0.0.1:3000
```

## Deploy ke Vercel

1. Buat API key baru di Google AI Studio.
2. Upload project ini ke GitHub.
3. Import repository di Vercel.
4. Tambahkan Environment Variable:

```text
GEMINI_API_KEY=API_KEY_ANDA
```

Opsional, untuk memilih model:

```text
GEMINI_MODEL=gemini-2.5-flash-lite
```

5. Deploy.

Catatan: AI membantu belajar, tetapi untuk fatwa pribadi tetap tanyakan kepada ustadz atau ulama terpercaya.
