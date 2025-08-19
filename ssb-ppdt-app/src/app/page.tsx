"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import clsx from "clsx";

type Phase = "intro" | "slideshow" | "write" | "upload" | "narrate" | "analyze" | "result";

const SECONDS_PER_IMAGE = 30;
const WRITE_SECONDS = 4 * 60;

function useCountdown(initialSeconds: number, isRunning: boolean, onEnd?: () => void) {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const tickRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!isRunning) return;
    tickRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(tickRef.current as NodeJS.Timeout);
          tickRef.current = null;
          onEnd?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
      tickRef.current = null;
    };
  }, [isRunning, onEnd]);

  const minutes = Math.floor(secondsLeft / 60)
    .toString()
    .padStart(2, "0");
  const seconds = Math.floor(secondsLeft % 60)
    .toString()
    .padStart(2, "0");
  return { secondsLeft, label: `${minutes}:${seconds}`, reset: (s: number) => setSecondsLeft(s) };
}

function shuffle<T>(array: T[]): T[] {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function Home() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [images] = useState(() => Array.from({ length: 200 }, (_, i) => `/images/ppdt/img-${String(i + 1).padStart(3, "0")}.svg`));
  const randomizedImages = useMemo(() => shuffle(images), [images]);
  const [imageIdx, setImageIdx] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const { label: slideTimerLabel, reset: resetSlideTimer } = useCountdown(
    SECONDS_PER_IMAGE,
    phase === "slideshow",
    () => {
      if (imageIdx < randomizedImages.length - 1) {
        setImageIdx((v) => v + 1);
        resetSlideTimer(SECONDS_PER_IMAGE);
      } else {
        setPhase("write");
      }
    }
  );

  const { label: writeTimerLabel } = useCountdown(WRITE_SECONDS, phase === "write", () => {
    setPhase("upload");
  });

  // MediaRecorder
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  const startRecording = useCallback(async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mediaRecorder = new MediaRecorder(stream);
    chunksRef.current = [];
    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    mediaRecorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: "audio/webm" });
      setRecordedBlob(blob);
      chunksRef.current = [];
      stream.getTracks().forEach((t) => t.stop());
    };
    mediaRecorderRef.current = mediaRecorder;
    mediaRecorder.start();
  }, []);

  const stopRecording = useCallback(() => {
    mediaRecorderRef.current?.stop();
  }, []);

  const submitForAnalysis = useCallback(async () => {
    if (!uploadFile && !recordedBlob) {
      alert("Please upload your story image or record narration first.");
      return;
    }
    setIsAnalyzing(true);
    try {
      const form = new FormData();
      if (uploadFile) form.append("storyImage", uploadFile);
      if (recordedBlob) form.append("audio", recordedBlob, "narration.webm");
      const res = await fetch("/api/analyze", { method: "POST", body: form });
      const data = await res.json();
      setAnalysis(data.report || "No analysis generated.");
      setPhase("result");
    } catch (err) {
      console.error(err);
      alert("Failed to analyze. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  }, [uploadFile, recordedBlob]);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 backdrop-blur bg-black/30 border-b border-white/10">
        <div className="mx-auto max-w-5xl px-4 py-3 flex items-center justify-between">
          <div className="text-slate-200 font-semibold tracking-wide">SSB PPDT Trainer</div>
          <div className="text-xs text-slate-400">{phase === "slideshow" ? `Slide ${imageIdx + 1}/${randomizedImages.length} • ${slideTimerLabel}` : phase === "write" ? `Write • ${writeTimerLabel}` : null}</div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        {phase === "intro" && (
          <div className="text-center space-y-6">
            <h1 className="text-2xl font-semibold">Practice PPDT</h1>
            <p className="text-slate-400 max-w-2xl mx-auto">
              You will see a sequence of images for 30 seconds each. Afterward, you will have 4 minutes to write your story on paper, then upload a photo of it and optionally record a narration. Finally, you will receive AI feedback.
            </p>
            <button
              className="px-6 py-3 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-medium"
              onClick={() => setPhase("slideshow")}
            >
              Start Session
            </button>
          </div>
        )}

        {phase === "slideshow" && (
          <div className="space-y-4">
            <div className="relative w-full aspect-[4/3] overflow-hidden rounded-lg border border-white/10 bg-slate-900">
              <Image
                src={randomizedImages[imageIdx]}
                alt={`PPDT ${imageIdx + 1}`}
                fill
                className="object-contain"
                priority
              />
            </div>
            <div className="flex items-center justify-between text-sm text-slate-400">
              <div>Randomized image sequence</div>
              <div>{slideTimerLabel}</div>
            </div>
          </div>
        )}

        {phase === "write" && (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold">Write your story (4:00)</h2>
            <p className="text-slate-400">Write on paper. When the timer ends, proceed to upload.</p>
            <div className="text-4xl font-mono tabular-nums tracking-wider text-center">{writeTimerLabel}</div>
          </div>
        )}

        {phase === "upload" && (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold">Upload your written story</h2>
            <input
              type="file"
              accept="image/*,application/pdf"
              onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
              className="block w-full text-sm text-slate-300 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-indigo-600 file:text-white hover:file:bg-indigo-500"
            />
            <div className="flex gap-3">
              <button className="px-4 py-2 rounded-md bg-slate-700 hover:bg-slate-600" onClick={() => setPhase("narrate")}>Next: Narrate</button>
              <button className="px-4 py-2 rounded-md bg-slate-800 hover:bg-slate-700" onClick={() => setPhase("analyze")}>Skip Narration</button>
            </div>
          </div>
        )}

        {phase === "narrate" && (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold">Narrate your story</h2>
            <div className="flex items-center gap-4">
              <button
                className={clsx("px-4 py-2 rounded-md text-white", "bg-emerald-600 hover:bg-emerald-500")}
                onClick={startRecording}
              >
                Start Recording
              </button>
              <button
                className={clsx("px-4 py-2 rounded-md", "bg-rose-600 text-white hover:bg-rose-500")}
                onClick={stopRecording}
              >
                Stop
              </button>
              {recordedBlob && <span className="text-sm text-slate-400">Recorded {Math.round(recordedBlob.size / 1024)} KB</span>}
            </div>
            <div className="flex gap-3">
              <button className="px-4 py-2 rounded-md bg-slate-700 hover:bg-slate-600" onClick={() => setPhase("analyze")}>Continue</button>
            </div>
          </div>
        )}

        {phase === "analyze" && (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold">Analyze</h2>
            <p className="text-slate-400">We will extract text from your uploaded story and analyze it along with your narration.</p>
            <button
              disabled={isAnalyzing}
              className={clsx("px-6 py-3 rounded-md bg-indigo-600 text-white font-medium", isAnalyzing && "opacity-60")}
              onClick={submitForAnalysis}
            >
              {isAnalyzing ? "Analyzing..." : "Submit for AI Feedback"}
            </button>
          </div>
        )}

        {phase === "result" && (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold">AI Feedback</h2>
            <div className="prose prose-invert max-w-none">
              <pre className="whitespace-pre-wrap rounded-md bg-slate-900/70 p-4 border border-white/10 text-slate-200 text-sm">{analysis}</pre>
            </div>
            <button className="px-4 py-2 rounded-md bg-slate-700 hover:bg-slate-600" onClick={() => window.location.reload()}>New Session</button>
          </div>
        )}
      </main>
    </div>
  );
}
