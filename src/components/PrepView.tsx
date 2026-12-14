import { useState } from "react";
import { ArrowDown, ArrowUp, CheckCircle2, Mic, RotateCcw } from "lucide-react";
import {
  INITIAL_SCRAMBLED_STEP_IDS,
  INTERVIEW_SEQUENCE_STEPS,
  PREP_GUIDELINES,
  STUDIO_ASSETS,
  type InterviewStage,
} from "../data/curriculum";
import { StudioImage } from "./StudioImage";

interface PrepViewProps {
  onStartStudio: (stage: InterviewStage) => void;
}

export function PrepView({ onStartStudio }: PrepViewProps) {
  const [orderedIds, setOrderedIds] = useState<string[]>(INITIAL_SCRAMBLED_STEP_IDS);
  const [checked, setChecked] = useState(false);

  const stepMap = new Map(INTERVIEW_SEQUENCE_STEPS.map((s) => [s.id, s]));

  const moveStep = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= orderedIds.length) return;
    const copy = [...orderedIds];
    [copy[index], copy[nextIndex]] = [copy[nextIndex], copy[index]];
    setOrderedIds(copy);
    setChecked(false);
  };

  const resetActivity = () => {
    setOrderedIds(INITIAL_SCRAMBLED_STEP_IDS);
    setChecked(false);
  };

  const correctCount = orderedIds.reduce((count, id, idx) => {
    const step = stepMap.get(id);
    return step && step.correctOrder === idx + 1 ? count + 1 : count;
  }, 0);

  const isAllCorrect = correctCount === INTERVIEW_SEQUENCE_STEPS.length;

  return (
    <main className="mx-auto max-w-[1280px] px-5 py-12 sm:px-8 lg:py-16">
      {/* Header Banner */}
      <div className="grid gap-8 lg:grid-cols-12 lg:items-center border-b border-[#0B162C]/12 pb-10">
        <div className="lg:col-span-7">
          <p className="text-sm font-semibold text-[#9B7420]">مرحلة الاستعداد للمقابلة</p>
          <h1 className="mt-2 font-display text-3xl font-bold text-[#0B162C] sm:text-4xl">
            استعدي قبل دخول استوديو الحوار
          </h1>
          <p className="mt-3 text-base leading-8 text-[#4A5568]">
            راجعي الإرشادات الأساسية للمحاورة الناجحة، ثم رتّبي مراحل المقابلة بالترتيب المنطقي
            السليم قبل بدء البث التفاعلي مع الضيف الافتراضي.
          </p>
        </div>

        <div className="lg:col-span-5">
          <div className="overflow-hidden rounded-xl border border-[#0B162C]/12 aspect-[16/9]">
            <StudioImage
              src={STUDIO_ASSETS.hostDesk}
              alt="طاولة الإعداد الإعلامي قبل بدء المقابلة"
              fallbackTitle="بطاقة الاستعداد للمقابلة"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Nine Essential Guidelines */}
      <section className="mt-12">
        <h2 className="font-display text-2xl font-bold text-[#0B162C]">
          إرشادات المحاورة قبل بدء اللقاء
        </h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {PREP_GUIDELINES.map((item, idx) => (
            <div
              key={item.title}
              className="rounded-xl border border-[#0B162C]/12 bg-white p-5"
            >
              <p className="font-display text-xs font-bold text-[#9B7420] tabular-nums">
                {String(idx + 1).padStart(2, "0")}.
              </p>
              <h3 className="mt-1.5 font-display text-base font-bold text-[#0B162C]">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-[#4A5568]">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Ordering Activity */}
      <section className="mt-14 rounded-2xl border border-[#0B162C]/15 bg-white p-6 sm:p-9">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#0B162C]/10 pb-6">
          <div>
            <p className="text-xs font-semibold text-[#9B7420]">نشاط تفاعلي سريع</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#0B162C]">
              رتّبي مراحل المقابلة الحوارية
            </h2>
            <p className="mt-1.5 text-sm text-[#4A5568]">
              استخدمي زرّي «أعلى» و«أسفل» لوضع كل مرحلة في مكانها الصحيح من البداية حتى الختام.
            </p>
          </div>
          <button
            type="button"
            onClick={resetActivity}
            className="inline-flex items-center gap-2 self-start rounded-lg border border-[#0B162C]/20 px-4 py-2 text-xs font-semibold text-[#0B162C] hover:bg-[#0B162C]/5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>إعادة الترتيب</span>
          </button>
        </div>

        <ol className="mt-6 space-y-3">
          {orderedIds.map((id, idx) => {
            const step = stepMap.get(id);
            if (!step) return null;
            const isPositionRight = checked && step.correctOrder === idx + 1;
            const isPositionWrong = checked && step.correctOrder !== idx + 1;

            return (
              <li
                key={step.id}
                className={`flex items-center justify-between gap-4 rounded-xl border p-4 transition-colors ${
                  isPositionRight
                    ? "border-[#15803D]/40 bg-[#15803D]/5"
                    : isPositionWrong
                      ? "border-[#B45309]/40 bg-[#B45309]/5"
                      : "border-[#0B162C]/12 bg-[#FAF7F0]/60"
                }`}
              >
                <div className="flex items-start gap-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0B162C] font-display text-sm font-bold text-[#E5C675] tabular-nums">
                    {idx + 1}
                  </span>
                  <div>
                    <p className="font-display text-base font-bold text-[#0B162C]">{step.title}</p>
                    <p className="mt-0.5 text-sm text-[#4A5568]">{step.detail}</p>
                    {checked && (
                      <p
                        className={`mt-1 text-xs font-semibold ${
                          isPositionRight ? "text-[#15803D]" : "text-[#B45309]"
                        }`}
                      >
                        {isPositionRight
                          ? "موقع صحيح — أحسنتِ"
                          : "حاولي نقله ليتناسب مع تسلسل المقابلة"}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    aria-label={`نقل ${step.title} إلى الأعلى`}
                    disabled={idx === 0}
                    onClick={() => moveStep(idx, -1)}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#0B162C]/15 bg-white text-[#0B162C] hover:bg-[#0B162C]/5 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`نقل ${step.title} إلى الأسفل`}
                    disabled={idx === orderedIds.length - 1}
                    onClick={() => moveStep(idx, 1)}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#0B162C]/15 bg-white text-[#0B162C] hover:bg-[#0B162C]/5 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-t border-[#0B162C]/10 pt-6">
          <button
            type="button"
            onClick={() => setChecked(true)}
            className="rounded-lg bg-[#0B162C] px-6 py-3 text-sm font-semibold text-[#FAF7F0] hover:bg-[#132342] cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            تحققي من ترتيبكِ
          </button>

          {checked && (
            <div
              role="status"
              className={`flex items-center gap-2.5 text-sm font-semibold ${
                isAllCorrect ? "text-[#15803D]" : "text-[#9A3412]"
              }`}
            >
              {isAllCorrect && <CheckCircle2 className="h-5 w-5 shrink-0" />}
              <span>
                {isAllCorrect
                  ? "أحسنتِ! رتّبتِ جميع مراحل المقابلة بتسلسل منطقي متقن، وأنتِ مستعدة لدخول الاستوديو."
                  : `وضعتِ ${correctCount} من ${INTERVIEW_SEQUENCE_STEPS.length} مراحل في موضعها الصحيح. جرّبي تعديل المراحل المتبقية.`}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Studio Entry Choice */}
      <section className="mt-10 rounded-2xl bg-[#0B162C] p-7 text-[#FAF7F0] sm:p-9">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <p className="text-xs font-semibold text-[#E5C675]">جاهزة للبث الصوتي؟</p>
            <h2 className="mt-1 font-display text-2xl font-bold">اختاري وضع دخولكِ إلى الاستوديو</h2>
            <p className="mt-2 text-sm leading-7 text-[#FAF7F0]/75">
              يمكنكِ البدء بالمرحلة التدريبية مع تلميحات اختيارية، أو خوض المقابلة المستقلة الكاملة
              مباشرةً للحصول على تقييمكِ التربوي.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onStartStudio("practice")}
              className="inline-flex items-center gap-2 rounded-lg bg-[#C89B3C] px-6 py-3.5 text-sm font-bold text-[#0B162C] hover:bg-[#D9AF52] cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              <Mic className="h-4 w-4" />
              <span>المرحلة ٢: أتدرب على الحوار</span>
            </button>
            <button
              type="button"
              onClick={() => onStartStudio("independent")}
              className="inline-flex items-center gap-2 rounded-lg border border-[#E5C675]/50 px-6 py-3.5 text-sm font-semibold text-[#FAF7F0] hover:bg-[#132342] cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              <span>المرحلة ٣: أنا المحاورة (مستقلة)</span>
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
