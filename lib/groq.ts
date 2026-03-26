import Groq from "groq-sdk";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function callGroq(
  prompt: string,
  model = "llama-3.3-70b-versatile",
  maxTokens = 600,
): Promise<string> {
  const completion = await groq.chat.completions.create({
    model,
    messages: [{ role: "user", content: prompt }],
    max_tokens: maxTokens,
  });
  return completion.choices[0]?.message?.content ?? "";
}

export async function callGroqVision(
  prompt: string,
  imageBase64: string,
  model = "meta-llama/llama-4-scout-17b-16e-instruct",
  maxTokens = 400,
): Promise<string> {
  const mime = imageBase64.startsWith("iVBOR") ? "image/png" : "image/jpeg";
  const completion = await groq.chat.completions.create({
    model,
    messages: [{
      role: "user",
      content: [
        { type: "text", text: prompt },
        { type: "image_url", image_url: { url: `data:${mime};base64,${imageBase64}` } },
      ],
    }],
    max_tokens: maxTokens,
  });
  return completion.choices[0]?.message?.content ?? "";
}
