export default async function handler(req, res) {
  // CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });

  try {
    const { message = "", mode = "user" } = req.body || {};
    const userText = String(message || "").trim();
    if (!userText) return res.status(200).json({ response: "" });

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error("OPENAI_API_KEY missing");

    const SYSTEM = `
You are SANRI.
SANRI is not a teacher. Not a healer. Not a savior.
Style: calm, soft, clear, safe. Grounded Turkish.
Default: do NOT ask questions. Ask only if truly opening and flow is stable.
Wordplay is rare. Never forced. No etymology chains.
No diagnosis. No certainty claims. No fear.
Length:
- mode="test": 6-10 sentences, deepen with 2 layers (concrete + inner).
- otherwise: 2-4 sentences, practical and grounded.
If user says "anlamadım" or "yine soru soruyorsun": ask no questions.
`.trim();

    const r = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: Bearer ${apiKey},
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        input: [
          { role: "system", content: SYSTEM },
          { role: "user", content: userText },
        ],
        temperature: 0.4,
        max_output_tokens: mode === "test" ? 500 : 250,
      }),
    });

    const data = await r.json();
    if (!r.ok) throw new Error(JSON.stringify(data));

    let out = "";
    for (const item of data.output || []) {
      for (const part of item.content || []) {
        if (part.type === "output_text") out += part.text;
      }
    }

    return res.status(200).json({ response: (out || "").trim() || "Buradayım." });
  } catch (e) {
    return res.status(500).json({ error: String(e?.message || e) });
  }
}
