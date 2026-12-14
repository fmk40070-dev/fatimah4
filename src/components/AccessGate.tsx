import { useState, type FormEvent } from "react";
import { AlertCircle, Eye, EyeOff, Loader2, Lock } from "lucide-react";
import { STUDIO_ASSETS, type UserRole } from "../data/curriculum";
import { StudioImage } from "./StudioImage";

export interface AuthSession {
  token: string;
  role: UserRole;
  teacherName?: string;
  activeStudentCode?: string;
  isTemporaryStudentCode?: boolean;
}

interface AccessGateProps {
  onAuthenticated: (session: AuthSession) => void;
}

export function AccessGate({ onAuthenticated }: AccessGateProps) {
  const [code, setCode] = useState("");
  const [showCode, setShowCode] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const trimmed = code.trim();
    if (!trimmed) {
      setErrorMessage("عذراً، رمز الدخول غير صحيح، يرجى المحاولة مرة أخرى");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: trimmed }),
      });

      const data = await res.json().catch(() => ({}));
      if (
        !res.ok ||
        typeof data.token !== "string" ||
        (data.role !== "student" && data.role !== "teacher")
      ) {
        setErrorMessage(
          typeof data.error === "string" && data.error.trim()
            ? data.error
            : "عذراً، رمز الدخول غير صحيح، يرجى المحاولة مرة أخرى"
        );
        return;
      }

      onAuthenticated({
        token: data.token,
        role: data.role,
        teacherName: typeof data.teacherName === "string" ? data.teacherName : undefined,
        activeStudentCode:
          typeof data.activeStudentCode === "string" ? data.activeStudentCode : undefined,
        isTemporaryStudentCode: Boolean(data.isTemporaryStudentCode),
      });
    } catch {
      setErrorMessage("تعذر التحقق من رمز الدخول حاليًا. يرجى المحاولة مرة أخرى.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0B162C] px-5 py-12 text-[#FAF7F0]"
    >
      {/* Broadcast Studio Backdrop */}
      <div className="absolute inset-0">
        <StudioImage
          src={STUDIO_ASSETS.heroStage}
          alt="استوديو الحوار التلفزيوني"
          fallbackTitle="استوديو الحوار"
          className="h-full w-full object-cover opacity-35"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#0B162C]/85 via-[#0B162C]/80 to-[#0B162C]"
        />
      </div>

      {/* Centered Access Card */}
      <main className="relative z-10 w-full max-w-md rounded-2xl border border-[#C89B3C]/35 bg-[#10203E]/95 p-8 shadow-2xl backdrop-blur-md sm:p-10">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#C89B3C]/45 bg-[#0B162C]">
            <Lock className="h-6 w-6 text-[#E5C675]" />
          </div>

          <p className="mt-5 text-xs font-semibold text-[#E5C675]">
            مقابلة مع المخترع الصغير · دخول الطالبات والمعلمة
          </p>

          <h1 className="mt-2 font-display text-2xl font-extrabold leading-snug text-[#FAF7F0] sm:text-3xl">
            أهلاً بكِ في استوديو الحوار
          </h1>

          <p className="mt-3 text-sm leading-7 text-[#FAF7F0]/75">
            أدخلي رمز الدخول المخصص للوصول إلى المقابلة الحوارية أو وضع الإشراف الخاص بالمعلمة.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
          <div>
            <label
              htmlFor="studio-access-code"
              className="mb-2 block text-xs font-semibold text-[#E5C675]"
            >
              رمز الدخول السري
            </label>
            <div className="relative">
              <input
                id="studio-access-code"
                name="accessCode"
                type={showCode ? "text" : "password"}
                inputMode="numeric"
                autoComplete="off"
                autoFocus
                dir="ltr"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder="••••"
                aria-invalid={Boolean(errorMessage)}
                aria-describedby={errorMessage ? "access-code-error" : undefined}
                className={`w-full rounded-xl border bg-[#0B162C] px-4 py-3.5 pl-12 text-center font-display text-lg font-bold tracking-[0.25em] text-[#FAF7F0] tabular-nums placeholder:tracking-normal placeholder:text-[#FAF7F0]/35 focus:outline-none transition-colors ${
                  errorMessage
                    ? "border-[#F87171] focus:border-[#F87171]"
                    : "border-[#1F355E] focus:border-[#C89B3C]"
                }`}
              />
              <button
                type="button"
                aria-label={showCode ? "إخفاء الرمز" : "إظهار الرمز"}
                onClick={() => setShowCode((prev) => !prev)}
                className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#FAF7F0]/60 hover:text-[#E5C675] cursor-pointer transition-colors"
              >
                {showCode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {errorMessage && (
            <div
              id="access-code-error"
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[#EF4444]/60 bg-[#991B1B]/35 px-4 py-3 text-sm font-semibold leading-6 text-[#FCA5A5]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F87171]" />
              <span>{errorMessage}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#C89B3C] px-6 py-3.5 text-base font-bold text-[#0B162C] hover:bg-[#D9AF52] disabled:opacity-60 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5C675]"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>جارٍ التحقق...</span>
              </>
            ) : (
              <span>دخول</span>
            )}
          </button>
        </form>

        <p className="mt-7 border-t border-[#1F355E] pt-5 text-center text-xs leading-6 text-[#FAF7F0]/55">
          «حاوري، استمعي، ناقشي، وأتقني فن التواصل»
        </p>
      </main>
    </div>
  );
}
