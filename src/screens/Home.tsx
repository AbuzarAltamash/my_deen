import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLiveQuery } from "dexie-react-hooks";
import { motion } from "framer-motion";
import { Sun, Sunrise, Sunset, Moon, CloudSun, Check, ChevronLeft, ChevronRight, AlertCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { clearPrayer, db, getDayRecords, logPrayer, PRAYERS, type PrayerName, type PrayerStatus } from "@/lib/db";
import { fetchPrayerTimes } from "@/lib/prayerTimes";
import { clearScheduled, scheduleToday } from "@/lib/notifications";
import { formatTime, parseTimeToDate, todayKey } from "@/lib/utils";
import { useStore } from "@/store";
import { cn } from "@/lib/utils";

const icons: Record<PrayerName, React.ComponentType<{ className?: string }>> = {
  fajr: Sunrise,
  dhuhr: Sun,
  asr: CloudSun,
  maghrib: Sunset,
  isha: Moon,
};

const statusColor: Record<PrayerStatus, string> = {
  jamaat: "bg-primary text-primary-foreground",
  solo: "bg-emerald-500 text-white",
  late: "bg-amber-500 text-white",
  qaza: "bg-orange-600 text-white",
  missed: "bg-destructive text-destructive-foreground",
};

function shiftDate(key: string, days: number): string {
  const [y, m, d] = key.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return todayKey(dt);
}

export default function Home() {
  const { t, i18n } = useTranslation();
  const profile = useStore((s) => s.profile!);
  const [times, setTimes] = useState<Record<PrayerName, string> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(new Date());
  const [viewDate, setViewDate] = useState<string>(todayKey());

  const today = todayKey();
  const isToday = viewDate === today;
  const isFuture = viewDate > today;
  const viewDateObj = useMemo(() => {
    const [y, m, d] = viewDate.split("-").map(Number);
    return new Date(y, m - 1, d);
  }, [viewDate]);

  const records = useLiveQuery(() => getDayRecords(viewDate), [viewDate]);

  useEffect(() => {
    const i = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(i);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setTimes(null);
    setError(null);
    (async () => {
      if (profile.latitude === undefined || profile.longitude === undefined) {
        setError("Set location in settings");
        return;
      }
      try {
        const entry = await fetchPrayerTimes(
          viewDateObj,
          profile.latitude,
          profile.longitude,
          profile.calculationMethod,
          profile.madhab
        );
        if (cancelled) return;
        setTimes(entry.times);
        if (isToday && profile.notificationsEnabled) scheduleToday(entry.times);
        else clearScheduled();
      } catch (e: any) {
        setError(e.message || "Failed to load times");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [profile, viewDate, isToday, viewDateObj]);

  const nextPrayer = useMemo(() => {
    if (!times || !isToday) return null;
    for (const p of PRAYERS) {
      const at = parseTimeToDate(times[p], viewDateObj);
      if (at.getTime() > now.getTime()) return { prayer: p, at };
    }
    return null;
  }, [times, now, isToday, viewDateObj]);

  const countdown = useMemo(() => {
    if (!nextPrayer) return "";
    const diff = nextPrayer.at.getTime() - now.getTime();
    if (diff <= 0) return "";
    const h = Math.floor(diff / 3600_000);
    const m = Math.floor((diff % 3600_000) / 60_000);
    const hs = t("home.hour_short");
    const ms = t("home.minute_short");
    return h > 0 ? `${h}${hs} ${m}${ms}` : `${m}${ms}`;
  }, [nextPrayer, now, t]);

  const streak = useLiveQuery(async () => {
    const all = await db.records.orderBy("date").reverse().toArray();
    const byDate = new Map<string, number>();
    all.forEach((r) => {
      if (r.status === "jamaat" || r.status === "solo")
        byDate.set(r.date, (byDate.get(r.date) || 0) + 1);
    });
    let count = 0;
    const d = new Date();
    while (byDate.get(todayKey(d)) === 5) {
      count++;
      d.setDate(d.getDate() - 1);
    }
    return count;
  }, []);

  const logged = new Map<PrayerName, PrayerStatus>();
  records?.forEach((r) => logged.set(r.prayer, r.status));

  const isWindowEnded = (p: PrayerName): boolean => {
    if (!times || !isToday) return false;
    const idx = PRAYERS.indexOf(p);
    const nextKey = PRAYERS[idx + 1];
    if (nextKey) {
      return now.getTime() >= parseTimeToDate(times[nextKey], viewDateObj).getTime();
    }
    const endOfDay = new Date(viewDateObj);
    endOfDay.setHours(23, 59, 59, 999);
    return now.getTime() >= endOfDay.getTime();
  };

  const isUpcoming = (p: PrayerName): boolean => {
    if (!isToday || !times) return false;
    return now.getTime() < parseTimeToDate(times[p], viewDateObj).getTime();
  };

  const onLog = async (p: PrayerName, s: PrayerStatus) => {
    await logPrayer(viewDate, p, s, times?.[p]);
  };

  const onClear = async (p: PrayerName) => {
    await clearPrayer(viewDate, p);
  };

  return (
    <div className="px-4 pt-4 pb-24">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-5"
      >
        <p className="text-sm text-muted-foreground">
          {isToday
            ? viewDateObj.toLocaleDateString(i18n.language === "ur" ? "ur-PK" : "en-US", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })
            : viewDateObj.toLocaleDateString(i18n.language === "ur" ? "ur-PK" : "en-US", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
        </p>
        <h1 className="text-2xl font-bold">
          {t("app_name")}, {profile.name.split(" ")[0]}
        </h1>
      </motion.div>

      <Card className="mb-2 p-2 flex items-center justify-between gap-2">
        <Button
          size="icon"
          variant="ghost"
          onClick={() => setViewDate((d) => shiftDate(d, -1))}
          aria-label="previous day"
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1 flex items-center justify-center gap-2">
          <input
            type="date"
            value={viewDate}
            max={today}
            onChange={(e) => e.target.value && setViewDate(e.target.value)}
            className="bg-transparent text-sm font-medium text-center focus:outline-none"
          />
          {!isToday && (
            <Button size="sm" variant="outline" onClick={() => setViewDate(today)} className="h-8">
              {t("home.today")}
            </Button>
          )}
        </div>
        <Button
          size="icon"
          variant="ghost"
          disabled={isToday}
          onClick={() => setViewDate((d) => shiftDate(d, 1))}
          aria-label="next day"
        >
          <ChevronRight className="h-5 w-5" />
        </Button>
      </Card>
      <p className="text-xs text-muted-foreground text-center mb-5">
        {t("home.pick_date_hint")}
      </p>

      {nextPrayer && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-5"
        >
          <Card className="bg-primary text-primary-foreground border-none overflow-hidden relative">
            <div className="p-5">
              <p className="text-xs uppercase opacity-80">{t("home.next_prayer")}</p>
              <div className="mt-1 flex items-end justify-between">
                <div>
                  <p className="text-3xl font-bold">{t(`prayers.${nextPrayer.prayer}`)}</p>
                  <p className="opacity-90 mt-1">{formatTime(nextPrayer.at, i18n.language)}</p>
                </div>
                <div className="text-end">
                  <p className="text-xs uppercase opacity-80">{t("home.in")}</p>
                  <p className="text-2xl font-bold">{countdown}</p>
                </div>
              </div>
            </div>
          </Card>
        </motion.div>
      )}

      {error && (
        <Card className="p-4 mb-5 border-destructive/40 bg-destructive/10 text-destructive text-sm">
          {error}
        </Card>
      )}

      {isToday && (
        <div className="grid grid-cols-2 gap-3 mb-5">
          <Card className="p-4">
            <p className="text-xs uppercase text-muted-foreground">{t("home.logged_today")}</p>
            <p className="text-xl font-bold mt-0.5">{records?.length ?? 0} / 5</p>
          </Card>
          <Card className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs uppercase text-muted-foreground">{t("home.streak")}</p>
              <p className="text-xl font-bold mt-0.5">
                {streak ?? 0} {t("home.days")}
              </p>
            </div>
            <div className="h-9 w-9 rounded-full bg-primary/15 flex items-center justify-center">
              <Check className="h-4 w-4 text-primary" />
            </div>
          </Card>
        </div>
      )}

      <h2 className="text-sm font-semibold text-muted-foreground uppercase mb-3">
        {isToday ? t("home.todays_prayers") : t("home.prayers")}
      </h2>
      <div className="space-y-3">
        {PRAYERS.map((p, idx) => {
          const Icon = icons[p];
          const time = times?.[p];
          const status = logged.get(p);
          const windowEnded = isWindowEnded(p);
          const upcoming = isUpcoming(p);
          const pending = !status && windowEnded;
          return (
            <motion.div
              key={p}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <Card
                className={cn(
                  "overflow-hidden transition-opacity",
                  pending && "border-amber-500/60 bg-amber-500/5",
                  upcoming && "opacity-60"
                )}
              >
                <div className="p-4 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-11 w-11 rounded-xl bg-accent flex items-center justify-center shrink-0">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold">{t(`prayers.${p}`)}</p>
                      <p className="text-sm text-muted-foreground">
                        {time ? formatTime(parseTimeToDate(time, viewDateObj), i18n.language) : "—"}
                      </p>
                    </div>
                  </div>
                  {status ? (
                    <button
                      onClick={() => onClear(p)}
                      title={t("home.tap_to_clear")}
                      className={cn(
                        "text-xs font-semibold px-3 py-1.5 rounded-full shrink-0 transition active:scale-95",
                        statusColor[status]
                      )}
                    >
                      {t(`status.${status}`)} ✕
                    </button>
                  ) : pending ? (
                    <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-amber-500 text-white shrink-0 flex items-center gap-1 animate-pulse">
                      <AlertCircle className="h-3 w-3" />
                      {t("status.late")}
                    </span>
                  ) : upcoming ? (
                    <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-muted text-muted-foreground shrink-0">
                      {t("status.upcoming")}
                    </span>
                  ) : null}
                </div>
                <div className="px-3 pb-3 grid grid-cols-5 gap-1.5">
                  {(["jamaat", "solo", "late", "qaza", "missed"] as PrayerStatus[]).map((s) => (
                    <Button
                      key={s}
                      size="sm"
                      variant={status === s ? "default" : "outline"}
                      className="h-9 text-xs px-1"
                      disabled={upcoming}
                      onClick={() => onLog(p, s)}
                    >
                      {t(`status.${s}`)}
                    </Button>
                  ))}
                </div>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
