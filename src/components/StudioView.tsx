import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Square,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  INITIAL_GUEST_GREETING,
  INTERVIEW_MILESTONES,
  MODEL_QA_BANK,
  PRACTICE_QUICK_HINTS,
  STUDIO_ASSETS,
  type ChatTurn,
  type EvaluationReport,
  type InterviewStage,
} from "../data/curriculum";
import { StudioImage } from "./StudioImage";

interface StudioViewProps {
  stage: InterviewStage;
  accessToken: string;
  isTeacherMode?: boolean;
  initialDraftQuestion?: string;
  onSessionExpired: () => void;
  onChangeStage: (stage: InterviewStage) => void;
  onCompleteEvaluation: (report: EvaluationReport) => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionInstanceLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstanceLike;
  }
}

function formatNowTime(): string {
  try {
    return new Date().toLocaleTimeString("ar-SA", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error("تعذر قراءة التسجيل الصوتي."));
    reader.readAsDataURL(blob);
  });
}

export function StudioView({
  stage,
  accessToken,
  isTeacherMode = false,
  initialDraftQuestion = "",
  onSessionExpired,
  onChangeStage,
  onCompleteEvaluation,
}: StudioViewProps) {
  const [sessionStarted, setSessionStarted] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [coveredTopics, setCoveredTopics] = useState<string[]>([]);
  const [latestCoachTip, setLatestCoachTip] = useState<string>("");
  const [dynamicHint, setDynamicHint] = useState<string>("");
  const [showHintBox, setShowHintBox] = useState(false);
  const [hintCursor, setHintCursor] = useState(0);

  // Voice & Input States
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isGuestThinking, setIsGuestThinking] = useState(false);
  const [isGuestSpeaking, setIsGuestSpeaking] = useState(false);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);

  const [spokenPreview, setSpokenPreview] = useState(initialDraftQuestion);
  const [liveInterimText, setLiveInterimText] = useState("");
  const [micPermissionError, setMicPermissionError] = useState<string | null>(null);
  const [studioError, setStudioError] = useState<string | null>(null);
  const [audioLevels, setAudioLevels] = useState<number[]>([12, 16, 20, 16, 12, 18, 14, 10]);

  // Refs for Web Audio, MediaRecorder, SpeechRecognition, and Playback
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const recognitionTranscriptRef = useRef<string>("");
  const audioCtxRef = useRef<AudioContext | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  const studentTurnsCount = turns.filter((t) => t.role === "student").length;
  const lastGuestTurn = [...turns].reverse().find((t) => t.role === "guest") ?? null;
  const progressPercent = Math.min(
    100,
    Math.round((coveredTopics.length / INTERVIEW_MILESTONES.length) * 100)
  );

  // Clean up audio & recording streams on unmount
  const stopAudioPlayback = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
      audioElRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsGuestSpeaking(false);
  }, []);

  const cleanupRecordingHardware = useCallback(() => {
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore stop errors
      }
      recognitionRef.current = null;
    }
    setAudioLevels([12, 16, 20, 16, 12, 18, 14, 10]);
  }, []);

  useEffect(() => {
    return () => {
      stopAudioPlayback();
      cleanupRecordingHardware();
    };
  }, [stopAudioPlayback, cleanupRecordingHardware]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [turns.length, isGuestThinking]);

  // Fallback browser TTS if Gemini TTS is temporarily unreachable
  const speakWithBrowserFallback = useCallback((text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "ar-SA";
      utterance.rate = 0.96;
      const voices = window.speechSynthesis.getVoices();
      const arabicVoice = voices.find((v) => v.lang.toLowerCase().startsWith("ar"));
      if (arabicVoice) utterance.voice = arabicVoice;
      utterance.onstart = () => setIsGuestSpeaking(true);
      utterance.onend = () => setIsGuestSpeaking(false);
      utterance.onerror = () => setIsGuestSpeaking(false);
      window.speechSynthesis.speak(utterance);
    } catch {
      setIsGuestSpeaking(false);
    }
  }, []);

  const playBase64Wav = useCallback(
    (audioBase64: string, fallbackText: string) => {
      stopAudioPlayback();
      try {
        const audio = new Audio(`data:audio/wav;base64,${audioBase64}`);
        audioElRef.current = audio;
        audio.onplay = () => setIsGuestSpeaking(true);
        audio.onended = () => setIsGuestSpeaking(false);
        audio.onerror = () => {
          setIsGuestSpeaking(false);
          speakWithBrowserFallback(fallbackText);
        };
        audio.play().catch(() => {
          setIsGuestSpeaking(false);
          speakWithBrowserFallback(fallbackText);
        });
      } catch {
        speakWithBrowserFallback(fallbackText);
      }
    },
    [stopAudioPlayback, speakWithBrowserFallback]
  );

  // Synthesize & cache Arabic TTS for a guest turn
  const speakGuestTurn = useCallback(
    async (turnId: string, text: string, cachedBase64?: string) => {
      if (!voiceEnabled) return;
      stopAudioPlayback();

      if (cachedBase64) {
        playBase64Wav(cachedBase64, text);
        return;
      }

      setIsAudioLoading(true);
      try {
        const res = await fetch("/api/speech/synthesize", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ text }),
        });

        if (res.status === 401) {
          onSessionExpired();
          return;
        }

        if (!res.ok) {
          speakWithBrowserFallback(text);
          return;
        }

        const data = await res.json();
        if (typeof data.audioBase64 === "string" && data.audioBase64.length > 0) {
          setTurns((prev) =>
            prev.map((t) => (t.id === turnId ? { ...t, audioBase64: data.audioBase64 } : t))
          );
          playBase64Wav(data.audioBase64, text);
        } else {
          speakWithBrowserFallback(text);
        }
      } catch {
        speakWithBrowserFallback(text);
      } finally {
        setIsAudioLoading(false);
      }
    },
    [voiceEnabled, accessToken, onSessionExpired, stopAudioPlayback, playBase64Wav, speakWithBrowserFallback]
  );

  // Launch Live Broadcast Session
  const startBroadcastSession = async () => {
    stopAudioPlayback();
    setStudioError(null);
    setMicPermissionError(null);
    if (!initialDraftQuestion) {
      setSpokenPreview("");
    }
    setLiveInterimText("");
    setCoveredTopics([]);
    setLatestCoachTip("");
    setDynamicHint("");
    setShowHintBox(false);
    setHintCursor(0);

    const welcomeId = `guest-welcome-${Date.now()}`;
    const welcomeTurn: ChatTurn = {
      id: welcomeId,
      role: "guest",
      text: INITIAL_GUEST_GREETING,
      timestamp: formatNowTime(),
    };

    setTurns([welcomeTurn]);
    setSessionStarted(true);
    await speakGuestTurn(welcomeId, INITIAL_GUEST_GREETING);
  };

  // Reset / Retry Interview
  const handleResetInterview = () => {
    stopAudioPlayback();
    cleanupRecordingHardware();
    setIsRecording(false);
    setIsTranscribing(false);
    setIsGuestThinking(false);
    setSessionStarted(false);
    setTurns([]);
    setCoveredTopics([]);
    setSpokenPreview("");
    setLiveInterimText("");
    setLatestCoachTip("");
    setDynamicHint("");
    setShowHintBox(false);
    setStudioError(null);
  };

  // Start Microphone Recording (MediaRecorder + Web Audio Meter + optional Web Speech preview)
  const startRecording = async () => {
    if (isRecording || isTranscribing || isGuestThinking) return;
    stopAudioPlayback();
    setStudioError(null);
    setMicPermissionError(null);
    setLiveInterimText("");
    recognitionTranscriptRef.current = "";

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicPermissionError(
        "متصفحكِ الحالي لا يدعم التسجيل المباشر من الميكروفون. يمكنكِ كتابة أسئلتكِ في الحقل البديل أدناه وإكمال المقابلة بكل سلاسة."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      // Real-time microphone audio level visualizer
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          audioCtxRef.current = ctx;
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          source.connect(analyser);
          const dataArray = new Uint8Array(analyser.frequencyBinCount);

          const updateMeter = () => {
            analyser.getByteFrequencyData(dataArray);
            const bars: number[] = [];
            for (let i = 0; i < 8; i++) {
              const val = dataArray[i * 2] ?? 0;
              bars.push(Math.max(12, Math.min(100, Math.round((val / 255) * 100))));
            }
            setAudioLevels(bars);
            animFrameRef.current = requestAnimationFrame(updateMeter);
          };
          updateMeter();
        }
      } catch {
        // Ignore visualizer failure if AudioContext is restricted
      }

      // Optional live interim preview via browser SpeechRecognition (ar-SA)
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRec) {
        try {
          const recognition = new SpeechRec();
          recognition.lang = "ar-SA";
          recognition.continuous = true;
          recognition.interimResults = true;
          recognition.onresult = (event) => {
            let full = "";
            for (let i = 0; i < event.results.length; i++) {
              full += event.results[i][0].transcript + " ";
            }
            const trimmed = full.trim();
            recognitionTranscriptRef.current = trimmed;
            setLiveInterimText(trimmed);
          };
          recognition.onerror = () => {
            // Silently rely on Gemini server transcription
          };
          recognition.start();
          recognitionRef.current = recognition;
        } catch {
          // Proceed with MediaRecorder + Gemini transcription
        }
      }

      const preferredTypes = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
        "audio/ogg;codecs=opus",
      ];
      const supportedType = preferredTypes.find(
        (t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t)
      );

      const recorder = supportedType
        ? new MediaRecorder(stream, { mimeType: supportedType })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const chunks = [...audioChunksRef.current];
        audioChunksRef.current = [];
        const fallbackBrowserText = recognitionTranscriptRef.current.trim();
        cleanupRecordingHardware();

        if (chunks.length === 0) {
          if (fallbackBrowserText) {
            setSpokenPreview(fallbackBrowserText);
          } else {
            setStudioError("لم يُلتقط صوت واضح. يمكنكِ إعادة المحاولة أو الكتابة في الحقل أدناه.");
          }
          return;
        }

        const mime = (recorder.mimeType || supportedType || "audio/webm").split(";")[0];
        const blob = new Blob(chunks, { type: mime });
        setIsTranscribing(true);

        try {
          const audioBase64 = await blobToBase64(blob);
          const res = await fetch("/api/speech/transcribe", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({ audioBase64, mimeType: mime }),
          });

          if (res.status === 401) {
            onSessionExpired();
            return;
          }

          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            if (fallbackBrowserText) {
              setSpokenPreview(fallbackBrowserText);
            } else {
              setStudioError(
                data.error ||
                  "تعذر تحويل الصوت إلى نص حاليًا. يمكنكِ إعادة المحاولة أو استخدام خيار الكتابة."
              );
            }
            return;
          }

          const finalTranscript =
            typeof data.transcript === "string" && data.transcript.trim().length > 0
              ? data.transcript.trim()
              : fallbackBrowserText;

          if (!finalTranscript) {
            setStudioError(
              "لم يتضح كلام في التسجيل الصوتي. اقتربي من الميكروفون وتحدثي بوضوح أو اكتبي سؤالكِ."
            );
          } else {
            setSpokenPreview(finalTranscript);
          }
        } catch {
          if (fallbackBrowserText) {
            setSpokenPreview(fallbackBrowserText);
          } else {
            setStudioError("حدث خلل مؤقت أثناء التعرف على الكلام. يمكنكِ المحاولة مجددًا أو الكتابة.");
          }
        } finally {
          setIsTranscribing(false);
          setLiveInterimText("");
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch (err) {
      cleanupRecordingHardware();
      const name = err instanceof Error ? err.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setMicPermissionError(
          "تم رفض إذن الميكروفون. لاستخدام صوتكِ، اسمحي للموقع بالوصول إلى الميكروفون من شريط المتصفح، أو تابعي المقابلة فورًا باستخدام خيار الكتابة البديل أدناه."
        );
      } else {
        setMicPermissionError(
          "تعذر الوصول إلى الميكروفون في هذا الجهاز. يمكنكِ متابعة المقابلة كاملة باستخدام حقل الكتابة البديل أدناه."
        );
      }
    }
  };

  const stopRecording = () => {
    if (!isRecording) return;
    setIsRecording(false);
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      } else {
        cleanupRecordingHardware();
      }
    } catch {
      cleanupRecordingHardware();
    }
  };

  // Send Student Question (spoken or typed) to Virtual Guest
  const handleSendMessage = async (customText?: string) => {
    const messageText = (customText ?? spokenPreview).trim();
    if (!messageText || isGuestThinking || isEvaluating) return;

    stopAudioPlayback();
    setStudioError(null);
    setSpokenPreview("");
    setShowHintBox(false);

    const studentTurn: ChatTurn = {
      id: `student-${Date.now()}`,
      role: "student",
      text: messageText,
      timestamp: formatNowTime(),
    };

    const historyForApi = turns.map((t) => ({ role: t.role, text: t.text }));
    setTurns((prev) => [...prev, studentTurn]);
    setIsGuestThinking(true);

    try {
      const res = await fetch("/api/interview/reply", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          stage,
          history: historyForApi,
          studentMessage: messageText,
        }),
      });

      if (res.status === 401) {
        onSessionExpired();
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStudioError(data.error || "تعذر الحصول على رد الضيف الافتراضي. يرجى المحاولة مجددًا.");
        setSpokenPreview(messageText);
        setTurns((prev) => prev.filter((t) => t.id !== studentTurn.id));
        return;
      }

      const guestId = `guest-${Date.now()}`;
      const guestTurn: ChatTurn = {
        id: guestId,
        role: "guest",
        text: data.reply,
        timestamp: formatNowTime(),
        coachTip: stage === "practice" ? data.coachTip : undefined,
        isOutOfScope: Boolean(data.isOutOfScope),
      };

      setTurns((prev) => [...prev, guestTurn]);

      if (Array.isArray(data.coveredTopics)) {
        setCoveredTopics((prev) => {
          const merged = new Set([...prev, ...data.coveredTopics]);
          return Array.from(merged);
        });
      }

      if (stage === "practice") {
        if (typeof data.coachTip === "string" && data.coachTip.trim()) {
          setLatestCoachTip(data.coachTip.trim());
        }
        if (typeof data.suggestedFollowUpHint === "string" && data.suggestedFollowUpHint.trim()) {
          setDynamicHint(data.suggestedFollowUpHint.trim());
        }
      }

      await speakGuestTurn(guestId, data.reply);
    } catch {
      setStudioError("تعذر الاتصال بالخادم. تحققي من الاتصال ثم أعيدي المحاولة.");
      setSpokenPreview(messageText);
      setTurns((prev) => prev.filter((t) => t.id !== studentTurn.id));
    } finally {
      setIsGuestThinking(false);
    }
  };

  // End Interview & Request Authentic 100-Point Evaluation
  const handleEndInterview = async () => {
    if (studentTurnsCount === 0) {
      setStudioError("اطرحي سؤالاً واحدًا على الأقل أو افتتحي المقابلة قبل إنهائها للحصول على تقييم حقيقي.");
      return;
    }

    stopAudioPlayback();
    cleanupRecordingHardware();
    setStudioError(null);
    setIsEvaluating(true);

    try {
      const historyPayload = turns.map((t) => ({ role: t.role, text: t.text }));
      const res = await fetch("/api/interview/evaluate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          stage,
          history: historyPayload,
        }),
      });

      if (res.status === 401) {
        onSessionExpired();
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStudioError(data.error || "تعذر إنشاء تقرير التقييم حاليًا. حاولي مرة أخرى.");
        return;
      }

      const report: EvaluationReport = {
        id: `rep-${Date.now()}`,
        createdAt: new Date().toISOString(),
        stage,
        studentLabel: stage === "independent" ? "مقابلة مستقلة" : "مقابلة تدريبية",
        turnsCount: studentTurnsCount,
        totalScore: data.totalScore,
        performanceLevel: data.performanceLevel,
        criteria: data.criteria,
        strengths: data.strengths,
        improvements: data.improvements,
        studentQuotes: data.studentQuotes,
        nextInterviewTips: data.nextInterviewTips,
        coachSummary: data.coachSummary,
        transcript: historyPayload,
      };

      onCompleteEvaluation(report);
    } catch {
      setStudioError("تعذر إرسال المقابلة للتقييم حاليًا. يرجى المحاولة مرة أخرى.");
    } finally {
      setIsEvaluating(false);
    }
  };

  const revealHint = () => {
    setShowHintBox(true);
    if (!dynamicHint) {
      setHintCursor((prev) => (prev + 1) % PRACTICE_QUICK_HINTS.length);
    }
  };

  const activeHintText = dynamicHint || PRACTICE_QUICK_HINTS[hintCursor];

  // Pre-Broadcast Studio Lobby Screen (so audio autoplay unlocks cleanly on user click)
  if (!sessionStarted) {
    return (
      <main className="min-h-[calc(100vh-4rem)] bg-[#0B162C] text-[#FAF7F0]">
        <div className="mx-auto max-w-[1140px] px-5 py-12 sm:px-8 lg:py-16">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6">
              <p className="text-sm font-semibold text-[#E5C675]">
                استوديو الحوار المباشر · محاكاة صوتية تفاعلية
              </p>
              <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">
                استعدي للجلوس على مقعد المحاورة
              </h1>
              <p className="mt-4 text-base leading-8 text-[#FAF7F0]/80">
                بمجرد بدء البث، سيرحّب بكِ الضيف الافتراضي فارس الخليفي بصوت عربي واضح، وبعدها تبدئين
                بافتتاح المقابلة وطرح أسئلتكِ بصوتكِ وإدارة الحوار حتى الختام.
              </p>

              {/* Stage Selector Segmented Control */}
              <div className="mt-7">
                <p className="mb-2.5 text-xs font-semibold text-[#E5C675]">اختاري مرحلة التدريب:</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => onChangeStage("practice")}
                    className={`rounded-xl border p-4 text-right cursor-pointer transition-all ${
                      stage === "practice"
                        ? "border-[#C89B3C] bg-[#132342] text-[#FAF7F0]"
                        : "border-[#1F355E] bg-[#0E1B33]/60 text-[#FAF7F0]/70 hover:border-[#C89B3C]/40"
                    }`}
                  >
                    <p className="font-display text-base font-bold">المرحلة ٢: أتدرب على الحوار</p>
                    <p className="mt-1 text-xs leading-5 text-[#FAF7F0]/70">
                      مقابلة تدريبية حرة مع تلميحات اختيارية وملاحظات مشجعة.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onChangeStage("independent")}
                    className={`rounded-xl border p-4 text-right cursor-pointer transition-all ${
                      stage === "independent"
                        ? "border-[#C89B3C] bg-[#132342] text-[#FAF7F0]"
                        : "border-[#1F355E] bg-[#0E1B33]/60 text-[#FAF7F0]/70 hover:border-[#C89B3C]/40"
                    }`}
                  >
                    <p className="font-display text-base font-bold">المرحلة ٣: أنا المحاورة</p>
                    <p className="mt-1 text-xs leading-5 text-[#FAF7F0]/70">
                      مقابلة مستقلة كاملة دون تدخل من النظام مع تقييم حقيقي.
                    </p>
                  </button>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={startBroadcastSession}
                  className="inline-flex items-center gap-2.5 rounded-lg bg-[#C89B3C] px-8 py-4 text-base font-bold text-[#0B162C] hover:bg-[#D9AF52] cursor-pointer transition-colors whitespace-nowrap shrink-0"
                >
                  <Mic className="h-5 w-5" />
                  <span>ابدئي المقابلة في الاستوديو</span>
                </button>
              </div>

              <p className="mt-6 text-xs leading-6 text-[#FAF7F0]/60">
                تنويه مهم: الضيف الافتراضي شخصية تعليمية للمحاكاة فقط وليس فارس الخليفي الحقيقي،
                وإجاباته مقيدة بمعلومات النص المدرسي المعتمد، كما لا تُحفظ أي تسجيلات صوتية.
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-[#C89B3C]/35 bg-[#10203E]">
                <div className="aspect-[4/3] w-full overflow-hidden">
                  <StudioImage
                    src={STUDIO_ASSETS.virtualGuest}
                    alt="الضيف الافتراضي فارس الخليفي داخل استوديو الحوار بانتظار بدء المقابلة"
                    fallbackTitle="الضيف الافتراضي جاهز للقاء"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex items-center justify-between gap-4 border-t border-[#1F355E] px-6 py-4 text-xs text-[#FAF7F0]/80">
                  <span>الضيف الافتراضي: فارس الخليفي</span>
                  <span className="text-[#E5C675]">بانتظار افتتاحكِ للحوار</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#0B162C] text-[#FAF7F0]">
      <div className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 lg:px-8">
        {/* Studio Top Utility Bar */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-[#1F355E] pb-4">
          <div>
            <p className="text-xs font-medium text-[#E5C675]">
              {stage === "independent"
                ? "المرحلة الثالثة: أنا المحاورة · مقابلة مستقلة"
                : "المرحلة الثانية: أتدرب على الحوار · مقابلة تدريبية"}
              {" · "}محاكاة افتراضية تعليمية
            </p>
            <h1 className="mt-0.5 font-display text-xl font-bold text-[#FAF7F0] sm:text-2xl">
              استوديو الحوار — مقابلة مع المخترع الصغير فارس الخليفي
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isTeacherMode && (
              <div className="inline-flex items-center gap-1 rounded-lg border border-[#C89B3C]/45 bg-[#10203E] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => onChangeStage("practice")}
                  className={`rounded-md px-2.5 py-1.5 font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    stage === "practice"
                      ? "bg-[#C89B3C] text-[#0B162C]"
                      : "text-[#FAF7F0]/75 hover:text-[#FAF7F0]"
                  }`}
                >
                  وضع التدريب
                </button>
                <button
                  type="button"
                  onClick={() => onChangeStage("independent")}
                  className={`rounded-md px-2.5 py-1.5 font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    stage === "independent"
                      ? "bg-[#C89B3C] text-[#0B162C]"
                      : "text-[#FAF7F0]/75 hover:text-[#FAF7F0]"
                  }`}
                >
                  الوضع المستقل
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                const next = !voiceEnabled;
                setVoiceEnabled(next);
                if (!next) stopAudioPlayback();
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-[#1F355E] bg-[#132342] px-3.5 py-2 text-xs font-semibold text-[#FAF7F0] hover:border-[#C89B3C]/60 cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              {voiceEnabled ? <Volume2 className="h-4 w-4 text-[#E5C675]" /> : <VolumeX className="h-4 w-4 text-[#FAF7F0]/60" />}
              <span>{voiceEnabled ? "الصوت مفعّل" : "الصوت مكتوم"}</span>
            </button>

            <button
              type="button"
              onClick={handleResetInterview}
              className="inline-flex items-center gap-2 rounded-lg border border-[#1F355E] bg-[#132342] px-3.5 py-2 text-xs font-semibold text-[#FAF7F0] hover:border-[#C89B3C]/60 cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4 text-[#E5C675]" />
              <span>إعادة المحاولة</span>
            </button>

            <button
              type="button"
              disabled={isEvaluating || isGuestThinking}
              onClick={handleEndInterview}
              className="inline-flex items-center gap-2 rounded-lg bg-[#C89B3C] px-4 py-2 text-xs font-bold text-[#0B162C] hover:bg-[#D9AF52] disabled:opacity-50 cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              {isEvaluating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ClipboardCheck className="h-4 w-4" />
              )}
              <span>{isEvaluating ? "جارٍ إعداد التقييم..." : "إنهاء المقابلة"}</span>
            </button>
          </div>
        </div>

        {/* Two-Zone Broadcast Sandbox Layout */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Primary Zone: Broadcast Stage & Voice Console (7 cols) */}
          <section className="lg:col-span-7 flex flex-col gap-5">
            {/* Virtual Guest Broadcast Camera Frame */}
            <div className="relative overflow-hidden rounded-2xl border border-[#C89B3C]/35 bg-[#10203E]">
              <div className="relative aspect-[16/10] w-full overflow-hidden">
                <StudioImage
                  src={STUDIO_ASSETS.virtualGuest}
                  alt="الضيف الافتراضي فارس الخليفي داخل استوديو المقابلات"
                  fallbackTitle="الضيف الافتراضي: فارس الخليفي"
                  className={`h-full w-full object-cover transition-transform duration-500 ${
                    isGuestSpeaking ? "scale-[1.02]" : "scale-100"
                  }`}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0B162C] via-[#0B162C]/25 to-transparent"
                />

                {/* Top Broadcast Studio Caption */}
                <div className="absolute top-4 inset-x-4 flex items-center justify-between gap-4 text-xs">
                  <span className="rounded-md bg-[#0B162C]/85 px-3 py-1.5 font-semibold text-[#FAF7F0] backdrop-blur-sm">
                    الضيف الافتراضي · فارس الخليفي
                  </span>
                  <span className="rounded-md bg-[#0B162C]/85 px-3 py-1.5 font-semibold text-[#E5C675] backdrop-blur-sm">
                    {isGuestThinking
                      ? "الضيف يستمع ويُعدّ إجابته..."
                      : isAudioLoading
                        ? "جارٍ تجهيز الصوت..."
                        : isGuestSpeaking
                          ? "الضيف يتحدث الآن"
                          : isRecording
                            ? "الميكروفون مفتوح — دوركِ الآن"
                            : "جاهز لسؤالكِ التالي"}
                  </span>
                </div>

                {/* Broadcast Lower-Third Guest Subtitle Box */}
                <div className="absolute bottom-4 inset-x-4 rounded-xl border border-[#C89B3C]/30 bg-[#0B162C]/92 p-4 backdrop-blur-md">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[#E5C675]">
                        {isGuestThinking ? "الضيف يفكر في الإجابة..." : "آخر حديث للضيف الافتراضي"}
                      </p>
                      <p className="mt-1.5 text-sm leading-7 text-[#FAF7F0] sm:text-base">
                        {isGuestThinking
                          ? "شكرًا لكِ على السؤال، أستمع إليكِ باهتمام..."
                          : lastGuestTurn?.text || INITIAL_GUEST_GREETING}
                      </p>
                    </div>

                    {lastGuestTurn && !isGuestThinking && (
                      <button
                        type="button"
                        onClick={() =>
                          speakGuestTurn(
                            lastGuestTurn.id,
                            lastGuestTurn.text,
                            lastGuestTurn.audioBase64
                          )
                        }
                        disabled={isAudioLoading}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#C89B3C]/45 bg-[#132342] px-3 py-2 text-xs font-semibold text-[#E5C675] hover:bg-[#1A2F57] disabled:opacity-50 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                      >
                        <Volume2 className="h-4 w-4" />
                        <span>إعادة الاستماع</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Voice Console & Spoken Text / Fallback Input */}
            <div className="rounded-2xl border border-[#1F355E] bg-[#10203E] p-5 sm:p-6">
              {/* Error / Mic Permission Notice */}
              {(micPermissionError || studioError) && (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-3.5 text-xs leading-6 text-[#FDE68A]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FBBF24]" />
                  <span>{micPermissionError || studioError}</span>
                </div>
              )}

              {/* Primary Microphone Deck */}
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={isRecording ? stopRecording : startRecording}
                    disabled={isTranscribing || isGuestThinking || isEvaluating}
                    aria-label={isRecording ? "إيقاف تسجيل السؤال" : "تشغيل الميكروفون للتحدث"}
                    className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 cursor-pointer transition-all duration-150 disabled:opacity-50 ${
                      isRecording
                        ? "border-[#FCA5A5] bg-[#B91C1C] text-white"
                        : "border-[#E5C675] bg-[#C89B3C] text-[#0B162C] hover:bg-[#D9AF52]"
                    }`}
                  >
                    {isRecording ? (
                      <Square className="h-6 w-6 fill-current" />
                    ) : isTranscribing ? (
                      <Loader2 className="h-7 w-7 animate-spin" />
                    ) : (
                      <Mic className="h-7 w-7" />
                    )}
                  </button>

                  <div>
                    <p className="font-display text-base font-bold text-[#FAF7F0]">
                      {isRecording
                        ? "جارٍ الاستماع إليكِ الآن..."
                        : isTranscribing
                          ? "جارٍ تحويل صوتكِ إلى نص عربي..."
                          : "تحدّثي عبر الميكروفون"}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-[#FAF7F0]/70">
                      {isRecording
                        ? "تحدّثي بوضوح بالفصحى، ثم اضغطي زر الإيقاف عند الانتهاء."
                        : "اضغطي زر الميكروفون لطرح سؤالكِ أو افتتاح المقابلة بصوتكِ."}
                    </p>
                  </div>
                </div>

                {/* Real Web Audio Level Meter (Active Only During Recording) */}
                {isRecording && (
                  <div
                    aria-label="مؤشر مستوى الصوت المباشر"
                    className="flex h-12 items-end gap-1.5 rounded-xl border border-[#C89B3C]/35 bg-[#0B162C] px-4 py-2"
                  >
                    {audioLevels.map((level, i) => (
                      <span
                        key={i}
                        className="w-1.5 rounded-full bg-[#E5C675] transition-all duration-75"
                        style={{ height: `${Math.max(16, level)}%` }}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Live Interim Preview While Speaking */}
              {isRecording && liveInterimText && (
                <div className="mt-4 rounded-xl border border-[#1F355E] bg-[#0B162C]/80 p-3.5 text-sm leading-7 text-[#E5C675]">
                  <p className="text-xs text-[#FAF7F0]/60 mb-1">معاينة فورية لما تنطقين به:</p>
                  <p>{liveInterimText}</p>
                </div>
              )}

              {/* Spoken Transcript Display + Editable Typed Alternative */}
              <div className="mt-5 border-t border-[#1F355E] pt-5">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label
                    htmlFor="student-utterance-box"
                    className="text-xs font-semibold text-[#E5C675]"
                  >
                    النص المنطوق (أو الخيار الكتابي البديل عند الحاجة)
                  </label>
                  {spokenPreview && (
                    <button
                      type="button"
                      onClick={() => setSpokenPreview("")}
                      className="text-xs text-[#FAF7F0]/65 hover:text-[#FAF7F0] cursor-pointer"
                    >
                      مسح وإعادة التسجيل
                    </button>
                  )}
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <textarea
                    id="student-utterance-box"
                    rows={2}
                    value={spokenPreview}
                    onChange={(e) => setSpokenPreview(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage();
                      }
                    }}
                    placeholder="سيظهر هنا كلامكِ بعد التسجيل الصوتي، أو يمكنكِ كتابة سؤالكِ هنا مباشرةً..."
                    className="w-full resize-none rounded-xl border border-[#1F355E] bg-[#0B162C] px-4 py-3 text-sm leading-7 text-[#FAF7F0] placeholder:text-[#FAF7F0]/40 focus:border-[#C89B3C] focus:outline-none"
                  />

                  <button
                    type="button"
                    disabled={!spokenPreview.trim() || isGuestThinking || isTranscribing || isRecording}
                    onClick={() => handleSendMessage()}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C89B3C] px-6 py-3 text-sm font-bold text-[#0B162C] hover:bg-[#D9AF52] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors whitespace-nowrap shrink-0"
                  >
                    <Send className="h-4 w-4" />
                    <span>إرسال للضيف</span>
                  </button>
                </div>

                <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-[#FAF7F0]/55">
                  <MicOff className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    لا تُخزّن التسجيلات الصوتية؛ تُستخدم فقط للتعرف الفوري على كلامكِ داخل هذه الجلسة.
                  </span>
                </p>

                {isTeacherMode && (
                  <div className="mt-4 border-t border-[#1F355E] pt-4">
                    <p className="mb-2 text-xs font-semibold text-[#E5C675]">
                      تجربة سريعة للمعلمة — إدراج سؤال نموذجي مباشرة:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {MODEL_QA_BANK.map((qa) => (
                        <button
                          key={qa.id}
                          type="button"
                          onClick={() => setSpokenPreview(qa.question)}
                          className="rounded-lg border border-[#C89B3C]/35 bg-[#0B162C] px-3 py-1.5 text-[11px] font-medium text-[#FAF7F0]/85 hover:border-[#E5C675] hover:text-[#E5C675] cursor-pointer transition-colors"
                        >
                          {qa.milestone}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Secondary Zone: Progress, Coach Hints, and Live Transcript (5 cols) */}
          <aside className="lg:col-span-5 flex flex-col gap-5">
            {/* Interview Progress Tracker */}
            <div className="rounded-2xl border border-[#1F355E] bg-[#10203E] p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-[#FAF7F0]">
                  مؤشر تقدم المقابلة
                </h2>
                <span className="text-xs font-semibold text-[#E5C675] tabular-nums">
                  {coveredTopics.length} من {INTERVIEW_MILESTONES.length} محاور ({progressPercent}%)
                </span>
              </div>

              <div
                aria-label="نسبة تقدم المقابلة"
                className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#0B162C]"
              >
                <div
                  className="h-full rounded-full bg-[#C89B3C] transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                {INTERVIEW_MILESTONES.map((milestone) => {
                  const done = coveredTopics.includes(milestone.id);
                  return (
                    <div
                      key={milestone.id}
                      className={`flex items-center gap-2 ${
                        done ? "text-[#E5C675]" : "text-[#FAF7F0]/55"
                      }`}
                    >
                      <CheckCircle2
                        className={`h-3.5 w-3.5 shrink-0 ${
                          done ? "text-[#E5C675]" : "text-[#FAF7F0]/25"
                        }`}
                      />
                      <span className="truncate">{milestone.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Stage 2 Optional Pedagogical Coach / Stage 3 Independence Notice */}
            {stage === "practice" ? (
              <div className="rounded-2xl border border-[#C89B3C]/35 bg-[#132342] p-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-display text-sm font-bold text-[#E5C675]">
                    المدرب التربوي (مرحلة التدريب)
                  </p>
                  <button
                    type="button"
                    onClick={revealHint}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#C89B3C]/45 px-3 py-1.5 text-xs font-semibold text-[#E5C675] hover:bg-[#C89B3C]/15 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    <span>أحتاج تلميحًا</span>
                  </button>
                </div>

                <p className="mt-2.5 text-sm leading-7 text-[#FAF7F0]/88">
                  {latestCoachTip ||
                    "ابدئي بافتتاح المقابلة بصوتكِ والترحيب بالضيف الافتراضي، ثم صوغي أسئلتكِ بأسلوبكِ الخاص."}
                </p>

                {showHintBox && (
                  <div className="mt-3 rounded-xl border border-[#C89B3C]/30 bg-[#0B162C]/80 p-3.5 text-xs leading-6 text-[#FAF7F0]/85">
                    <span className="font-semibold text-[#E5C675]">تلميح اختياري: </span>
                    {activeHintText}
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-[#1F355E] bg-[#10203E] p-5">
                <p className="font-display text-sm font-bold text-[#E5C675]">
                  المرحلة الثالثة: أنا المحاورة
                </p>
                <p className="mt-1.5 text-xs leading-6 text-[#FAF7F0]/75">
                  أنتِ تديرين هذه المقابلة باستقلالية كاملة دون تلميحات أو تدخل من النظام. عند
                  الانتهاء من ختام الحوار، اضغطي «إنهاء المقابلة» لعرض تقرير تقييمكِ التربوي.
                </p>
              </div>
            )}

            {/* Live Interview Transcript Log */}
            <div className="flex flex-1 flex-col rounded-2xl border border-[#1F355E] bg-[#10203E] p-5">
              <div className="flex items-center justify-between gap-2 border-b border-[#1F355E] pb-3">
                <h2 className="font-display text-base font-bold text-[#FAF7F0]">سجل الحوار</h2>
                <span className="text-xs text-[#FAF7F0]/60 tabular-nums">
                  {studentTurnsCount} مشاركات للمحاورة
                </span>
              </div>

              <div className="mt-4 max-h-[340px] space-y-3.5 overflow-y-auto pl-1">
                {turns.map((turn) => (
                  <div
                    key={turn.id}
                    className={`rounded-xl border p-3.5 text-sm leading-7 ${
                      turn.role === "student"
                        ? "border-[#C89B3C]/35 bg-[#16294D] text-[#FAF7F0]"
                        : "border-[#1F355E] bg-[#0B162C]/80 text-[#FAF7F0]/90"
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`font-semibold ${
                          turn.role === "student" ? "text-[#E5C675]" : "text-[#93C5FD]"
                        }`}
                      >
                        {turn.role === "student" ? "الطالبة المحاورة" : "الضيف الافتراضي (فارس)"}
                      </span>
                      <div className="flex items-center gap-2">
                        {turn.role === "guest" && (
                          <button
                            type="button"
                            onClick={() => speakGuestTurn(turn.id, turn.text, turn.audioBase64)}
                            className="inline-flex items-center gap-1 text-[11px] text-[#E5C675] hover:underline cursor-pointer"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            <span>استماع</span>
                          </button>
                        )}
                        <span className="text-[#FAF7F0]/45 tabular-nums">{turn.timestamp}</span>
                      </div>
                    </div>
                    <p>{turn.text}</p>
                  </div>
                ))}

                {isGuestThinking && (
                  <div className="rounded-xl border border-[#1F355E] bg-[#0B162C]/60 p-3.5 text-xs text-[#E5C675]">
                    جارٍ إعداد إجابة الضيف الافتراضي...
                  </div>
                )}
                <div ref={transcriptEndRef} />
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
