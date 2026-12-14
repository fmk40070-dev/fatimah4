import { useEffect, useState } from "react";
import { AccessGate, type AuthSession } from "./components/AccessGate";
import { TeacherBanner } from "./components/TeacherBanner";
import { TopNav } from "./components/TopNav";
import { HomeView } from "./components/HomeView";
import { SkillsView } from "./components/SkillsView";
import { PrepView } from "./components/PrepView";
import { StudioView } from "./components/StudioView";
import { ReportView } from "./components/ReportView";
import { TeacherView } from "./components/TeacherView";
import type { AppView, EvaluationReport, InterviewStage } from "./data/curriculum";

const STORAGE_KEY = "dialogue_studio_reports_v1";

function loadLocalReports(): EvaluationReport[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 20) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [currentView, setCurrentView] = useState<AppView>("home");
  const [studioStage, setStudioStage] = useState<InterviewStage>("practice");
  const [studioSessionKey, setStudioSessionKey] = useState(0);
  const [prefillQuestion, setPrefillQuestion] = useState("");
  const [reports, setReports] = useState<EvaluationReport[]>(() => loadLocalReports());
  const [activeReport, setActiveReport] = useState<EvaluationReport | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [currentView, session]);

  const handleSignOut = async () => {
    const tokenToRevoke = session?.token;
    setSession(null);
    setCurrentView("home");
    setPrefillQuestion("");
    if (tokenToRevoke) {
      fetch("/api/auth/logout", {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenToRevoke}` },
      }).catch(() => {});
    }
  };

  if (!session) {
    return (
      <AccessGate
        onAuthenticated={(authSession) => {
          setSession(authSession);
          setCurrentView("home");
        }}
      />
    );
  }

  const isTeacherMode = session.role === "teacher";

  const saveReport = (report: EvaluationReport) => {
    setReports((prev) => {
      const next = [report, ...prev].slice(0, 20);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors gracefully
      }
      return next;
    });
  };

  const handleClearReports = () => {
    setReports([]);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const handleStartStudio = (stage: InterviewStage, draftQuestion = "") => {
    setStudioStage(stage);
    setPrefillQuestion(draftQuestion);
    setStudioSessionKey((prev) => prev + 1);
    setCurrentView("studio");
  };

  const handleCompleteEvaluation = (report: EvaluationReport) => {
    saveReport(report);
    setActiveReport(report);
    setCurrentView("report");
  };

  const handleInspectReport = (report: EvaluationReport) => {
    setActiveReport(report);
    setCurrentView("report");
  };

  const handleStudentCodeUpdated = (nextCode: string, isTemporary: boolean) => {
    setSession((prev) =>
      prev
        ? {
            ...prev,
            activeStudentCode: nextCode,
            isTemporaryStudentCode: isTemporary,
          }
        : prev
    );
  };

  return (
    <div dir="rtl" className="min-h-screen flex flex-col bg-[#FAF7F0] text-[#0B162C]">
      <TopNav
        currentView={currentView}
        onNavigate={setCurrentView}
        onEnterStudio={() => handleStartStudio(studioStage)}
      />

      {isTeacherMode && (
        <TeacherBanner
          accessToken={session.token}
          activeStudentCode={session.activeStudentCode || "2026"}
          isTemporaryStudentCode={Boolean(session.isTemporaryStudentCode)}
          onStudentCodeUpdated={handleStudentCodeUpdated}
          onLaunchUnrestrictedStudio={handleStartStudio}
          onSignOut={handleSignOut}
        />
      )}

      <div className="flex-1">
        {currentView === "home" && (
          <HomeView onNavigate={setCurrentView} onStartStudio={handleStartStudio} />
        )}

        {currentView === "skills" && (
          <SkillsView onNavigate={setCurrentView} onStartStudio={handleStartStudio} />
        )}

        {currentView === "prep" && <PrepView onStartStudio={handleStartStudio} />}

        {currentView === "studio" && (
          <StudioView
            key={studioSessionKey}
            stage={studioStage}
            accessToken={session.token}
            isTeacherMode={isTeacherMode}
            initialDraftQuestion={prefillQuestion}
            onSessionExpired={() => setSession(null)}
            onChangeStage={setStudioStage}
            onCompleteEvaluation={handleCompleteEvaluation}
          />
        )}

        {currentView === "report" && activeReport && (
          <ReportView
            report={activeReport}
            onRetryStudio={(stage) => handleStartStudio(stage)}
            onOpenTeacher={() => setCurrentView("teacher")}
          />
        )}

        {currentView === "teacher" && (
          <TeacherView
            reports={reports}
            onInspectReport={handleInspectReport}
            onClearReports={handleClearReports}
          />
        )}
      </div>

      {currentView !== "studio" && (
        <footer className="border-t border-[#0B162C]/10 bg-[#FAF7F0] py-7 text-xs text-[#4A5568] print:hidden">
          <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-3 px-5 sm:flex-row sm:px-8">
            <p className="font-display font-bold text-[#0B162C]">
              استوديو الحوار — مقابلة مع المخترع الصغير
            </p>
            <p>
              بيئة تعليمية لمهارات التواصل الشفهي (الصف الثاني المتوسط) · الضيف الافتراضي محاكاة
              تعليمية ملتزمة بالنص المدرسي المعتمد
            </p>
          </div>
        </footer>
      )}
    </div>
  );
}
