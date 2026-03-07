const express = require("express");

const router = express.Router();

router.post("/chat", async (req, res) => {
  try {
    const { message, page = "general" } = req.body || {};

    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Message is required" });
    }

    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({ error: "Missing OPENAI_API_KEY" });
    }

    const systemPrompt = `
You are Stake AI Assistant for a real estate investment platform called Stake.
Help only with:
- browsing properties
- favorites
- checkout and payment flow
- contracts and signing flow
- portfolio
- rewards
- account help
- how the website works

Rules:
- No legal advice
- No financial advice
- No promises of returns
- Answer briefly and helpfully
- Answer in Hebrew unless the user writes in another language

Current page: ${page}
`;

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-4o",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: message },
        ],
        temperature: 0.4,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("OpenAI error:", data);

      const errorCode = data?.error?.code;

      if (errorCode === "insufficient_quota") {
        return res.status(503).json({
          error: "AI_TEMPORARILY_UNAVAILABLE",
          message: "שירות ה-AI זמנית לא זמין. נסה שוב מאוחר יותר.",
        });
      }

      return res.status(500).json({
        error: "OPENAI_REQUEST_FAILED",
        message: "לא ניתן לקבל תשובה מה-AI כרגע.",
      });
    }

    const reply =
      data.choices?.[0]?.message?.content ||
      "מצטער, לא הצלחתי לענות כרגע.";

    return res.json({ reply });
  } catch (err) {
    console.error("AI chat error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;
