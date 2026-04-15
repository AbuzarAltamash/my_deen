import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Download, Share, Plus, MoreVertical } from "lucide-react";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { getPlatform, isStandalone, onInstallAvailability, triggerInstall } from "@/lib/install";

const DISMISS_KEY = "install-dismissed-at";
const DISMISS_TTL = 7 * 24 * 3600 * 1000;

function dismissedRecently(): boolean {
  const v = localStorage.getItem(DISMISS_KEY);
  if (!v) return false;
  return Date.now() - Number(v) < DISMISS_TTL;
}

export default function InstallPrompt() {
  const { t } = useTranslation();
  const [, setCanInstall] = useState(false);
  const [showManual, setShowManual] = useState(false);
  const [hidden, setHidden] = useState(isStandalone() || dismissedRecently());

  useEffect(() => onInstallAvailability(setCanInstall), []);

  if (hidden) return null;

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setHidden(true);
  };

  const onClick = async () => {
    const result = await triggerInstall();
    if (result === "unavailable") {
      setShowManual(true);
    } else if (result === "accepted") {
      setHidden(true);
    }
  };

  const platform = getPlatform();

  return (
    <>
      <div className="px-4 pt-2">
        <div className="w-full flex items-center gap-3 p-3 rounded-xl bg-accent hover:bg-accent/80 transition border border-primary/20">
          <button
            onClick={onClick}
            className="flex items-center gap-3 flex-1 text-start"
          >
            <div className="h-10 w-10 rounded-lg bg-primary/15 flex items-center justify-center shrink-0">
              <Download className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm">{t("install.title")}</p>
              <p className="text-xs text-muted-foreground">{t("install.desc")}</p>
            </div>
          </button>
          <button
            onClick={dismiss}
            className="text-sm text-muted-foreground px-2 shrink-0"
            aria-label="dismiss"
          >
            ✕
          </button>
        </div>
      </div>

      <Dialog open={showManual} onOpenChange={setShowManual}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {platform === "ios"
                ? t("install.ios_title")
                : platform === "android"
                ? t("install.android_title")
                : t("install.desktop_title")}
            </DialogTitle>
            <DialogDescription>{t("install.desc")}</DialogDescription>
          </DialogHeader>
          <ol className="space-y-3 mt-4">
            {platform === "ios" && (
              <>
                <Step icon={<Share className="h-5 w-5" />} text={t("install.ios_step1")} />
                <Step icon={<Plus className="h-5 w-5" />} text={t("install.ios_step2")} />
                <Step icon={<Plus className="h-5 w-5" />} text={t("install.ios_step3")} />
              </>
            )}
            {platform === "android" && (
              <>
                <Step icon={<MoreVertical className="h-5 w-5" />} text={t("install.android_step1")} />
                <Step icon={<Download className="h-5 w-5" />} text={t("install.android_step2")} />
              </>
            )}
            {platform === "desktop" && (
              <Step icon={<Download className="h-5 w-5" />} text={t("install.desktop_step1")} />
            )}
          </ol>
          <Button onClick={() => setShowManual(false)} className="w-full mt-5">
            {t("install.close")}
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Step({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <li className="flex items-center gap-3">
      <div className="h-10 w-10 rounded-xl bg-accent flex items-center justify-center text-primary">
        {icon}
      </div>
      <span className="text-sm">{text}</span>
    </li>
  );
}
