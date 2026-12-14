import { useState } from "react";
import { Menu, X } from "lucide-react";
import type { AppView } from "../data/curriculum";

interface TopNavProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  onEnterStudio: () => void;
}

const NAV_ITEMS: Array<{ view: AppView; label: string }> = [
  { view: "home", label: "الرئيسية" },
  { view: "skills", label: "مهارات المقابلة" },
  { view: "prep", label: "الاستعداد" },
  { view: "teacher", label: "لوحة المعلمة" },
];

export function TopNav({ currentView, onNavigate, onEnterStudio }: TopNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const isDarkBar = currentView === "studio";

  const handleLinkClick = (view: AppView) => {
    setMobileOpen(false);
    onNavigate(view);
  };

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-colors duration-200 ${
        isDarkBar
          ? "bg-[#0B162C]/95 border-[#1F355E] text-[#FAF7F0] backdrop-blur-md"
          : "bg-[#FAF7F0]/95 border-[#0B162C]/10 text-[#0B162C] backdrop-blur-md"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-8 px-5 sm:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick("home")}
          className="font-display text-xl font-bold tracking-tight whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C89B3C]"
        >
          استوديو الحوار
        </button>

        {/* Zone 2: Clean Single-Line Nav Links */}
        <nav aria-label="التنقل الرئيسي" className="hidden md:flex items-center gap-7 text-sm font-medium">
          {NAV_ITEMS.map((item) => {
            const active = currentView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => handleLinkClick(item.view)}
                className={`relative py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C89B3C] ${
                  active
                    ? isDarkBar
                      ? "text-[#E5C675] font-semibold"
                      : "text-[#0B162C] font-semibold"
                    : isDarkBar
                      ? "text-[#FAF7F0]/75 hover:text-[#FAF7F0]"
                      : "text-[#0B162C]/65 hover:text-[#0B162C]"
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-[#C89B3C]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onEnterStudio();
            }}
            className={`px-5 py-2.5 text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C89B3C] ${
              isDarkBar
                ? "bg-[#C89B3C] text-[#0B162C] hover:bg-[#D9AF52]"
                : "bg-[#0B162C] text-[#FAF7F0] hover:bg-[#132342]"
            }`}
          >
            ادخلي الاستوديو
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? "إغلاق القائمة" : "فتح القائمة"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className={`md:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border cursor-pointer transition-colors ${
              isDarkBar
                ? "border-[#1F355E] text-[#FAF7F0] hover:bg-[#132342]"
                : "border-[#0B162C]/15 text-[#0B162C] hover:bg-[#0B162C]/5"
            }`}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="قائمة الجوال"
          className={`md:hidden border-t px-5 py-3 flex flex-col gap-1 ${
            isDarkBar
              ? "bg-[#0B162C] border-[#1F355E] text-[#FAF7F0]"
              : "bg-[#FAF7F0] border-[#0B162C]/10 text-[#0B162C]"
          }`}
        >
          {NAV_ITEMS.map((item) => {
            const active = currentView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => handleLinkClick(item.view)}
                className={`w-full text-right px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer transition-colors ${
                  active
                    ? isDarkBar
                      ? "bg-[#132342] text-[#E5C675]"
                      : "bg-[#0B162C]/5 text-[#0B162C] font-semibold"
                    : isDarkBar
                      ? "text-[#FAF7F0]/80 hover:bg-[#132342]/60"
                      : "text-[#0B162C]/75 hover:bg-[#0B162C]/5"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
