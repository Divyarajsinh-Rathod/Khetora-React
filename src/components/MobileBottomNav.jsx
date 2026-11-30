import { Camera, CloudSun, Home, MessageSquareText, Sprout } from "lucide-react";
import { useI18n } from "../i18n/LanguageContext.jsx";

export default function MobileBottomNav({ activePage, onNavigate }) {
  const { t } = useI18n();
  const items = [
    { id: "overview", label: t("nav.overview"), icon: Home },
    { id: "doctor", label: t("nav.doctor"), icon: Camera },
    { id: "assistant", label: t("nav.assistant"), icon: MessageSquareText },
    { id: "weather", label: t("nav.weather"), icon: CloudSun },
    { id: "dashboard", label: t("nav.farmHub"), icon: Sprout }
  ];

  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile quick navigation">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive =
          activePage === item.id ||
          (item.id === "dashboard" && ["records", "knowledge", "schemes", "calendar", "expenses", "notifications", "tools"].includes(activePage));
        return (
          <button
            key={item.id}
            type="button"
            className={`mobile-bottom-btn ${isActive ? "active" : ""}`}
            onClick={() => onNavigate(item.id)}
          >
            <Icon size={19} aria-hidden="true" />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
