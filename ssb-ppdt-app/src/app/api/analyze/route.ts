import { NextRequest, NextResponse } from "next/server";
import { recognize } from "tesseract.js";
import OpenAI from "openai";
import { toFile } from "openai/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function extractTextFromImage(buffer: Buffer): Promise<string> {
	const { data } = await recognize(buffer, "eng");
	return data.text || "";
}

async function transcribeAudio(buffer: Buffer): Promise<string> {
	const apiKey = process.env.OPENAI_API_KEY;
	if (!apiKey) return "";
	const openai = new OpenAI({ apiKey });
	try {
		const file = await toFile(buffer, "audio.webm", { type: "audio/webm" });
		const rawResponse = await openai.audio.transcriptions.create({
			file,
			model: "gpt-4o-transcribe",
			language: "en",
			response_format: "text",
		});
		const transcript = rawResponse as unknown as string;
		return transcript || "";
	} catch {
		return "";
	}
}

async function generateFeedback(params: { extractedText: string; transcript: string }) {
	const apiKey = process.env.OPENAI_API_KEY;
	if (!apiKey) {
		// Fallback local feedback if key is missing
		return `Feedback (offline):\n- Extracted text length: ${params.extractedText.length}\n- Transcript length: ${params.transcript.length}\n\nConsider clarity of plot, character goals, and a clear beginning-middle-end.`;
	}
	const openai = new OpenAI({ apiKey });
	const prompt = `You are an SSB PPDT assessor. Analyze the candidate's written story (OCR) and optional narration transcript.
Focus on: narrative structure (beginning-middle-end), creativity, character development, and adherence to the prompt implied by a PPDT scene.
Return a concise, constructive report with bullet points and an overall summary. Avoid fluff.

Written Story (OCR):\n${params.extractedText.trim() || "<none>"}

Narration Transcript:\n${params.transcript.trim() || "<none>"}`;

	const completion = await openai.chat.completions.create({
		model: "gpt-4o-mini",
		messages: [
			{ role: "system", content: "You evaluate PPDT stories like an experienced SSB assessor." },
			{ role: "user", content: prompt },
		],
		temperature: 0.4,
	});
	return completion.choices[0]?.message?.content ?? "No feedback generated.";
}

export async function POST(req: NextRequest) {
	const formData = await req.formData();
	const storyImage = formData.get("storyImage") as File | null;
	const audio = formData.get("audio") as File | null;

	let extractedText = "";
	let transcript = "";

	if (storyImage) {
		const arrayBuffer = await storyImage.arrayBuffer();
		extractedText = await extractTextFromImage(Buffer.from(arrayBuffer));
	}
	if (audio) {
		const arrayBuffer = await audio.arrayBuffer();
		transcript = await transcribeAudio(Buffer.from(arrayBuffer));
	}

	const report = await generateFeedback({ extractedText, transcript });

	return NextResponse.json({ report, extractedText, transcript });
}