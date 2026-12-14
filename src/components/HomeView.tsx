import { ArrowLeft, BookOpen, ClipboardCheck, Mic } from "lucide-react";
import {
  APPROVED_TEXT_POINTS,
  STUDIO_ASSETS,
  type AppView,
  type InterviewStage,
} from "../data/curriculum";
import { StudioImage } from "./StudioImage";

interface HomeViewProps {
  onNavigate: (view: AppView) => void;
  onStartStudio: (stage: InterviewStage) => void;
}

export function HomeView({ onNavigate, onStartStudio }: HomeViewProps) {
  return (
    <main className="min-h-screen">
      {/* Broadcast Hero Section */}
      <section className="relative overflow-hidden bg-[#0B162C] text-[#FAF7F0]">
        <div className="absolute inset-0">
          <StudioImage
            src={STUDIO_ASSETS.heroStage}
            alt="مشهد استوديو الحوار التلفزيوني بطاولة المقابلة والميكروفونات وإضاءة الاستوديو الاحترافية"
            fallbackTitle="استوديو الحوار التلفزيوني"
            className="h-full w-full object-cover opacity-55"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-l from-[#0B162C] via-[#0B162C]/88 to-[#0B162C]/50"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#0B162C] via-transparent to-[#0B162C]/40"
          />
        </div>

        <div className="relative mx-auto max-w-[1280px] px-5 py-16 sm:px-8 lg:py-24">
          <div className="grid items-stretch gap-12 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-7">
              <p className="mb-3 text-sm font-medium text-[#E5C675]">
                الصف الثاني المتوسط · التواصل الشفهي · محاكاة حوارية صوتية
              </p>

              <h1 className="font-display text-4xl font-extrabold leading-tight text-[#FAF7F0] sm:text-5xl lg:text-[3.5rem]">
                استوديو الحوار
              </h1>

              <p className="mt-2 font-display text-xl font-semibold text-[#E5C675] sm:text-2xl">
                مقابلة مع المخترع الصغير فارس الخليفي
              </p>

              <p className="mt-5 max-w-xl text-lg font-medium leading-relaxed text-[#FAF7F0]/90">
                «حاوري، استمعي، ناقشي، وأتقني فن التواصل»
              </p>

              <p className="mt-4 max-w-2xl text-base leading-8 text-[#FAF7F0]/75">
                ادخلي تجربة إعلامية متكاملة تجلسين فيها على مقعد المحاورة، تديرين الحوار بصوتكِ،
                وتستمعين إلى إجابات ضيف افتراضي يمثل المخترع الصغير فارس الخليفي وفق النص المدرسي
                المعتمد، ثم تحصلين على تقرير تربوي دقيق يبرز تميزكِ ويطور مهاراتكِ.
              </p>

              {/* Primary and Secondary Action Controls */}
              <div className="mt-9 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onStartStudio("practice")}
                  className="inline-flex items-center gap-2.5 rounded-lg bg-[#C89B3C] px-7 py-3.5 text-base font-bold text-[#0B162C] cursor-pointer transition-all duration-150 hover:bg-[#D9AF52] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5C675]"
                >
                  <Mic className="h-5 w-5" />
                  <span>ادخلي الاستوديو</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate("skills")}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#FAF7F0]/30 bg-[#0B162C]/50 px-5 py-3.5 text-sm font-semibold text-[#FAF7F0] cursor-pointer transition-colors duration-150 hover:border-[#E5C675]/70 hover:bg-[#132342] whitespace-nowrap shrink-0"
                >
                  <BookOpen className="h-4 w-4 text-[#E5C675]" />
                  <span>تعرفي على مهارات المقابلة</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate("prep")}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#FAF7F0]/30 bg-[#0B162C]/50 px-5 py-3.5 text-sm font-semibold text-[#FAF7F0] cursor-pointer transition-colors duration-150 hover:border-[#E5C675]/70 hover:bg-[#132342] whitespace-nowrap shrink-0"
                >
                  <ClipboardCheck className="h-4 w-4 text-[#E5C675]" />
                  <span>استعدي للمقابلة</span>
                </button>
              </div>

              <p className="mt-7 max-w-2xl border-t border-[#FAF7F0]/15 pt-4 text-xs leading-6 text-[#FAF7F0]/65">
                تنويه تربوي: شخصية الضيف «فارس الخليفي» في هذا التطبيق هي محاكاة افتراضية تعليمية
                مبنية حصريًا على المعلومات الواردة في النص المدرسي، وليست الشخصية الحقيقية، ولا تُحفظ
                تسجيلاتكِ الصوتية افتراضيًا.
              </p>
            </div>

            {/* Studio Guest Preview Frame */}
            <div className="lg:col-span-5 flex flex-col justify-center">
              <div className="overflow-hidden rounded-2xl border border-[#C89B3C]/30 bg-[#10203E]/90 shadow-2xl">
                <div className="aspect-[4/3] w-full overflow-hidden">
                  <StudioImage
                    src={STUDIO_ASSETS.virtualGuest}
                    alt="شخصية افتراضية تعليمية تمثل المخترع الصغير فارس الخليفي داخل استوديو الحوار"
                    fallbackTitle="الضيف الافتراضي: فارس الخليفي"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-6">
                  <p className="text-xs font-medium text-[#E5C675]">
                    ضيف الاستوديو الافتراضي · محاكاة تعليمية
                  </p>
                  <h2 className="mt-1 font-display text-xl font-bold text-[#FAF7F0]">
                    فارس الخليفي — المخترع الصغير
                  </h2>
                  <p className="mt-2 text-sm leading-7 text-[#FAF7F0]/75">
                    يستقبلكِ داخل الاستوديو ويتفاعل صوتيًا مع أسئلتكِ ومتابعاتكِ باللغة العربية
                    الفصحى في حدود المعلومات المعتمدة من النص الدراسي فقط.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Progressive Training Stages Section */}
      <section className="mx-auto max-w-[1280px] px-5 py-16 sm:px-8 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-[#9B7420]">رحلة التدريب المتدرج</p>
          <h2 className="mt-2 font-display text-3xl font-bold text-[#0B162C]">
            ثلاث مراحل لإتقان فن المقابلة الحوارية
          </h2>
          <p className="mt-3 text-base leading-7 text-[#4A5568]">
            ابدئي بالتعرّف على أسس الحوار، ثم تدرّبي بمساعدة الموجه التربوي، وبعدها خوضي المقابلة
            الكاملة باستقلالية تامة.
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {/* Stage 1 */}
          <article className="flex flex-col justify-between rounded-xl border border-[#0B162C]/12 bg-white p-7 transition-colors hover:border-[#C89B3C]/60">
            <div>
              <p className="text-xs font-semibold text-[#9B7420] tabular-nums">المرحلة الأولى</p>
              <h3 className="mt-2 font-display text-xl font-bold text-[#0B162C]">
                أتعرّف فن المقابلة
              </h3>
              <p className="mt-3 text-sm leading-7 text-[#4A5568]">
                دليل تفاعلي يوضح كيفية افتتاح اللقاء، وتقديم الضيف، وصياغة أسئلة واضحة ومرتبة،
                واستخدام عبارات الانتقال والشكر بأسلوب فصيح.
              </p>
            </div>
            <div className="mt-7 pt-4 border-t border-[#0B162C]/8">
              <button
                type="button"
                onClick={() => onNavigate("skills")}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B162C] hover:text-[#9B7420] cursor-pointer transition-colors"
              >
                <span>تصفّحي مهارات المقابلة</span>
                <ArrowLeft className="h-4 w-4" />
              </button>
            </div>
          </article>

          {/* Stage 2 */}
          <article className="flex flex-col justify-between rounded-xl border border-[#0B162C]/12 bg-white p-7 transition-colors hover:border-[#C89B3C]/60">
            <div>
              <p className="text-xs font-semibold text-[#9B7420] tabular-nums">المرحلة الثانية</p>
              <h3 className="mt-2 font-display text-xl font-bold text-[#0B162C]">
                أتدرب على الحوار
              </h3>
              <p className="mt-3 text-sm leading-7 text-[#4A5568]">
                مقابلة صوتية تدريبية داخل الاستوديو تتيح لكِ قيادة الحوار بحرية مع إمكانية الحصول
                على تلميحات لطيفة وملاحظات فورية مشجعة عند الحاجة.
              </p>
            </div>
            <div className="mt-7 pt-4 border-t border-[#0B162C]/8">
              <button
                type="button"
                onClick={() => onStartStudio("practice")}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B162C] hover:text-[#9B7420] cursor-pointer transition-colors"
              >
                <span>ابدئي المقابلة التدريبية</span>
                <ArrowLeft className="h-4 w-4" />
              </button>
            </div>
          </article>

          {/* Stage 3 */}
          <article className="flex flex-col justify-between rounded-xl border border-[#C89B3C]/50 bg-[#0B162C] p-7 text-[#FAF7F0]">
            <div>
              <p className="text-xs font-semibold text-[#E5C675] tabular-nums">المرحلة الثالثة</p>
              <h3 className="mt-2 font-display text-xl font-bold text-[#FAF7F0]">
                أنا المحاورة
              </h3>
              <p className="mt-3 text-sm leading-7 text-[#FAF7F0]/78">
                مقابلة حوارية مستقلة كاملة تديرينها بنفسكِ دون تلميحات أو تدخل من النظام، وتنتهي
                بتقييم تربوي حقيقي من ١٠٠ درجة وفق ستة معايير دقيقة.
              </p>
            </div>
            <div className="mt-7 pt-4 border-t border-[#FAF7F0]/15">
              <button
                type="button"
                onClick={() => onStartStudio("independent")}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#E5C675] hover:text-[#FAF7F0] cursor-pointer transition-colors"
              >
                <span>خوضي المقابلة المستقلة</span>
                <ArrowLeft className="h-4 w-4" />
              </button>
            </div>
          </article>
        </div>
      </section>

      {/* Approved Curriculum Facts & Studio Roles */}
      <section className="border-t border-[#0B162C]/10 bg-[#F3EEE2]/70">
        <div className="mx-auto max-w-[1280px] px-5 py-16 sm:px-8 lg:py-20">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-6">
              <p className="text-sm font-semibold text-[#9B7420]">المحتوى التعليمي المعتمد</p>
              <h2 className="mt-2 font-display text-2xl font-bold text-[#0B162C] sm:text-3xl">
                ماذا نعرف عن المخترع الصغير فارس الخليفي؟
              </h2>
              <p className="mt-3 text-base leading-7 text-[#4A5568]">
                تلتزم المقابلة التفاعلية بالمعلومات الموثقة في النص المدرسي المقرر فقط، حفاظًا على
                الأمانة العلمية، وإذا طُرح سؤال خارج النص يعتذر الضيف بلباقة ويوضح ذلك.
              </p>

              <ol className="mt-7 space-y-4">
                {APPROVED_TEXT_POINTS.map((point, index) => (
                  <li
                    key={point}
                    className="flex items-start gap-4 border-b border-[#0B162C]/10 pb-4 last:border-b-0 last:pb-0"
                  >
                    <span className="font-display text-base font-bold text-[#9B7420] tabular-nums shrink-0">
                      {String(index + 1).padStart(2, "0")}.
                    </span>
                    <span className="text-base leading-7 text-[#0B162C]">{point}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-[#0B162C]/12 bg-white">
                <div className="aspect-[16/9] w-full overflow-hidden">
                  <StudioImage
                    src={STUDIO_ASSETS.hostDesk}
                    alt="طاولة المحاورة وميكروفون البث ودفتر الإعداد داخل استوديو الحوار"
                    fallbackTitle="مقعد الطالبة المحاورة"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-7">
                  <p className="text-xs font-semibold text-[#9B7420]">دوركِ داخل الاستوديو</p>
                  <h3 className="mt-1 font-display text-xl font-bold text-[#0B162C]">
                    أنتِ قائدة الحوار وصاحبة الأسئلة
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-[#4A5568]">
                    لا يُفرض عليكِ نص محفوظ تقرئينه؛ بل تفتتحين المقابلة، وتُعرّفين بالضيف، وتطرحين
                    أسئلتكِ بأسلوبكِ الخاص، وتنصتين للإجابات لتبني عليها أسئلة متابعة ذكية حتى ختام
                    اللقاء.
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => onNavigate("prep")}
                      className="rounded-lg bg-[#0B162C] px-5 py-2.5 text-sm font-semibold text-[#FAF7F0] hover:bg-[#132342] cursor-pointer transition-colors whitespace-nowrap shrink-0"
                    >
                      استعدي بنشاط الترتيب أولاً
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate("teacher")}
                      className="rounded-lg border border-[#0B162C]/20 px-5 py-2.5 text-sm font-semibold text-[#0B162C] hover:bg-[#0B162C]/5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                    >
                      دليل المعلمة ومعايير التقييم
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
