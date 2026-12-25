import express from "express";

const app = express();
app.use(express.json({ limit: "1mb" }));

const PORT = process.env.PORT || 3000;
const REPLICATE_API_TOKEN = process.env.REPLICATE_API_TOKEN || "";
const DEFAULT_VERSION =
  process.env.REPLICATE_MODEL_VERSION ||
  "10931206-ad01-443b-853b-e";

const htmlPage = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>صانع الفيديو بالذكاء الاصطناعي</title>
  <style>
    :root {
      --bg: #090d1a;
      --card: #12192c;
      --text: #f3f6ff;
      --accent: #4f46e5;
      --border: #27324d;
    }
    * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
    body {
      margin: 0;
      min-height: 100vh;
      background: var(--bg);
      color: var(--text);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .box {
      width: 100%;
      max-width: 560px;
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 24px;
    }
    h1 { margin: 0 0 12px; font-size: 20px; }
    textarea {
      width: 100%;
      min-height: 110px;
      background: #0b1020;
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 12px;
      resize: vertical;
    }
    button {
      margin-top: 12px;
      width: 100%;
      padding: 12px 16px;
      border: 0;
      border-radius: 10px;
      background: var(--accent);
      color: #fff;
      font-weight: 700;
      cursor: pointer;
    }
    #status { margin-top: 14px; font-size: 14px; white-space: pre-wrap; color: #cbd5e1; }
    video { width: 100%; margin-top: 14px; border-radius: 12px; display: none; }
  </style>
</head>
<body>
  <div class="box">
    <h1>مولد الفيديو بالذكاء الاصطناعي</h1>
    <textarea id="prompt" placeholder="اكتب وصف الفيديو المطلوب..."></textarea>
    <button id="generateBtn" type="button">توليد الفيديو</button>
    <div id="status"></div>
    <video id="resultVideo" controls></video>
  </div>

  <script>
    const btn = document.getElementById("generateBtn");
    const promptEl = document.getElementById("prompt");
    const statusEl = document.getElementById("status");
    const videoEl = document.getElementById("resultVideo");

    btn.addEventListener("click", async () => {
      const prompt = promptEl.value.trim();
      if (!prompt) {
        statusEl.textContent = "اكتب وصفاً أولاً.";
        return;
      }
      btn.disabled = true;
      videoEl.style.display = "none";
      statusEl.textContent = "جاري إرسال الطلب...";

      try {
        const res = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt })
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "فشل إنشاء المهمة");
        }

        let prediction = data;
        while (prediction.status !== "succeeded" && prediction.status !== "failed") {
          statusEl.textContent = "الحالة: " + prediction.status + "...";
          await new Promise((r) => setTimeout(r, 3000));
          const poll = await fetch("/api/predictions/" + prediction.id);
          prediction = await poll.json();
        }

        if (prediction.status === "failed") {
          throw new Error(prediction.error || "فشل توليد الفيديو");
        }

        const outputUrl = Array.isArray(prediction.output)
          ? prediction.output[0]
          : prediction.output;

        if (!outputUrl) {
          throw new Error("لم يتم إرجاع رابط فيديو");
        }

        videoEl.src = outputUrl;
        videoEl.style.display = "block";
        statusEl.textContent = "تم إنشاء الفيديو بنجاح.";
      } catch (err) {
        statusEl.textContent = "خطأ: " + err.message;
      } finally {
        btn.disabled = false;
      }
    });
  </script>
</body>
</html>`;

app.get("/", (_req, res) => {
  res.type("html").send(htmlPage);
});

app.post("/api/generate", async (req, res) => {
  try {
    if (!REPLICATE_API_TOKEN) {
      return res.status(500).json({ error: "REPLICATE_API_TOKEN غير مضبوط" });
    }
    const prompt = String(req.body?.prompt || "").trim();
    if (!prompt) {
      return res.status(400).json({ error: "مطلوب إدخال prompt" });
    }

    const response = await fetch("https://api.replicate.com/v1/predictions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${REPLICATE_API_TOKEN}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        version: DEFAULT_VERSION,
        input: { prompt }
      })
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: data.detail || "خطأ من Replicate" });
    }
    return res.json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.get("/api/predictions/:id", async (req, res) => {
  try {
    if (!REPLICATE_API_TOKEN) {
      return res.status(500).json({ error: "REPLICATE_API_TOKEN غير مضبوط" });
    }
    const response = await fetch(
      `https://api.replicate.com/v1/predictions/${encodeURIComponent(req.params.id)}`,
      {
        headers: { Authorization: `Bearer ${REPLICATE_API_TOKEN}` }
      }
    );
    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: data.detail || "خطأ أثناء المتابعة" });
    }
    return res.json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
