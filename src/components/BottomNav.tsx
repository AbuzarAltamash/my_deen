import { Home, BarChart3, Settings as SettingsIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useStore } from "@/store";
import { cn } from "@/lib/utils";

const items = [
  { key: "home" as const, icon: Home, label: "nav.home" },
  { key: "history" as const, icon: BarChart3, label: "nav.history" },
  { key: "settings" as const, icon: SettingsIcon, label: "nav.settings" },
];

export default function BottomNav() {
  const { t } = useTranslation();
  const route = useStore((s) => s.route);
  const setRoute = useStore((s) => s.setRoute);

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 border-t bg-card/95 backdrop-blur safe-bottom">
      <div className="max-w-md mx-auto grid grid-cols-3">
        {items.map((it) => {
          const active = route === it.key;
          const Icon = it.icon;
          return (
            <button
              key={it.key}
              onClick={() => setRoute(it.key)}
              className={cn(
                "flex flex-col items-center gap-1 py-3 transition-colors",
                active ? "text-primary" : "text-muted-foreground"
              )}
            >
              <Icon className={cn("h-5 w-5 transition-transform", active && "scale-110")} />
              <span className="text-xs font-medium">{t(it.label)}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
