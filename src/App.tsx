import { useEffect } from "react";
import { useStore } from "./store";
import Onboarding from "./screens/Onboarding";
import Home from "./screens/Home";
import History from "./screens/History";
import Settings from "./screens/Settings";
import BottomNav from "./components/BottomNav";
import InstallPrompt from "./components/InstallPrompt";
import { setLanguage } from "./i18n";
import "./i18n";

export default function App() {
  const { loaded, route, profile, load } = useStore();

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (profile) setLanguage(profile.language);
  }, [profile]);

  const loadError = useStore((s) => s.loadError);

  if (!loaded) {
    return (
      <div className="min-h-full flex items-center justify-center">
        <div className="h-10 w-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-full flex items-center justify-center p-6 text-center">
        <div className="max-w-sm">
          <p className="font-semibold text-destructive mb-2">{loadError}</p>
          <button
            onClick={() => location.reload()}
            className="mt-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium"
          >
            Reload
          </button>
        </div>
      </div>
    );
  }

  if (route === "onboarding" || !profile) {
    return <Onboarding />;
  }

  return (
    <div className="min-h-full max-w-md mx-auto">
      <div className="safe-top" />
      <InstallPrompt />
      {route === "home" && <Home />}
      {route === "history" && <History />}
      {route === "settings" && <Settings />}
      <BottomNav />
    </div>
  );
}
