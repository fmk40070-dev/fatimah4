import { useState } from "react";
import { Award, ChevronDown, ChevronUp, Mic, Printer, RotateCcw } from "lucide-react";
import type { EvaluationReport, InterviewStage } from "../data/curriculum";

interface ReportViewProps {
  report: EvaluationReport;
  onRetryStudio: (stage: InterviewStage) => void;
  onOpenTeacher: () => void;
}

export function ReportView({ report, onRetryStudio, onOpenTeacher }: ReportViewProps) {
  const [showTranscript, setShowTranscript] = useState(false);

  const formattedDate = (() => {
    try {
      return new Date(report.createdAt).toLocaleString("ar-SA", {
        dateStyle: "medium",
        timeStyle: "short",
      });
    } catch {
      return "";
    }
  })();

  return (
    <main className="mx-auto max-w-[1140px] px-5 py-10 sm:px-8 lg:py-14">
      {/* Score Summary Banner */}
      <section className="rounded-2xl bg-[#0B162C] p-7 text-[#FAF7F0] sm:p-10">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#E5C675]">
              التقرير التربوي للأداء · {report.studentLabel}
              {formattedDate ? ` · ${formattedDate}` : ""}
            </p>
            <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">
              {report.performanceLevel}
            </h1>
            <p className="mt-4 text-base leading-8 text-[#FAF7F0]/85">{report.coachSummary}</p>
            <p className="mt-4 text-xs leading-6 text-[#FAF7F0]/60">
              يعتمد هذا التقييم حصريًا على تحليل نص المقابلة الحوارية الفعلي وصياغة الأسئلة وتسلسلها
              وترابطها، ولا يقيس لغة الجسد أو التواصل البصري.
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-center justify-center rounded-2xl border border-[#C89B3C]/45 bg-[#10203E] px-10 py-7 text-center">
            <Award className="h-7 w-7 text-[#E5C675]" />
            <p className="mt-2 text-xs text-[#FAF7F0]/70">الدرجة النهائية</p>
            <p className="mt-1 font-display text-5xl font-extrabold text-[#E5C675] tabular-nums">
              {report.totalScore}
              <span className="text-xl font-semibold text-[#FAF7F0]/65"> / 100</span>
            </p>
            <p className="mt-2 text-xs text-[#FAF7F0]/65 tabular-nums">
              عدد مشاركات المحاورة: {report.turnsCount}
            </p>
          </div>
        </div>
      </section>

      {/* Six Evaluation Criteria Matrix */}
      <section className="mt-10 rounded-2xl border border-[#0B162C]/12 bg-white p-6 sm:p-9">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#0B162C]/10 pb-5">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0B162C]">
              تفصيل الدرجات وفق المعايير الستة
            </h2>
            <p className="mt-1 text-sm text-[#4A5568]">
              توزيع تقييم المقابلة الحوارية من ١٠٠ درجة
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg border border-[#0B162C]/20 px-4 py-2 text-xs font-semibold text-[#0B162C] hover:bg-[#0B162C]/5 cursor-pointer transition-colors whitespace-nowrap shrink-0 print:hidden"
          >
            <Printer className="h-4 w-4" />
            <span>طباعة التقرير</span>
          </button>
        </div>

        <div className="mt-6 space-y-6">
          {report.criteria.map((item) => {
            const pct = Math.round((item.score / item.maxScore) * 100);
            return (
              <div
                key={item.id}
                className="border-b border-[#0B162C]/8 pb-5 last:border-b-0 last:pb-0"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-[#0B162C]">{item.title}</h3>
                  <span className="font-display text-base font-bold text-[#9B7420] tabular-nums">
                    {item.score} / {item.maxScore}
                  </span>
                </div>
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#0B162C]/8">
                  <div
                    className="h-full rounded-full bg-[#0B162C]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="mt-2.5 text-sm leading-7 text-[#4A5568]">{item.justification}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Strengths & Improvements Grid */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#0B162C]/12 bg-white p-6 sm:p-8">
          <p className="text-xs font-semibold text-[#15803D]">جوانب التميز</p>
          <h2 className="mt-1 font-display text-xl font-bold text-[#0B162C]">أبرز نقاط القوة</h2>
          <ul className="mt-5 space-y-3.5">
            {report.strengths.map((point, idx) => (
              <li key={idx} className="flex items-start gap-3 text-sm leading-7 text-[#0E1B33]">
                <span className="font-display text-xs font-bold text-[#15803D] tabular-nums mt-1">
                  {idx + 1}.
                </span>
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-[#0B162C]/12 bg-white p-6 sm:p-8">
          <p className="text-xs font-semibold text-[#9B7420]">فرص النمو</p>
          <h2 className="mt-1 font-display text-xl font-bold text-[#0B162C]">
            الجوانب التي تحتاج إلى تطوير
          </h2>
          <ul className="mt-5 space-y-3.5">
            {report.improvements.map((point, idx) => (
              <li key={idx} className="flex items-start gap-3 text-sm leading-7 text-[#0E1B33]">
                <span className="font-display text-xs font-bold text-[#9B7420] tabular-nums mt-1">
                  {idx + 1}.
                </span>
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Real Student Quotes Evidence */}
      {report.studentQuotes.length > 0 && (
        <section className="mt-8 rounded-2xl border border-[#C89B3C]/35 bg-[#FAF7F0] p-6 sm:p-8">
          <p className="text-xs font-semibold text-[#9B7420]">شواهد حقيقية من أدائكِ</p>
          <h2 className="mt-1 font-display text-xl font-bold text-[#0B162C]">
            أمثلة واقعية من كلامكِ في المقابلة
          </h2>
          <div className="mt-5 space-y-4">
            {report.studentQuotes.map((item, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[#0B162C]/10 bg-white p-5"
              >
                <p className="text-base font-semibold leading-8 text-[#0B162C]">«{item.quote}»</p>
                <p className="mt-2 text-sm leading-7 text-[#4A5568]">{item.note}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Actionable Suggestions for Next Interview */}
      <section className="mt-8 rounded-2xl border border-[#0B162C]/12 bg-white p-6 sm:p-8">
        <p className="text-xs font-semibold text-[#9B7420]">خطوتكِ القادمة</p>
        <h2 className="mt-1 font-display text-xl font-bold text-[#0B162C]">
          اقتراحات لتحسين المقابلة القادمة
        </h2>
        <ol className="mt-5 space-y-3">
          {report.nextInterviewTips.map((tip, idx) => (
            <li key={idx} className="flex items-start gap-3 text-sm leading-7 text-[#0E1B33]">
              <span className="font-display text-xs font-bold text-[#9B7420] tabular-nums mt-1">
                {idx + 1}.
              </span>
              <span>{tip}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* Collapsible Full Interview Transcript */}
      <section className="mt-8 rounded-2xl border border-[#0B162C]/12 bg-white p-6">
        <button
          type="button"
          onClick={() => setShowTranscript((prev) => !prev)}
          className="flex w-full items-center justify-between gap-4 text-right cursor-pointer"
        >
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B162C]">
              نص المقابلة الكامل للمراجعة
            </h2>
            <p className="text-xs text-[#4A5568]">
              عرض أو إخفاء سجل الحوار الذي تم بينكِ وبين الضيف الافتراضي
            </p>
          </div>
          {showTranscript ? (
            <ChevronUp className="h-5 w-5 text-[#0B162C]" />
          ) : (
            <ChevronDown className="h-5 w-5 text-[#0B162C]" />
          )}
        </button>

        {showTranscript && (
          <div className="mt-5 space-y-3 border-t border-[#0B162C]/10 pt-5">
            {report.transcript.map((entry, idx) => (
              <div
                key={idx}
                className={`rounded-xl border p-4 text-sm leading-7 ${
                  entry.role === "student"
                    ? "border-[#C89B3C]/35 bg-[#FAF7F0]"
                    : "border-[#0B162C]/10 bg-white"
                }`}
              >
                <p className="text-xs font-semibold text-[#9B7420]">
                  {entry.role === "student" ? "الطالبة المحاورة" : "الضيف الافتراضي (فارس الخليفي)"}
                </p>
                <p className="mt-1 text-[#0B162C]">{entry.text}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Next Actions */}
      <div className="mt-9 flex flex-wrap items-center gap-4 print:hidden">
        <button
          type="button"
          onClick={() => onRetryStudio("independent")}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0B162C] px-6 py-3.5 text-sm font-semibold text-[#FAF7F0] hover:bg-[#132342] cursor-pointer transition-colors whitespace-nowrap shrink-0"
        >
          <Mic className="h-4 w-4 text-[#E5C675]" />
          <span>خوض مقابلة مستقلة جديدة</span>
        </button>

        <button
          type="button"
          onClick={() => onRetryStudio("practice")}
          className="inline-flex items-center gap-2 rounded-lg border border-[#0B162C]/20 bg-white px-6 py-3.5 text-sm font-semibold text-[#0B162C] hover:bg-[#0B162C]/5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-4 w-4" />
          <span>العودة إلى مرحلة التدريب</span>
        </button>

        <button
          type="button"
          onClick={onOpenTeacher}
          className="rounded-lg border border-[#0B162C]/20 bg-white px-5 py-3.5 text-sm font-semibold text-[#0B162C] hover:bg-[#0B162C]/5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
        >
          الانتقال إلى لوحة المعلمة
        </button>
      </div>
    </main>
  );
}
