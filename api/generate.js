export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { prompt, version, aspect_ratio = '16:9' } = req.body;
  const apiKey = process.env.REPLICATE_API_TOKEN;

  if (!apiKey) {
    return res.status(500).json({ error: 'REPLICATE_API_TOKEN is missing' });
  }

  if (!version || !prompt) {
    return res.status(400).json({ error: 'version and prompt are required' });
  }

  try {
    const isModelSlug = version.includes('/') && !version.includes(':');
    const endpoint = isModelSlug
      ? `https://api.replicate.com/v1/models/${version}/predictions`
      : 'https://api.replicate.com/v1/predictions';

    const payload = isModelSlug
      ? { input: { prompt, aspect_ratio } }
      : { version, input: { prompt, aspect_ratio } };

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    return res.status(response.status).json(data);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
