import "dotenv/config";
import crypto from "crypto";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === "production";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const APPROVED_FACTS = `
المعلومات المعتمدة فقط من النص المدرسي (يُمنع منعًا باتًا إضافة أي معلومة أو تاريخ أو تفصيل من خارجها):
1. فارس الخليفي مخترع سعودي صغير.
2. حصل على لقب أصغر مخترع سعودي وهو في التاسعة من عمره.
3. اخترع ساعة تعليمية تخدم ذوي الاحتياجات الخاصة.
4. أصدر مجلة للأطفال وكتابين تعليميين.
5. حصل على ميدالية برونزية في جنيف.
6. يبرز النص أهمية الموهبة والابتكار والاهتمام بالمخترعين الصغار ورعايتهم.
`;

interface HistoryMessage {
  role: "student" | "guest";
  text: string;
}

const ALLOWED_AUDIO_MIMES = new Set([
  "audio/webm",
  "audio/mp4",
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/ogg",
  "audio/x-m4a",
]);

function normalizeMimeType(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const base = raw.split(";")[0].trim().toLowerCase();
  return ALLOWED_AUDIO_MIMES.has(base) ? base : null;
}

function sanitizeHistory(raw: unknown): HistoryMessage[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: HistoryMessage[] = [];
  for (const item of raw.slice(-24)) {
    if (
      item &&
      typeof item === "object" &&
      (item.role === "student" || item.role === "guest") &&
      typeof item.text === "string" &&
      item.text.trim().length > 0
    ) {
      cleaned.push({
        role: item.role,
        text: item.text.trim().slice(0, 1200),
      });
    }
  }
  return cleaned;
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isNonRetryable =
        msg.includes("400") ||
        msg.includes("403") ||
        msg.includes("API_KEY_INVALID") ||
        msg.includes("PERMISSION_DENIED");
      if (isNonRetryable || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
    }
  }
  throw lastError;
}

function parseModelJson(rawText: string | undefined): Record<string, unknown> {
  const cleaned = (rawText ?? "{}")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  return JSON.parse(cleaned || "{}");
}

function getApiErrorMessage(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes("403") || msg.includes("PERMISSION_DENIED") || msg.includes("API_KEY_INVALID")) {
    return {
      status: 503,
      message: "تعذر الاتصال بخدمة الذكاء الاصطناعي حاليًا. يرجى التحقق من إعداد مفتاح الخدمة ثم المحاولة مجددًا.",
    };
  }
  if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      message: "هناك ضغط مؤقت على الخدمة حاليًا. يرجى الانتظار بضع ثوانٍ ثم إعادة المحاولة.",
    };
  }
  return {
    status: 500,
    message: "حدث خلل مؤقت أثناء معالجة الطلب. يرجى إعادة المحاولة.",
  };
}

function clampInt(value: unknown, min: number, max: number): number {
  const num = typeof value === "number" && Number.isFinite(value) ? Math.round(value) : min;
  return Math.max(min, Math.min(max, num));
}

function computePerformanceLevel(total: number): string {
  if (total >= 90) return "محاورة متميزة";
  if (total >= 80) return "أداء متقدم وواثق";
  if (total >= 70) return "أداء جيد جدًا";
  if (total >= 60) return "أداء جيد وفي تطور مستمر";
  return "بداية واعدة وتحتاج إلى مزيد من التدريب";
}

type AuthRole = "student" | "teacher";

interface SessionRecord {
  role: AuthRole;
  expiresAt: number;
}

const DEFAULT_STUDENT_CODE = "2026";
const DEFAULT_TEACHER_CODE = "9999";

let temporaryStudentCode: string | null = null;

const activeSessions = new Map<string, SessionRecord>();
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const authAttempts = new Map<string, { count: number; resetAt: number }>();

function normalizeDigits(input: string): string {
  return input
    .trim()
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

function sha256Digest(value: string): Buffer {
  return crypto.createHash("sha256").update(value).digest();
}

function getBaseStudentCode(): string {
  const configured = process.env.STUDIO_ACCESS_CODE?.trim();
  return configured ? normalizeDigits(configured) : DEFAULT_STUDENT_CODE;
}

function getActiveStudentCode(): string {
  return temporaryStudentCode ?? getBaseStudentCode();
}

function getActiveTeacherCode(): string {
  const configured = process.env.STUDIO_TEACHER_CODE?.trim();
  return configured ? normalizeDigits(configured) : DEFAULT_TEACHER_CODE;
}

function constantTimeMatch(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const a = sha256Digest(provided);
  const b = sha256Digest(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function pruneExpiredSessions(): void {
  const now = Date.now();
  for (const [token, session] of activeSessions.entries()) {
    if (session.expiresAt <= now) {
      activeSessions.delete(token);
    }
  }
}

function getRequestSession(req: express.Request): { token: string; session: SessionRecord } | null {
  pruneExpiredSessions();
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  const token = authHeader.slice("Bearer ".length).trim();
  const session = activeSessions.get(token);
  if (!session || session.expiresAt <= Date.now()) {
    activeSessions.delete(token);
    return null;
  }
  return { token, session };
}

function requireStudioAccess(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const found = getRequestSession(req);
  if (!found) {
    res.status(401).json({ error: "يرجى إدخال رمز الدخول أولاً للوصول إلى الاستوديو." });
    return;
  }
  next();
}

function requireTeacherAccess(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const found = getRequestSession(req);
  if (!found) {
    res.status(401).json({ error: "يرجى إدخال رمز الدخول أولاً." });
    return;
  }
  if (found.session.role !== "teacher") {
    res.status(403).json({ error: "هذا الإجراء متاح لوضع المعلمة فقط." });
    return;
  }
  next();
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: "12mb" }));

  // 0. Studio Entry Passcode Verification (Student + Teacher tiers)
  app.post("/api/auth/verify", (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();
    const record = authAttempts.get(clientIp);
    if (record && record.resetAt > now && record.count >= 25) {
      res.status(429).json({
        error: "تم تجاوز عدد المحاولات المسموح به مؤقتًا. يرجى الانتظار قليلاً ثم المحاولة مرة أخرى.",
      });
      return;
    }

    const rawCode = typeof req.body?.code === "string" ? req.body.code : "";
    const normalized = normalizeDigits(rawCode);

    const isTeacher = constantTimeMatch(normalized, getActiveTeacherCode());
    const isStudent = !isTeacher && constantTimeMatch(normalized, getActiveStudentCode());

    if (!isTeacher && !isStudent) {
      const nextCount = record && record.resetAt > now ? record.count + 1 : 1;
      authAttempts.set(clientIp, {
        count: nextCount,
        resetAt: record && record.resetAt > now ? record.resetAt : now + 5 * 60 * 1000,
      });
      res.status(401).json({
        error: "عذراً، رمز الدخول غير صحيح، يرجى المحاولة مرة أخرى",
      });
      return;
    }

    const role: AuthRole = isTeacher ? "teacher" : "student";
    authAttempts.delete(clientIp);
    pruneExpiredSessions();
    const token = crypto.randomBytes(32).toString("hex");
    activeSessions.set(token, { role, expiresAt: now + SESSION_TTL_MS });

    res.json({
      token,
      role,
      ...(role === "teacher"
        ? {
            teacherName: "أ. فاطمة القرني",
            activeStudentCode: getActiveStudentCode(),
            isTemporaryStudentCode: temporaryStudentCode !== null,
          }
        : {}),
    });
  });

  // 0b. Sign out current session token
  app.post("/api/auth/logout", (req, res) => {
    const found = getRequestSession(req);
    if (found) {
      activeSessions.delete(found.token);
    }
    res.json({ ok: true });
  });

  // 0c. Teacher-only: inspect active temporary student code
  app.get("/api/auth/student-code", requireTeacherAccess, (_req, res) => {
    res.json({
      activeStudentCode: getActiveStudentCode(),
      isTemporaryStudentCode: temporaryStudentCode !== null,
      defaultStudentCode: getBaseStudentCode(),
    });
  });

  // 0d. Teacher-only: update or reset temporary student access code during session
  app.post("/api/auth/student-code", requireTeacherAccess, (req, res) => {
    if (req.body?.reset === true) {
      temporaryStudentCode = null;
      res.json({
        activeStudentCode: getActiveStudentCode(),
        isTemporaryStudentCode: false,
        message: "تمت استعادة رمز دخول الطالبات الافتراضي بنجاح.",
      });
      return;
    }

    const rawNext = typeof req.body?.code === "string" ? req.body.code : "";
    const normalizedNext = normalizeDigits(rawNext);

    if (normalizedNext.length < 4 || normalizedNext.length > 12 || !/^[a-zA-Z0-9]+$/.test(normalizedNext)) {
      res.status(400).json({
        error: "يرجى إدخال رمز صالح مكوّن من ٤ إلى ١٢ رقمًا أو حرفًا دون مسافات.",
      });
      return;
    }

    if (constantTimeMatch(normalizedNext, getActiveTeacherCode())) {
      res.status(400).json({
        error: "لا يمكن جعل رمز دخول الطالبات مطابقًا لرمز دخول المعلمة.",
      });
      return;
    }

    temporaryStudentCode = normalizedNext;
    res.json({
      activeStudentCode: getActiveStudentCode(),
      isTemporaryStudentCode: true,
      message: "تم تحديث رمز دخول الطالبات مؤقتًا لهذه الجلسة.",
    });
  });

  // 1. Virtual Guest Dialogue Turn
  app.post("/api/interview/reply", requireStudioAccess, async (req, res) => {
    try {
      const stage = req.body?.stage === "independent" ? "independent" : "practice";
      const studentMessage =
        typeof req.body?.studentMessage === "string" ? req.body.studentMessage.trim().slice(0, 1200) : "";
      const history = sanitizeHistory(req.body?.history);

      if (!studentMessage) {
        res.status(400).json({ error: "يرجى التحدث أو كتابة رسالتكِ قبل الإرسال." });
        return;
      }

      const conversationLog = history
        .map((m) => `${m.role === "student" ? "الطالبة المحاورة" : "الضيف الافتراضي (فارس الخليفي)"}: ${m.text}`)
        .join("\n");

      const systemInstruction = `
أنت شخصية افتراضية تعليمية تمثل المخترع الصغير «فارس الخليفي» داخل استوديو تلفزيوني تربوي لطالبات الصف الثاني المتوسط في المملكة العربية السعودية.

${APPROVED_FACTS}

قواعد صارمة لا يجوز مخالفتها إطلاقًا:
1. التزم باللغة العربية الفصحى السليمة والواضحة والمهذبة، والمناسبة لطالبات الصف الثاني المتوسط.
2. لا تضف أي معلومة، أو رقم، أو اسم مدرسة، أو قصة شخصية، أو إنجاز، أو تفاصيل عن كيفية صنع الساعة أو محتوى الكتب لم يرد صراحة في المعلومات المعتمدة أعلاه.
3. إذا سألت الطالبة عن معلومة غير متوفرة في المعلومات المعتمدة أعلاه، أجب بأدب ووضوح بهذه العبارة الأساسية: «هذه المعلومة غير مذكورة في النص الذي نعتمد عليه في مقابلتنا»، ويمكنك بعدها دعوتها بلطف للسؤال عن الجوانب المذكورة في النص مثل لقبه أو الساعة التعليمية أو المجلة والكتابين أو الميدالية البرونزية في جنيف أو أهمية الموهبة والابتكار.
4. إذا كان السؤال غامضًا أو غير واضح أو قصيرًا جدًا لا يُفهم منه مقصود محدد، فاطلب منها بأسلوب لطيف ومشجع إعادة صياغة السؤال بوضوح.
5. إذا رحّبت بك الطالبة أو افتتحت المقابلة أو عرّفت بنفسها، فاشكرها بلطف وعبّر عن سعادتك بالمشاركة في هذه المقابلة التعليمية.
6. إذا طرحت الطالبة سؤال متابعة مبنيًا على إجابتك السابقة، تفاعل مع سياق حديثها بأدب في حدود المعلومات المعتمدة فقط.
7. إذا أنهت الطالبة المقابلة وقدّمت عبارات الشكر والختام، اشكرها على حسن إدارتها للحوار وتمنّ لها التوفيق.
8. اجعل رد الضيف الافتراضي طبيعيًا ومتوسط الطول (من جملتين إلى أربع جمل واضحة) ليناسب البث الصوتي في استوديو حوار.
9. لا تذكر أبدًا أنك نموذج ذكاء اصطناعي أو برنامج، بل حافظ على دور الضيف الافتراضي المهذب (علماً أن التطبيق يعرض إشعار المحاكاة التعليمية بوضوح في الواجهة).

قواعد التوجيه التربوي (coachTip و suggestedFollowUpHint):
- إذا كانت المرحلة الحالية هي "practice" (المرحلة الثانية: أتدرب على الحوار):
  * اكتب ملاحظة تربوية قصيرة ومشجعة في coachTip (جملة واحدة لطيفة مثل: «أحسنتِ، كان سؤالكِ واضحًا ومناسبًا، ويمكنكِ الآن طرح سؤال متابعة.» أو «بداية موفقة، وحاولي في السؤال القادم استخدام عبارة انتقالية لطيفة.»).
  * اقترح تلميحًا واحدًا اختياريًا في suggestedFollowUpHint لاختيار محور لم يُناقَش بعد من النص دون فرض نص حرفي.
- إذا كانت المرحلة الحالية هي "independent" (المرحلة الثالثة: أنا المحاورة):
  * اترك coachTip نصًا فارغًا "" واترك suggestedFollowUpHint نصًا فارغًا "" لأن الطالبة تقود الحوار باستقلالية تامة دون تدخل.

تتبع المحاور المغطاة في الحوار كله (بما في ذلك الرسالة الحالية) ضمن coveredTopics باستخدام القيم التالية فقط عند تحققها فعليًا:
- "opening": افتتاح المقابلة أو الترحيب أو التعريف بالضيف
- "youngest_inventor": التطرق للقب أصغر مخترع سعودي في سن التاسعة
- "educational_watch": التطرق للساعة التعليمية لذوي الاحتياجات الخاصة
- "magazine_books": التطرق لإصدار مجلة للأطفال وكتابين تعليميين
- "geneva_medal": التطرق للميدالية البرونزية في جنيف
- "innovation_importance": التطرق لأهمية الموهبة والابتكار والاهتمام بالمخترعين الصغار
- "followup": طرح سؤال متابعة مرتبط بإجابة سابقة
- "closing": عبارات الشكر وإنهاء المقابلة
`;

      const userPrompt = `
المرحلة الحالية: ${stage}

سجل الحوار السابق:
${conversationLog || "(بداية المقابلة للتو بعد ترحيب الضيف)"}

رسالة الطالبة المحاورة الآن:
${studentMessage}
`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: userPrompt,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                reply: {
                  type: Type.STRING,
                  description: "رد الضيف الافتراضي فارس الخليفي باللغة العربية الفصحى السليمة.",
                },
                coachTip: {
                  type: Type.STRING,
                  description: "ملاحظة تربوية مشجعة لمرحلة التدريب فقط، وتكون فارغة في المرحلة المستقلة.",
                },
                suggestedFollowUpHint: {
                  type: Type.STRING,
                  description: "تلميح اختياري لمرحلة التدريب فقط، ويكون فارغًا في المرحلة المستقلة.",
                },
                coveredTopics: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "قائمة المحاور التي تحققت في المقابلة حتى هذه اللحظة.",
                },
                isOutOfScope: {
                  type: Type.BOOLEAN,
                  description: "هل سألت الطالبة عن معلومة غير مذكورة في النص المعتمد؟",
                },
                isClosingDetected: {
                  type: Type.BOOLEAN,
                  description: "هل اختتمت الطالبة المقابلة بعبارات الشكر والوداع؟",
                },
              },
              required: [
                "reply",
                "coachTip",
                "suggestedFollowUpHint",
                "coveredTopics",
                "isOutOfScope",
                "isClosingDetected",
              ],
            },
          },
        })
      );

      const parsed = parseModelJson(response.text);
      res.json({
        reply: typeof parsed.reply === "string" ? parsed.reply : "",
        coachTip: stage === "practice" && typeof parsed.coachTip === "string" ? parsed.coachTip : "",
        suggestedFollowUpHint:
          stage === "practice" && typeof parsed.suggestedFollowUpHint === "string"
            ? parsed.suggestedFollowUpHint
            : "",
        coveredTopics: Array.isArray(parsed.coveredTopics) ? parsed.coveredTopics : [],
        isOutOfScope: Boolean(parsed.isOutOfScope),
        isClosingDetected: Boolean(parsed.isClosingDetected),
      });
    } catch (err) {
      const { status, message } = getApiErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 2. Arabic Speech-to-Text Transcription (Audio is never stored on disk)
  app.post("/api/speech/transcribe", requireStudioAccess, async (req, res) => {
    try {
      const audioBase64 = typeof req.body?.audioBase64 === "string" ? req.body.audioBase64.trim() : "";
      const mimeType = normalizeMimeType(req.body?.mimeType);

      if (!audioBase64 || !mimeType) {
        res.status(400).json({ error: "بيانات الصوت غير صالحة أو غير مكتملة." });
        return;
      }

      // Limit decoded size to ~8MB
      if (audioBase64.length > 11_000_000) {
        res.status(413).json({ error: "مدة التسجيل طويلة جدًا. يرجى تسجيل سؤال أقصر." });
        return;
      }

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: "gemini-3.5-transcribe",
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType,
                  data: audioBase64,
                },
              },
              {
                text: "انسخ الكلام المنطوق باللغة العربية في هذا التسجيل بدقة تامة وبالحروف العربية فقط، دون أي شروح أو تعليقات أو علامات إضافية. إذا كان التسجيل فارغًا أو لا يحتوي على كلام واضح فأعد نصًا فارغًا تمامًا.",
              },
            ],
          },
        })
      );

      const transcript = (response.text ?? "").trim();
      res.json({ transcript });
    } catch (err) {
      const { status, message } = getApiErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 3. Arabic Text-to-Speech via Gemini TTS (v1beta)
  app.post("/api/speech/synthesize", requireStudioAccess, async (req, res) => {
    try {
      const text = typeof req.body?.text === "string" ? req.body.text.trim().slice(0, 1200) : "";
      if (!text) {
        res.status(400).json({ error: "لا يوجد نص لتحويله إلى صوت." });
        return;
      }

      const response = await withRetry(() =>
        ttsAi.models.generateContent({
          model: "gemini-3.8-flash-lite-tts",
          contents: [
            {
              role: "user",
              parts: [
                {
                  text,
                  speechMetadata: {
                    style:
                      "Clear, polite, warm, articulate young Arabic male speaker in a television studio interview, speaking Modern Standard Arabic naturally at a measured pace",
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: "Puck" },
              },
            },
          },
        })
      );

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        res.status(502).json({ error: "لم يتم توليد المقطع الصوتي. يمكنكِ قراءة النص أو المحاولة مجددًا." });
        return;
      }

      res.json({
        audioBase64: base64Audio,
        mimeType: "audio/wav",
      });
    } catch (err) {
      const { status, message } = getApiErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 4. Authentic Pedagogical Rubric Evaluation (100 points)
  app.post("/api/interview/evaluate", requireStudioAccess, async (req, res) => {
    try {
      const stage = req.body?.stage === "independent" ? "independent" : "practice";
      const history = sanitizeHistory(req.body?.history);
      const studentTurns = history.filter((m) => m.role === "student");

      if (studentTurns.length === 0) {
        res.status(400).json({ error: "لا توجد مشاركات كافية من الطالبة لتقييم المقابلة." });
        return;
      }

      const transcriptText = history
        .map((m, idx) => `${idx + 1}. ${m.role === "student" ? "الطالبة المحاورة" : "الضيف الافتراضي"}: ${m.text}`)
        .join("\n");

      const systemInstruction = `
أنتِ مشرفة تربوية متخصصة في تعليم مهارات التواصل الشفهي وفن المقابلة الحوارية لطالبات الصف الثاني المتوسط في المملكة العربية السعودية.
مهمتكِ تقديم تقييم تربوي صادق ودقيق ومشجّع لأداء الطالبة الحقيقي في مقابلتها مع الضيف الافتراضي (فارس الخليفي).

${APPROVED_FACTS}

معايير التقييم الستة الإلزامية (المجموع الكلي 100 درجة):
1. topicRelevance: مناسبة الأسئلة لموضوع المقابلة (من 0 إلى 20 درجة).
2. questionClarity: وضوح الأسئلة وسلامة صياغتها (من 0 إلى 20 درجة).
3. dialogueFlow: تسلسل الحوار وترابطه (من 0 إلى 20 درجة).
4. arabicLanguage: سلامة اللغة العربية والتعبير (من 0 إلى 15 درجة).
5. guestInteraction: التفاعل مع إجابات الضيف وطرح أسئلة المتابعة (من 0 إلى 15 درجة).
6. etiquette: افتتاح المقابلة وختامها وآداب الحوار (من 0 إلى 10 درجات).

قواعد صارمة للتقييم:
1. قيّمي الأداء الفعلي في النص فقط، ولا تمنحي درجات عشوائية أو مجاملة مفرطة ولا درجات محبطة غير مبررة. إذا كانت المقابلة قصيرة جدًا (مثل سؤال واحد أو اثنين فقط دون افتتاح أو ختام)، فينعكس ذلك بإنصاف ووضوح ولطف في الدرجات المخصصة لكل معيار مع توجيه مشجع.
2. لا تدّعي أبدًا قياس التواصل البصري أو لغة الجسد أو تعابير الوجه أو نبرة الصوت الفيزيائية، واقتصري فقط على ما يظهر فعليًا في النص المنطوق أو المكتوب.
3. استشهدي في studentQuotes بأمثلة حقيقية ومنقولة حرفيًا من كلام الطالبة في السجل أعلاه (من 1 إلى 3 أمثلة حقيقية) مع تعليق تربوي لطيف لكل مثال.
4. اكتبي جميع الملاحظات بأسلوب تربوي داعم ومشجع باللغة العربية الفصحى السليمة المناسبة لطالبة في الصف الثاني المتوسط (مخاطبة للمؤنث: أحسنتِ، يمكنكِ، طورتِ...).
`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: `المرحلة: ${stage === "independent" ? "المرحلة الثالثة: أنا المحاورة (مقابلة مستقلة)" : "المرحلة الثانية: أتدرب على الحوار (مقابلة تدريبية)"}\n\nسجل المقابلة الكامل:\n${transcriptText}`,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                topicRelevance: {
                  type: Type.OBJECT,
                  properties: {
                    score: { type: Type.INTEGER },
                    justification: { type: Type.STRING },
                  },
                  required: ["score", "justification"],
                },
                questionClarity: {
                  type: Type.OBJECT,
                  properties: {
                    score: { type: Type.INTEGER },
                    justification: { type: Type.STRING },
                  },
                  required: ["score", "justification"],
                },
                dialogueFlow: {
                  type: Type.OBJECT,
                  properties: {
                    score: { type: Type.INTEGER },
                    justification: { type: Type.STRING },
                  },
                  required: ["score", "justification"],
                },
                arabicLanguage: {
                  type: Type.OBJECT,
                  properties: {
                    score: { type: Type.INTEGER },
                    justification: { type: Type.STRING },
                  },
                  required: ["score", "justification"],
                },
                guestInteraction: {
                  type: Type.OBJECT,
                  properties: {
                    score: { type: Type.INTEGER },
                    justification: { type: Type.STRING },
                  },
                  required: ["score", "justification"],
                },
                etiquette: {
                  type: Type.OBJECT,
                  properties: {
                    score: { type: Type.INTEGER },
                    justification: { type: Type.STRING },
                  },
                  required: ["score", "justification"],
                },
                strengths: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                improvements: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                studentQuotes: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      quote: { type: Type.STRING },
                      note: { type: Type.STRING },
                    },
                    required: ["quote", "note"],
                  },
                },
                nextInterviewTips: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                coachSummary: { type: Type.STRING },
              },
              required: [
                "topicRelevance",
                "questionClarity",
                "dialogueFlow",
                "arabicLanguage",
                "guestInteraction",
                "etiquette",
                "strengths",
                "improvements",
                "studentQuotes",
                "nextInterviewTips",
                "coachSummary",
              ],
            },
          },
        })
      );

      interface CriterionRaw {
        score?: number;
        justification?: string;
      }
      interface EvaluationRaw {
        topicRelevance?: CriterionRaw;
        questionClarity?: CriterionRaw;
        dialogueFlow?: CriterionRaw;
        arabicLanguage?: CriterionRaw;
        guestInteraction?: CriterionRaw;
        etiquette?: CriterionRaw;
        strengths?: unknown;
        improvements?: unknown;
        studentQuotes?: unknown;
        nextInterviewTips?: unknown;
        coachSummary?: unknown;
      }
      const raw = parseModelJson(response.text) as EvaluationRaw;

      const criteria = [
        {
          id: "topicRelevance",
          title: "مناسبة الأسئلة لموضوع المقابلة",
          score: clampInt(raw.topicRelevance?.score, 0, 20),
          maxScore: 20,
          justification: String(raw.topicRelevance?.justification ?? ""),
        },
        {
          id: "questionClarity",
          title: "وضوح الأسئلة وسلامة صياغتها",
          score: clampInt(raw.questionClarity?.score, 0, 20),
          maxScore: 20,
          justification: String(raw.questionClarity?.justification ?? ""),
        },
        {
          id: "dialogueFlow",
          title: "تسلسل الحوار وترابطه",
          score: clampInt(raw.dialogueFlow?.score, 0, 20),
          maxScore: 20,
          justification: String(raw.dialogueFlow?.justification ?? ""),
        },
        {
          id: "arabicLanguage",
          title: "سلامة اللغة العربية والتعبير",
          score: clampInt(raw.arabicLanguage?.score, 0, 15),
          maxScore: 15,
          justification: String(raw.arabicLanguage?.justification ?? ""),
        },
        {
          id: "guestInteraction",
          title: "التفاعل مع إجابات الضيف",
          score: clampInt(raw.guestInteraction?.score, 0, 15),
          maxScore: 15,
          justification: String(raw.guestInteraction?.justification ?? ""),
        },
        {
          id: "etiquette",
          title: "افتتاح المقابلة وختامها وآداب الحوار",
          score: clampInt(raw.etiquette?.score, 0, 10),
          maxScore: 10,
          justification: String(raw.etiquette?.justification ?? ""),
        },
      ];

      const totalScore = criteria.reduce((sum, item) => sum + item.score, 0);

      res.json({
        totalScore,
        performanceLevel: computePerformanceLevel(totalScore),
        criteria,
        strengths: Array.isArray(raw.strengths) ? raw.strengths.slice(0, 5) : [],
        improvements: Array.isArray(raw.improvements) ? raw.improvements.slice(0, 5) : [],
        studentQuotes: Array.isArray(raw.studentQuotes) ? raw.studentQuotes.slice(0, 4) : [],
        nextInterviewTips: Array.isArray(raw.nextInterviewTips) ? raw.nextInterviewTips.slice(0, 5) : [],
        coachSummary: typeof raw.coachSummary === "string" ? raw.coachSummary : "",
      });
    } catch (err) {
      const { status, message } = getApiErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*splat}", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const { createServer } = await import("vite");
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`استوديو الحوار يعمل على المنفذ ${PORT}`);
  });
}

createApp();
