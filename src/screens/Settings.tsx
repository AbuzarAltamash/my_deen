import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Download, Upload, Globe, User, Bell, Trash2, MapPin } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { db, exportData, importData } from "@/lib/db";
import { CALCULATION_METHODS } from "@/lib/prayerTimes";
import { setLanguage } from "@/i18n";
import { useStore } from "@/store";
import { requestNotificationPermission } from "@/lib/notifications";

export default function Settings() {
  const { t, i18n } = useTranslation();
  const profile = useStore((s) => s.profile!);
  const save = useStore((s) => s.saveProfile);
  const fileRef = useRef<HTMLInputElement>(null);

  const update = (patch: Partial<typeof profile>) => save({ ...profile, ...patch });

  const onExport = async () => {
    const json = await exportData();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `namaz-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    try {
      await importData(text);
      location.reload();
    } catch {
      alert("Invalid backup file");
    }
  };

  const onReset = async () => {
    if (!confirm("Delete all data?")) return;
    await db.delete();
    location.reload();
  };

  const relocate = () => {
    navigator.geolocation.getCurrentPosition(
      (pos) => update({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      () => alert("Location denied")
    );
  };

  const toggleNotif = async (v: boolean) => {
    if (v) await requestNotificationPermission();
    update({ notificationsEnabled: v });
  };

  return (
    <div className="px-4 pt-4 pb-24 space-y-5">
      <h1 className="text-2xl font-bold">{t("settings.title")}</h1>

      <Card className="p-5">
        <div className="flex items-center gap-3 mb-4">
          <User className="h-5 w-5 text-primary" />
          <h2 className="font-semibold">{t("settings.profile")}</h2>
        </div>
        <div className="space-y-1 text-sm">
          <p className="font-medium">{profile.name}</p>
          <p className="text-muted-foreground">{profile.email}</p>
          <p className="text-muted-foreground">{profile.phone}</p>
        </div>
      </Card>

      <Card className="p-5 space-y-4">
        <h2 className="font-semibold">{t("settings.preferences")}</h2>
        <div className="space-y-2">
          <Label className="flex items-center gap-2">
            <Globe className="h-4 w-4" />
            {t("settings.language")}
          </Label>
          <Select
            value={i18n.language}
            onValueChange={(v) => {
              setLanguage(v as "en" | "ur");
              update({ language: v as "en" | "ur" });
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
        <div className="space-y-2">
          <Label>{t("onboarding.method")}</Label>
          <Select
            value={String(profile.calculationMethod)}
            onValueChange={(v) => update({ calculationMethod: Number(v) })}
          >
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
          <Select
            value={String(profile.madhab)}
            onValueChange={(v) => update({ madhab: Number(v) as 0 | 1 })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="0">{t("onboarding.standard")}</SelectItem>
              <SelectItem value="1">{t("onboarding.hanafi")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button variant="outline" onClick={relocate} className="w-full justify-start">
          <MapPin className="h-4 w-4" />
          {profile.latitude
            ? `${profile.latitude.toFixed(2)}, ${profile.longitude?.toFixed(2)}`
            : t("onboarding.use_location")}
        </Button>
        <div className="flex items-center justify-between pt-2">
          <Label className="flex items-center gap-2">
            <Bell className="h-4 w-4" />
            {t("settings.notifications")}
          </Label>
          <Switch checked={profile.notificationsEnabled} onCheckedChange={toggleNotif} />
        </div>
      </Card>

      <Card className="p-5 space-y-3">
        <h2 className="font-semibold">{t("settings.data")}</h2>
        <Button variant="outline" onClick={onExport} className="w-full justify-start">
          <Download className="h-4 w-4" />
          {t("settings.export")}
        </Button>
        <Button
          variant="outline"
          onClick={() => fileRef.current?.click()}
          className="w-full justify-start"
        >
          <Upload className="h-4 w-4" />
          {t("settings.import")}
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={onImport}
        />
        <Button variant="destructive" onClick={onReset} className="w-full justify-start">
          <Trash2 className="h-4 w-4" />
          {t("settings.reset")}
        </Button>
      </Card>
    </div>
  );
}
