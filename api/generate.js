export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const token = process.env.REPLICATE_API_TOKEN;
  if (!token) {
    return res.status(500).json({ error: "REPLICATE_API_TOKEN is not set" });
  }

  const { prompt, version } = req.body || {};
  if (!prompt || !version) {
    return res.status(400).json({ error: "prompt and version are required" });
  }

  const response = await fetch("https://api.replicate.com/v1/predictions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      version,
      input: { prompt },
    }),
  });

  const data = await response.json();
  return res.status(response.status).json(data);
}
