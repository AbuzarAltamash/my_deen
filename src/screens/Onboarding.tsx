import { useState } from "react";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import { Moon, MapPin, Bell, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { setLanguage } from "@/i18n";
import { CALCULATION_METHODS } from "@/lib/prayerTimes";
import { useStore } from "@/store";
import { requestNotificationPermission } from "@/lib/notifications";

type Step = 0 | 1 | 2 | 3;

export default function Onboarding() {
  const { t, i18n } = useTranslation();
  const save = useStore((s) => s.saveProfile);
  const [step, setStep] = useState<Step>(0);
  const [lang, setLang] = useState<"en" | "ur">((i18n.language as "en" | "ur") || "en");
  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [method, setMethod] = useState("2");
  const [madhab, setMadhab] = useState<"0" | "1">("0");
  const [latitude, setLat] = useState<number | undefined>();
  const [longitude, setLng] = useState<number | undefined>();
  const [locStatus, setLocStatus] = useState<"idle" | "asking" | "ok" | "fail">("idle");
  const [notif, setNotif] = useState(true);
  const [busy, setBusy] = useState(false);

  const totalSteps = 4;
  const progress = ((step + 1) / totalSteps) * 100;

  const getLocation = () => {
    setLocStatus("asking");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude);
        setLng(pos.coords.longitude);
        setLocStatus("ok");
      },
      () => setLocStatus("fail"),
      { enableHighAccuracy: false, timeout: 10000 }
    );
  };

  const finish = async () => {
    setBusy(true);
    if (notif) await requestNotificationPermission();
    await save({
      id: "me",
      name,
      dob,
      email,
      phone,
      calculationMethod: Number(method),
      madhab: Number(madhab) as 0 | 1,
      language: lang,
      latitude,
      longitude,
      notificationsEnabled: notif,
      onboardedAt: Date.now(),
    });
    setBusy(false);
  };

  const canNext = () => {
    if (step === 0) return true;
    if (step === 1) return name && dob && email && phone;
    if (step === 2) return method && madhab;
    if (step === 3) return latitude !== undefined;
    return false;
  };

  return (
    <div className="min-h-full max-w-md mx-auto flex flex-col bg-gradient-to-b from-accent/50 to-background safe-top safe-bottom px-5 pt-6">
      <div className="mb-6">
        <Progress value={progress} />
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -30 }}
          transition={{ duration: 0.25 }}
          className="flex-1 flex flex-col"
        >
          {step === 0 && (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-5">
              <div className="h-24 w-24 rounded-full bg-primary/15 flex items-center justify-center">
                <Moon className="h-12 w-12 text-primary" />
              </div>
              <div>
                <h1 className="text-3xl font-bold">{t("onboarding.welcome_title")}</h1>
                <p className="mt-2 text-muted-foreground">{t("onboarding.welcome_sub")}</p>
              </div>
              <div className="w-full max-w-xs space-y-2">
                <Label>{t("settings.language")}</Label>
                <Select
                  value={lang}
                  onValueChange={(v) => {
                    setLang(v as "en" | "ur");
                    setLanguage(v as "en" | "ur");
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="ur">اردو</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <div className="flex items-center gap-3 mb-2">
                <User className="h-6 w-6 text-primary" />
                <h2 className="text-2xl font-bold">{t("onboarding.step_profile")}</h2>
              </div>
              <div className="space-y-2">
                <Label>{t("onboarding.name")}</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>{t("onboarding.dob")}</Label>
                <Input type="date" value={dob} onChange={(e) => setDob(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>{t("onboarding.email")}</Label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>{t("onboarding.phone")}</Label>
                <Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div className="flex items-center gap-3 mb-2">
                <Moon className="h-6 w-6 text-primary" />
                <h2 className="text-2xl font-bold">{t("onboarding.step_method")}</h2>
              </div>
              <div className="space-y-2">
                <Label>{t("onboarding.method")}</Label>
                <Select value={method} onValueChange={setMethod}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CALCULATION_METHODS.map((m) => (
                      <SelectItem key={m.id} value={String(m.id)}>
                        {m.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{t("onboarding.madhab")}</Label>
                <Select value={madhab} onValueChange={(v) => setMadhab(v as "0" | "1")}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">{t("onboarding.standard")}</SelectItem>
                    <SelectItem value="1">{t("onboarding.hanafi")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div className="flex items-center gap-3 mb-2">
                <MapPin className="h-6 w-6 text-primary" />
                <h2 className="text-2xl font-bold">{t("onboarding.step_location")}</h2>
              </div>
              <Button
                variant="outline"
                onClick={getLocation}
                className="w-full justify-start h-14"
                disabled={locStatus === "asking"}
              >
                <MapPin className="h-5 w-5" />
                <span>
                  {locStatus === "ok"
                    ? `${latitude?.toFixed(2)}, ${longitude?.toFixed(2)}`
                    : locStatus === "asking"
                    ? "…"
                    : t("onboarding.use_location")}
                </span>
              </Button>
              {locStatus === "fail" && (
                <p className="text-sm text-destructive">Location permission denied.</p>
              )}
              <div className="flex items-center justify-between pt-3 border-t">
                <div className="flex items-center gap-3">
                  <Bell className="h-5 w-5 text-primary" />
                  <Label>{t("onboarding.enable_notifications")}</Label>
                </div>
                <Switch checked={notif} onCheckedChange={setNotif} />
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="flex gap-3 py-6">
        {step > 0 && (
          <Button variant="outline" onClick={() => setStep((s) => (s - 1) as Step)} className="flex-1">
            {t("back")}
          </Button>
        )}
        {step < 3 ? (
          <Button
            disabled={!canNext()}
            onClick={() => setStep((s) => (s + 1) as Step)}
            className="flex-1"
          >
            {step === 0 ? t("get_started") : t("continue")}
          </Button>
        ) : (
          <Button disabled={!canNext() || busy} onClick={finish} className="flex-1">
            {t("onboarding.finish")}
          </Button>
        )}
      </div>
    </div>
  );
}
