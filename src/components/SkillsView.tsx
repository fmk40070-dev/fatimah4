import { useState } from "react";
import { ArrowLeft, CheckCircle2, Mic } from "lucide-react";
import { STAGE_ONE_LESSONS, type AppView, type InterviewStage } from "../data/curriculum";

interface SkillsViewProps {
  onNavigate: (view: AppView) => void;
  onStartStudio: (stage: InterviewStage) => void;
}

export function SkillsView({ onNavigate, onStartStudio }: SkillsViewProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [completedLessons, setCompletedLessons] = useState<number[]>([]);

  const currentLesson = STAGE_ONE_LESSONS[selectedIndex];
  const isCurrentDone = completedLessons.includes(selectedIndex);

  const markCompleteAndNext = () => {
    if (!completedLessons.includes(selectedIndex)) {
      setCompletedLessons((prev) => [...prev, selectedIndex]);
    }
    if (selectedIndex < STAGE_ONE_LESSONS.length - 1) {
      setSelectedIndex((prev) => prev + 1);
    }
  };

  return (
    <main className="mx-auto max-w-[1280px] px-5 py-12 sm:px-8 lg:py-16">
      <div className="flex flex-col gap-4 border-b border-[#0B162C]/12 pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-[#9B7420]">المرحلة الأولى · أتعرّف فن المقابلة</p>
          <h1 className="mt-2 font-display text-3xl font-bold text-[#0B162C] sm:text-4xl">
            مهارات إدارة المقابلة الحوارية
          </h1>
          <p className="mt-3 text-base leading-7 text-[#4A5568]">
            تعرّفي على الخطوات الخمس التي تصنع محاورة واثقة ومقنعة قبل جلوسكِ أمام الميكروفون في
            استوديو الحوار.
          </p>
        </div>

        <div className="flex items-center gap-3 text-sm text-[#4A5568] tabular-nums">
          <span>
            أتممتِ {completedLessons.length} من {STAGE_ONE_LESSONS.length} مهارات
          </span>
        </div>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-12">
        {/* Sidebar Lesson Selector */}
        <aside className="lg:col-span-4 space-y-2">
          {STAGE_ONE_LESSONS.map((lesson, idx) => {
            const active = idx === selectedIndex;
            const done = completedLessons.includes(idx);
            return (
              <button
                key={lesson.number}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                className={`w-full rounded-xl border p-4 text-right transition-all duration-150 cursor-pointer flex items-start justify-between gap-3 ${
                  active
                    ? "border-[#0B162C] bg-[#0B162C] text-[#FAF7F0]"
                    : "border-[#0B162C]/12 bg-white text-[#0B162C] hover:border-[#C89B3C]/60"
                }`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`font-display text-sm font-bold tabular-nums mt-0.5 ${
                      active ? "text-[#E5C675]" : "text-[#9B7420]"
                    }`}
                  >
                    {lesson.number}
                  </span>
                  <div>
                    <p className="font-display text-base font-bold leading-snug">{lesson.title}</p>
                    <p
                      className={`mt-1 text-xs leading-5 ${
                        active ? "text-[#FAF7F0]/75" : "text-[#4A5568]"
                      }`}
                    >
                      {done ? "تمت مراجعتها" : "مهارة أساسية"}
                    </p>
                  </div>
                </div>
                {done && (
                  <CheckCircle2
                    className={`h-5 w-5 shrink-0 ${active ? "text-[#E5C675]" : "text-[#15803D]"}`}
                  />
                )}
              </button>
            );
          })}
        </aside>

        {/* Active Lesson Study Area */}
        <section className="lg:col-span-8">
          <div className="rounded-2xl border border-[#0B162C]/12 bg-white p-7 sm:p-10">
            <p className="text-sm font-semibold text-[#9B7420] tabular-nums">
              المهارة {currentLesson.number} من ٠٥
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-[#0B162C] sm:text-3xl">
              {currentLesson.title}
            </h2>
            <p className="mt-3 text-base leading-8 text-[#4A5568]">{currentLesson.summary}</p>

            <div className="mt-8 border-t border-[#0B162C]/10 pt-7">
              <h3 className="font-display text-lg font-bold text-[#0B162C]">
                كيف تطبقينها في الاستوديو؟
              </h3>
              <ul className="mt-4 space-y-3.5">
                {currentLesson.guidance.map((tip, idx) => (
                  <li key={tip} className="flex items-start gap-3 text-base leading-7 text-[#0E1B33]">
                    <span className="font-display text-sm font-bold text-[#9B7420] tabular-nums mt-1">
                      {idx + 1}.
                    </span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 rounded-xl bg-[#FAF7F0] border border-[#C89B3C]/35 p-6">
              <p className="text-xs font-semibold text-[#9B7420]">مثال استرشادي للصياغة الفصيحة</p>
              <p className="mt-2.5 text-base font-medium leading-8 text-[#0B162C]">
                {currentLesson.example}
              </p>
              <p className="mt-3 text-xs text-[#4A5568]">
                ملاحظة: هذا المثال للاستئناس فقط؛ صوغي أسئلتكِ وعباراتكِ بأسلوبكِ الخاص داخل الاستوديو.
              </p>
            </div>

            <div className="mt-9 flex flex-wrap items-center justify-between gap-4 border-t border-[#0B162C]/10 pt-6">
              <button
                type="button"
                onClick={markCompleteAndNext}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0B162C] px-6 py-3 text-sm font-semibold text-[#FAF7F0] hover:bg-[#132342] cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <span>
                  {selectedIndex < STAGE_ONE_LESSONS.length - 1
                    ? isCurrentDone
                      ? "الانتقال إلى المهارة التالية"
                      : "أتممتُ هذه المهارة · التالية"
                    : "أتممتُ جميع المهارات"}
                </span>
                <ArrowLeft className="h-4 w-4" />
              </button>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate("prep")}
                  className="rounded-lg border border-[#0B162C]/20 px-5 py-3 text-sm font-semibold text-[#0B162C] hover:bg-[#0B162C]/5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                >
                  انتقلي لمرحلة الاستعداد
                </button>
                <button
                  type="button"
                  onClick={() => onStartStudio("practice")}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#C89B3C] px-5 py-3 text-sm font-bold text-[#0B162C] hover:bg-[#D9AF52] cursor-pointer transition-colors whitespace-nowrap shrink-0"
                >
                  <Mic className="h-4 w-4" />
                  <span>ادخلي الاستوديو الآن</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
