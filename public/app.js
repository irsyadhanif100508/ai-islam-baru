const promptEl = document.getElementById("prompt");
const sendButton = document.getElementById("sendButton");
const outputEl = document.getElementById("output");

sendButton.addEventListener("click", async () => {
  const promptText = promptEl.value.trim();
  if (!promptText) {
    outputEl.textContent = "Silakan masukkan prompt terlebih dahulu.";
    return;
  }

  outputEl.textContent = "Memproses permintaan...";
  sendButton.disabled = true;

  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        prompt: promptText,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      throw new Error(errorBody.error || `Terjadi kesalahan: ${response.status}`);
    }

    const result = await response.json();
    outputEl.textContent = result.answer || "Tidak ada jawaban dari API.";
  } catch (error) {
    outputEl.textContent = `Error: ${error.message}\n\nPastikan GEMINI_API_KEY sudah diset di environment server.`;
  } finally {
    sendButton.disabled = false;
  }
});
