import { useState } from "react";
import { Eye, ShieldCheck, Trash2 } from "lucide-react";
import {
  APPROVED_TEXT_POINTS,
  EXEMPLARY_MODEL_DIALOGUE,
  RUBRIC_CRITERIA_INFO,
  TEACHER_OBJECTIVES,
  TEACHER_TARGET_SKILLS,
  type EvaluationReport,
} from "../data/curriculum";

interface TeacherViewProps {
  reports: EvaluationReport[];
  onInspectReport: (report: EvaluationReport) => void;
  onClearReports: () => void;
}

type TeacherTab = "overview" | "rubric" | "model" | "reports";

export function TeacherView({
  reports,
  onInspectReport,
  onClearReports,
}: TeacherViewProps) {
  const [activeTab, setActiveTab] = useState<TeacherTab>("overview");
  const [confirmClear, setConfirmClear] = useState(false);

  const tabs: Array<{ id: TeacherTab; label: string }> = [
    { id: "overview", label: "الأهداف والمهارات" },
    { id: "rubric", label: "معايير التقييم" },
    { id: "model", label: "نموذج أداء الطالبة" },
    { id: "reports", label: `تقارير الأداء (${reports.length})` },
  ];

  return (
    <main className="mx-auto max-w-[1280px] px-5 py-12 sm:px-8 lg:py-16">
      <div className="flex flex-col gap-5 border-b border-[#0B162C]/12 pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-[#9B7420]">لوحة المعلمة · دليل الإشراف والتقويم</p>
          <h1 className="mt-2 font-display text-3xl font-bold text-[#0B162C] sm:text-4xl">
            الإطار التربوي وتقارير الأداء
          </h1>
          <p className="mt-3 text-base leading-7 text-[#4A5568]">
            مرجع متكامل لمعلمة اللغة العربية يضم أهداف التعلم والمهارات المستهدفة ومقياس التقييم
            ونموذجًا تطبيقيًا للمقابلة وتقارير جلسات التدريب على هذا الجهاز.
          </p>
        </div>

        {/* Interactive Tab Control */}
        <div
          role="tablist"
          aria-label="أقسام لوحة المعلمة"
          className="flex flex-wrap items-center gap-1 rounded-xl bg-[#0B162C]/6 p-1"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? "bg-[#0B162C] text-[#FAF7F0]"
                    : "text-[#0B162C]/75 hover:text-[#0B162C]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Privacy & Ethical Notice */}
      <div className="mt-7 flex items-start gap-3 rounded-xl border border-[#0B162C]/12 bg-white p-4 text-xs leading-6 text-[#4A5568]">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0B162C]" />
        <p>
          <strong className="font-semibold text-[#0B162C]">ضوابط الخصوصية والأمانة العلمية: </strong>
          لا يجمع التطبيق الأسماء الكاملة أو البيانات الشخصية للطالبات، ولا يحفظ التسجيلات الصوتية
          افتراضيًا، كما تبقى تقارير الأداء محلية على هذا الجهاز فقط ولا تُعرض للآخرين.
        </p>
      </div>

      {/* Tab 1: Objectives & Target Skills */}
      {activeTab === "overview" && (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <section className="lg:col-span-6 rounded-2xl border border-[#0B162C]/12 bg-white p-7">
            <h2 className="font-display text-xl font-bold text-[#0B162C]">أهداف التعلم</h2>
            <p className="mt-1.5 text-sm text-[#4A5568]">
              نواتج التعلم المتوقعة لطالبة الصف الثاني المتوسط بعد إتمام المراحل الثلاث
            </p>
            <ol className="mt-6 space-y-4">
              {TEACHER_OBJECTIVES.map((obj, idx) => (
                <li
                  key={obj}
                  className="flex items-start gap-3.5 border-b border-[#0B162C]/8 pb-3.5 last:border-b-0 last:pb-0 text-sm leading-7 text-[#0E1B33]"
                >
                  <span className="font-display text-sm font-bold text-[#9B7420] tabular-nums">
                    {String(idx + 1).padStart(2, "0")}.
                  </span>
                  <span>{obj}</span>
                </li>
              ))}
            </ol>
          </section>

          <section className="lg:col-span-6 space-y-6">
            <div className="rounded-2xl border border-[#0B162C]/12 bg-white p-7">
              <h2 className="font-display text-xl font-bold text-[#0B162C]">المهارات المستهدفة</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {TEACHER_TARGET_SKILLS.map((skill) => (
                  <div
                    key={skill.name}
                    className="rounded-xl border border-[#0B162C]/10 bg-[#FAF7F0]/70 p-4"
                  >
                    <h3 className="font-display text-sm font-bold text-[#0B162C]">{skill.name}</h3>
                    <p className="mt-1.5 text-xs leading-6 text-[#4A5568]">{skill.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-[#0B162C]/12 bg-white p-7">
              <h2 className="font-display text-lg font-bold text-[#0B162C]">
                النطاق المعرفي المعتمد للضيف الافتراضي
              </h2>
              <ul className="mt-4 space-y-2 text-sm leading-7 text-[#4A5568]">
                {APPROVED_TEXT_POINTS.map((fact) => (
                  <li key={fact}>• {fact}</li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      )}

      {/* Tab 2: Rubric Criteria (100 Points) */}
      {activeTab === "rubric" && (
        <section className="mt-8 rounded-2xl border border-[#0B162C]/12 bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#0B162C]/10 pb-5">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#0B162C]">
                معايير تقييم المقابلة الحوارية
              </h2>
              <p className="mt-1 text-sm text-[#4A5568]">
                يُطبَّق هذا المقياس على الأداء اللغوي والحواري الفعلي للطالبة دون ادعاء قياس لغة
                الجسد أو التواصل البصري.
              </p>
            </div>
            <p className="font-display text-lg font-bold text-[#9B7420] tabular-nums">
              المجموع الكلي: ١٠٠ درجة
            </p>
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-[#0B162C]/12 text-xs font-semibold text-[#4A5568]">
                  <th className="py-3 pl-4">#</th>
                  <th className="py-3 pl-4">المعيار</th>
                  <th className="py-3 pl-4">وصف الأداء المستهدف</th>
                  <th className="py-3 text-left whitespace-nowrap">الدرجة القصوى</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0B162C]/8">
                {RUBRIC_CRITERIA_INFO.map((c, idx) => (
                  <tr key={c.id}>
                    <td className="py-4 pl-4 font-display font-bold text-[#9B7420] tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="py-4 pl-4 font-display font-bold text-[#0B162C]">{c.title}</td>
                    <td className="py-4 pl-4 leading-7 text-[#4A5568]">{c.description}</td>
                    <td className="py-4 text-left font-display font-bold text-[#0B162C] tabular-nums whitespace-nowrap">
                      {c.maxScore} درجة
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Tab 3: Exemplary Student Performance Model */}
      {activeTab === "model" && (
        <section className="mt-8 rounded-2xl border border-[#0B162C]/12 bg-white p-6 sm:p-9">
          <p className="text-xs font-semibold text-[#9B7420]">نموذج استرشادي للمعلمة</p>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#0B162C]">
            نموذج أداء طالبة متميزة في إدارة المقابلة
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-7 text-[#4A5568]">
            يعرض هذا النموذج كيفية التدرج في المقابلة من الافتتاح والتعريف بالضيف إلى الأسئلة
            الرئيسة والمتابعة والختام بلغة فصحى والتزام كامل بالمحتوى المعتمد.
          </p>

          <div className="mt-7 space-y-4">
            {EXEMPLARY_MODEL_DIALOGUE.map((step, idx) => (
              <div
                key={idx}
                className={`rounded-xl border p-5 ${
                  step.role === "student"
                    ? "border-[#C89B3C]/35 bg-[#FAF7F0]"
                    : "border-[#0B162C]/12 bg-white"
                }`}
              >
                <p className="text-xs font-semibold text-[#9B7420]">
                  {step.role === "student" ? "الطالبة المحاورة" : "الضيف الافتراضي"} · {step.label}
                </p>
                <p className="mt-2 text-sm leading-8 text-[#0B162C]">{step.text}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tab 4: Completed Training Reports */}
      {activeTab === "reports" && (
        <section className="mt-8 rounded-2xl border border-[#0B162C]/12 bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#0B162C]/10 pb-5">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#0B162C]">
                تقارير الأداء بعد التدريب
              </h2>
              <p className="mt-1 text-sm text-[#4A5568]">
                التقارير المحفوظة محليًا على هذا الجهاز للمراجعة التربوية فقط دون تسجيلات صوتية.
              </p>
            </div>

            {reports.length > 0 && (
              <div className="flex items-center gap-2">
                {confirmClear ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        onClearReports();
                        setConfirmClear(false);
                      }}
                      className="rounded-lg bg-[#B91C1C] px-4 py-2 text-xs font-semibold text-white cursor-pointer whitespace-nowrap shrink-0"
                    >
                      تأكيد المسح المحلي
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="rounded-lg border border-[#0B162C]/20 px-4 py-2 text-xs font-semibold text-[#0B162C] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      إلغاء
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#0B162C]/20 px-4 py-2 text-xs font-semibold text-[#0B162C] hover:bg-[#0B162C]/5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>مسح التقارير المحلية</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {reports.length === 0 ? (
            <div className="py-12 text-center">
              <p className="font-display text-lg font-bold text-[#0B162C]">
                لا توجد تقارير أداء مسجلة بعد
              </p>
              <p className="mt-2 text-sm text-[#4A5568]">
                عند إنهاء أي مقابلة داخل «استوديو الحوار»، سيظهر تقرير التقييم هنا تلقائيًا لمراجعته.
              </p>
            </div>
          ) : (
            <div className="mt-6 divide-y divide-[#0B162C]/10">
              {reports.map((rep) => {
                const dateLabel = (() => {
                  try {
                    return new Date(rep.createdAt).toLocaleString("ar-SA", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    });
                  } catch {
                    return "";
                  }
                })();

                return (
                  <div
                    key={rep.id}
                    className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#9B7420]">
                        {rep.studentLabel}
                        {dateLabel ? ` · ${dateLabel}` : ""}
                        {` · ${rep.turnsCount} مشاركات`}
                      </p>
                      <h3 className="mt-1 font-display text-lg font-bold text-[#0B162C]">
                        {rep.performanceLevel}
                      </h3>
                      <p className="mt-1 line-clamp-2 max-w-2xl text-sm text-[#4A5568]">
                        {rep.coachSummary}
                      </p>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <span className="font-display text-2xl font-extrabold text-[#0B162C] tabular-nums">
                        {rep.totalScore}
                        <span className="text-sm font-medium text-[#4A5568]"> / 100</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => onInspectReport(rep)}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#0B162C] px-4 py-2.5 text-xs font-semibold text-[#FAF7F0] hover:bg-[#132342] cursor-pointer transition-colors whitespace-nowrap shrink-0"
                      >
                        <Eye className="h-4 w-4 text-[#E5C675]" />
                        <span>عرض التقرير</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
