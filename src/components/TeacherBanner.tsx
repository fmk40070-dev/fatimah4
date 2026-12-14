import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  BookOpenCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  KeyRound,
  LogOut,
  Mic,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { MODEL_QA_BANK, type InterviewStage } from "../data/curriculum";

interface TeacherBannerProps {
  accessToken: string;
  activeStudentCode: string;
  isTemporaryStudentCode: boolean;
  onStudentCodeUpdated: (nextCode: string, isTemporary: boolean) => void;
  onLaunchUnrestrictedStudio: (stage: InterviewStage, prefillQuestion?: string) => void;
  onSignOut: () => void;
}

type PanelTab = "qa" | "studio" | "code";

export function TeacherBanner({
  accessToken,
  activeStudentCode,
  isTemporaryStudentCode,
  onStudentCodeUpdated,
  onLaunchUnrestrictedStudio,
  onSignOut,
}: TeacherBannerProps) {
  const [panelOpen, setPanelOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<PanelTab>("qa");
  const [newCodeInput, setNewCodeInput] = useState("");
  const [isSavingCode, setIsSavingCode] = useState(false);
  const [codeFeedback, setCodeFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleUpdateStudentCode = async (e: FormEvent) => {
    e.preventDefault();
    if (isSavingCode) return;

    const trimmed = newCodeInput.trim();
    if (!trimmed) {
      setCodeFeedback({
        type: "error",
        text: "يرجى كتابة الرمز المؤقت الجديد للطالبات أولاً.",
      });
      return;
    }

    setIsSavingCode(true);
    setCodeFeedback(null);

    try {
      const res = await fetch("/api/auth/student-code", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ code: trimmed }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setCodeFeedback({
          type: "error",
          text: data.error || "تعذر تحديث رمز دخول الطالبات.",
        });
        return;
      }

      onStudentCodeUpdated(data.activeStudentCode, Boolean(data.isTemporaryStudentCode));
      setNewCodeInput("");
      setCodeFeedback({
        type: "success",
        text: `تم تغيير رمز دخول الطالبات مؤقتًا إلى: ${data.activeStudentCode}`,
      });
    } catch {
      setCodeFeedback({
        type: "error",
        text: "حدث خلل مؤقت أثناء تحديث الرمز. يرجى المحاولة مجددًا.",
      });
    } finally {
      setIsSavingCode(false);
    }
  };

  const handleResetStudentCode = async () => {
    if (isSavingCode) return;
    setIsSavingCode(true);
    setCodeFeedback(null);

    try {
      const res = await fetch("/api/auth/student-code", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ reset: true }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setCodeFeedback({
          type: "error",
          text: data.error || "تعذر استعادة الرمز الافتراضي.",
        });
        return;
      }

      onStudentCodeUpdated(data.activeStudentCode, false);
      setCodeFeedback({
        type: "success",
        text: `تمت استعادة رمز دخول الطالبات الافتراضي (${data.activeStudentCode}).`,
      });
    } catch {
      setCodeFeedback({
        type: "error",
        text: "تعذر استعادة الرمز الافتراضي حاليًا.",
      });
    } finally {
      setIsSavingCode(false);
    }
  };

  return (
    <section
      aria-label="وضع المعلمة ولوحة التحكم السريعة"
      className="border-b border-[#C89B3C]/40 bg-[#10203E] text-[#FAF7F0] print:hidden"
    >
      {/* Top Welcome Bar */}
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-5 py-3 sm:px-8">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-2 font-display text-sm font-bold text-[#E5C675] sm:text-base">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#E5C675]" />
            <span>وضع المعلمة — أ. فاطمة القرني</span>
          </span>
          <span aria-hidden="true" className="hidden sm:inline text-[#FAF7F0]/35">
            ·
          </span>
          <span className="text-xs text-[#FAF7F0]/75 tabular-nums">
            رمز الطالبات الحالي: <strong className="text-[#FAF7F0]">{activeStudentCode}</strong>
            {isTemporaryStudentCode ? " (مؤقت)" : " (افتراضي)"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onLaunchUnrestrictedStudio("practice")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#C89B3C] px-3.5 py-1.5 text-xs font-bold text-[#0B162C] hover:bg-[#D9AF52] cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <Mic className="h-3.5 w-3.5" />
            <span>تجربة المقابلة دون قيود</span>
          </button>

          <button
            type="button"
            onClick={() => setPanelOpen((prev) => !prev)}
            aria-expanded={panelOpen}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C89B3C]/45 bg-[#0B162C]/70 px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F0] hover:bg-[#0B162C] cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <span>لوحة التحكم السريعة</span>
            {panelOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#FAF7F0]/20 px-3 py-1.5 text-xs font-medium text-[#FAF7F0]/80 hover:border-[#FAF7F0]/45 hover:text-[#FAF7F0] cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>تبديل الدخول</span>
          </button>
        </div>
      </div>

      {/* Expandable Teacher Quick Control Panel */}
      {panelOpen && (
        <div className="border-t border-[#1F355E] bg-[#0B162C]/90">
          <div className="mx-auto max-w-[1280px] px-5 py-6 sm:px-8">
            {/* Quick Control Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1F355E] pb-4">
              <div
                role="tablist"
                aria-label="أدوات لوحة التحكم السريعة للمعلمة"
                className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[#10203E] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "qa"}
                  onClick={() => setActiveTab("qa")}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === "qa"
                      ? "bg-[#C89B3C] text-[#0B162C]"
                      : "text-[#FAF7F0]/80 hover:text-[#FAF7F0]"
                  }`}
                >
                  <BookOpenCheck className="h-3.5 w-3.5" />
                  <span>الأسئلة والإجابات النموذجية ({MODEL_QA_BANK.length})</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "studio"}
                  onClick={() => setActiveTab("studio")}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === "studio"
                      ? "bg-[#C89B3C] text-[#0B162C]"
                      : "text-[#FAF7F0]/80 hover:text-[#FAF7F0]"
                  }`}
                >
                  <Mic className="h-3.5 w-3.5" />
                  <span>تجربة المقابلة دون قيود</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "code"}
                  onClick={() => setActiveTab("code")}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === "code"
                      ? "bg-[#C89B3C] text-[#0B162C]"
                      : "text-[#FAF7F0]/80 hover:text-[#FAF7F0]"
                  }`}
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  <span>تغيير رمز دخول الطالبات مؤقتاً</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setPanelOpen(false)}
                className="text-xs text-[#FAF7F0]/60 hover:text-[#FAF7F0] cursor-pointer"
              >
                إخفاء اللوحة
              </button>
            </div>

            {/* Tab 1: Direct Preview of All Model Questions & Answers */}
            {activeTab === "qa" && (
              <div className="mt-5">
                <p className="text-xs leading-6 text-[#FAF7F0]/75">
                  معاينة فورية لجميع محاور المقابلة والأسئلة النموذجية والإجابات المعتمدة وفق النص
                  المدرسي، مع إمكانية اختبار أي سؤال مباشرة داخل الاستوديو.
                </p>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {MODEL_QA_BANK.map((item) => (
                    <article
                      key={item.id}
                      className="flex flex-col justify-between rounded-xl border border-[#1F355E] bg-[#10203E] p-4"
                    >
                      <div>
                        <p className="text-xs font-semibold text-[#E5C675]">{item.milestone}</p>
                        <p className="mt-2 text-sm font-semibold leading-7 text-[#FAF7F0]">
                          السؤال النموذجي: «{item.question}»
                        </p>
                        <p className="mt-2.5 border-t border-[#1F355E] pt-2.5 text-xs leading-6 text-[#FAF7F0]/82">
                          <span className="font-semibold text-[#93C5FD]">الإجابة النموذجية: </span>
                          {item.modelAnswer}
                        </p>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#1F355E]/70 pt-3">
                        <span className="text-[11px] text-[#FAF7F0]/60">{item.skillFocus}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setPanelOpen(false);
                            onLaunchUnrestrictedStudio("practice", item.question);
                          }}
                          className="text-xs font-semibold text-[#E5C675] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                        >
                          تجربة السؤال في الاستوديو
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* Tab 2: Unrestricted Interview Experience */}
            {activeTab === "studio" && (
              <div className="mt-5 grid gap-5 lg:grid-cols-2">
                <div className="rounded-xl border border-[#1F355E] bg-[#10203E] p-5">
                  <p className="text-xs font-semibold text-[#E5C675]">معاينة المرحلة التدريبية</p>
                  <h3 className="mt-1 font-display text-lg font-bold text-[#FAF7F0]">
                    تجربة الاستوديو بوضع التدريب والتلميحات
                  </h3>
                  <p className="mt-2 text-xs leading-6 text-[#FAF7F0]/75">
                    دخول فوري إلى الاستوديو مع حرية التبديل بين المراحل وإدراج الأسئلة النموذجية
                    بنقرة واحدة لاختبار ردود الضيف الافتراضي والصوت العربي والتقييم.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setPanelOpen(false);
                      onLaunchUnrestrictedStudio("practice");
                    }}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#C89B3C] px-5 py-2.5 text-xs font-bold text-[#0B162C] hover:bg-[#D9AF52] cursor-pointer transition-colors"
                  >
                    <Mic className="h-4 w-4" />
                    <span>فتح الاستوديو — وضع التدريب</span>
                  </button>
                </div>

                <div className="rounded-xl border border-[#1F355E] bg-[#10203E] p-5">
                  <p className="text-xs font-semibold text-[#E5C675]">معاينة المرحلة المستقلة</p>
                  <h3 className="mt-1 font-display text-lg font-bold text-[#FAF7F0]">
                    تجربة المقابلة المستقلة وتقرير التقييم
                  </h3>
                  <p className="mt-2 text-xs leading-6 text-[#FAF7F0]/75">
                    اختبري تجربة «أنا المحاورة» دون قيود مع إمكانية فتح بنك الأسئلة السريع في أي
                    لحظة ومراجعة دقة التقييم التربوي من ١٠٠ درجة.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setPanelOpen(false);
                      onLaunchUnrestrictedStudio("independent");
                    }}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#C89B3C]/60 bg-[#0B162C] px-5 py-2.5 text-xs font-bold text-[#E5C675] hover:bg-[#132342] cursor-pointer transition-colors"
                  >
                    <Mic className="h-4 w-4" />
                    <span>فتح الاستوديو — المرحلة المستقلة</span>
                  </button>
                </div>
              </div>
            )}

            {/* Tab 3: Temporary Student Access Code Control */}
            {activeTab === "code" && (
              <div className="mt-5 max-w-2xl rounded-xl border border-[#1F355E] bg-[#10203E] p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#FAF7F0]">
                      تغيير رمز دخول الطالبات مؤقتاً أثناء الجلسة
                    </h3>
                    <p className="mt-1 text-xs leading-6 text-[#FAF7F0]/75">
                      يمكنكِ تعيين رمز دخول مؤقت للطالبات طوال هذه الحصة الدراسية دون التأثير على
                      رمز دخول المعلمة.
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#C89B3C]/35 bg-[#0B162C] px-4 py-2 text-center">
                    <p className="text-[11px] text-[#FAF7F0]/60">الرمز الفعّال الآن</p>
                    <p className="font-display text-lg font-extrabold text-[#E5C675] tabular-nums">
                      {activeStudentCode}
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={handleUpdateStudentCode}
                  className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end"
                >
                  <div className="flex-1">
                    <label
                      htmlFor="temp-student-code"
                      className="mb-1.5 block text-xs font-semibold text-[#E5C675]"
                    >
                      رمز دخول الطالبات المؤقت الجديد (٤ إلى ١٢ رقمًا أو حرفًا)
                    </label>
                    <input
                      id="temp-student-code"
                      type="text"
                      inputMode="numeric"
                      dir="ltr"
                      value={newCodeInput}
                      onChange={(e) => setNewCodeInput(e.target.value)}
                      placeholder="مثال: 3030"
                      className="w-full rounded-lg border border-[#1F355E] bg-[#0B162C] px-4 py-2.5 text-center font-display text-base font-bold tracking-[0.15em] text-[#FAF7F0] tabular-nums placeholder:tracking-normal placeholder:text-[#FAF7F0]/35 focus:border-[#C89B3C] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSavingCode}
                    className="rounded-lg bg-[#C89B3C] px-5 py-2.5 text-xs font-bold text-[#0B162C] hover:bg-[#D9AF52] disabled:opacity-50 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                  >
                    {isSavingCode ? "جارٍ التحديث..." : "تغيير رمز الطالبات مؤقتاً"}
                  </button>

                  {isTemporaryStudentCode && (
                    <button
                      type="button"
                      disabled={isSavingCode}
                      onClick={handleResetStudentCode}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#FAF7F0]/25 px-4 py-2.5 text-xs font-semibold text-[#FAF7F0] hover:bg-[#0B162C] disabled:opacity-50 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>استعادة الافتراضي</span>
                    </button>
                  )}
                </form>

                {codeFeedback && (
                  <div
                    role="status"
                    className={`mt-4 flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-semibold ${
                      codeFeedback.type === "success"
                        ? "border-[#22C55E]/40 bg-[#14532D]/35 text-[#BBF7D0]"
                        : "border-[#EF4444]/50 bg-[#991B1B]/35 text-[#FCA5A5]"
                    }`}
                  >
                    {codeFeedback.type === "success" ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0" />
                    )}
                    <span>{codeFeedback.text}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
