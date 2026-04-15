import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLiveQuery } from "dexie-react-hooks";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getRangeRecords, PRAYERS, type PrayerName, type PrayerStatus } from "@/lib/db";
import { todayKey } from "@/lib/utils";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

type Range = "week" | "month" | "all";

function daysBetween(from: string, to: string): number {
  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  const a = new Date(fy, fm - 1, fd).getTime();
  const b = new Date(ty, tm - 1, td).getTime();
  return Math.round((b - a) / (24 * 3600_000)) + 1;
}

function allDateKeys(from: string, to: string): string[] {
  const out: string[] = [];
  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  const d = new Date(fy, fm - 1, fd);
  const end = new Date(ty, tm - 1, td);
  while (d.getTime() <= end.getTime()) {
    out.push(todayKey(d));
    d.setDate(d.getDate() + 1);
  }
  return out;
}

function shift(key: string, days: number): string {
  const [y, m, d] = key.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return todayKey(dt);
}

const statusDot: Record<PrayerStatus, string> = {
  jamaat: "bg-primary",
  solo: "bg-emerald-500",
  late: "bg-amber-500",
  qaza: "bg-orange-600",
  missed: "bg-destructive",
};

export default function History() {
  const { t, i18n } = useTranslation();
  const [range, setRange] = useState<Range>("week");

  const today = todayKey();
  const from = range === "week" ? shift(today, -6) : range === "month" ? shift(today, -29) : "2000-01-01";
  const to = today;
  const records = useLiveQuery(() => getRangeRecords(from, to), [from, to]);

  const stats = useMemo(() => {
    const counts: Record<PrayerStatus, number> = {
      jamaat: 0,
      solo: 0,
      late: 0,
      qaza: 0,
      missed: 0,
    };
    records?.forEach((r) => counts[r.status]++);

    const effectiveFrom =
      range === "all" && records && records.length
        ? records.reduce((min, r) => (r.date < min ? r.date : min), records[0].date)
        : from;
    const days = range === "all" && (!records || !records.length) ? 0 : daysBetween(effectiveFrom, to);
    const expected = days * 5;
    const tracked = records?.length ?? 0;
    const untracked = Math.max(0, expected - tracked);
    const onTime = counts.jamaat + counts.solo;
    const onTimePct = expected ? Math.round((onTime / expected) * 100) : 0;
    const completionPct = expected ? Math.round((tracked / expected) * 100) : 0;
    return { counts, days, expected, tracked, untracked, onTime, onTimePct, completionPct, effectiveFrom };
  }, [records, range, from, to]);

  const perPrayer = useMemo(() => {
    const map: Record<PrayerName, { onTime: number; tracked: number; expected: number }> = {
      fajr: { onTime: 0, tracked: 0, expected: stats.days },
      dhuhr: { onTime: 0, tracked: 0, expected: stats.days },
      asr: { onTime: 0, tracked: 0, expected: stats.days },
      maghrib: { onTime: 0, tracked: 0, expected: stats.days },
      isha: { onTime: 0, tracked: 0, expected: stats.days },
    };
    records?.forEach((r) => {
      map[r.prayer].tracked++;
      if (r.status === "jamaat" || r.status === "solo") map[r.prayer].onTime++;
    });
    return map;
  }, [records, stats.days]);

  const dayList = useMemo(() => {
    if (!records) return [];
    const byDate = new Map<string, Map<PrayerName, PrayerStatus>>();
    records.forEach((r) => {
      if (!byDate.has(r.date)) byDate.set(r.date, new Map());
      byDate.get(r.date)!.set(r.prayer, r.status);
    });
    const keys =
      range === "all"
        ? Array.from(byDate.keys()).sort().reverse()
        : allDateKeys(from, to).reverse();
    return keys.map((date) => ({ date, map: byDate.get(date) ?? new Map<PrayerName, PrayerStatus>() }));
  }, [records, range, from, to]);

  const fmtDate = (k: string) => {
    const [y, m, d] = k.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(i18n.language === "ur" ? "ur-PK" : "en-US", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  };

  return (
    <div className="px-4 pt-4 pb-24">
      <h1 className="text-2xl font-bold mb-4">{t("history.title")}</h1>

      <div className="flex gap-2 mb-5">
        {(["week", "month", "all"] as Range[]).map((r) => (
          <Button
            key={r}
            size="sm"
            variant={range === r ? "default" : "outline"}
            onClick={() => setRange(r)}
            className="flex-1"
          >
            {r === "week"
              ? t("history.this_week")
              : r === "month"
              ? t("history.this_month")
              : t("history.all_time")}
          </Button>
        ))}
      </div>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <Card className="p-5 mb-4">
          <p className="text-xs uppercase text-muted-foreground">{t("history.on_time")}</p>
          <p className="text-4xl font-bold mt-1">{stats.onTimePct}%</p>
          <p className="text-sm text-muted-foreground mt-1">
            {stats.onTime} {t("history.of")} {stats.expected}
          </p>
          <div className="mt-3 h-2 w-full rounded-full bg-secondary overflow-hidden">
            <div className="h-full bg-primary transition-all" style={{ width: `${stats.onTimePct}%` }} />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-muted-foreground text-xs">{t("history.tracked")}</p>
              <p className="font-semibold">{stats.tracked}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">{t("history.untracked")}</p>
              <p className="font-semibold">{stats.untracked}</p>
            </div>
          </div>
        </Card>
      </motion.div>

      <div className="grid grid-cols-2 gap-3 mb-6">
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">{t("status.jamaat")}</p>
          <p className="text-2xl font-bold">{stats.counts.jamaat}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">{t("status.solo")}</p>
          <p className="text-2xl font-bold">{stats.counts.solo}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">{t("status.late")}</p>
          <p className="text-2xl font-bold text-amber-600">{stats.counts.late}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">{t("status.qaza")}</p>
          <p className="text-2xl font-bold text-orange-600">{stats.counts.qaza}</p>
        </Card>
        <Card className="p-4 col-span-2">
          <p className="text-xs text-muted-foreground">{t("status.missed")}</p>
          <p className="text-2xl font-bold text-destructive">{stats.counts.missed}</p>
        </Card>
      </div>

      <h2 className="text-sm font-semibold text-muted-foreground uppercase mb-3">
        {t("history.per_prayer")}
      </h2>
      <div className="space-y-2 mb-6">
        {PRAYERS.map((p) => {
          const r = perPrayer[p];
          const pct = r.expected ? Math.round((r.onTime / r.expected) * 100) : 0;
          return (
            <Card key={p} className="p-4 flex items-center justify-between">
              <div>
                <p className="font-medium">{t(`prayers.${p}`)}</p>
                <p className="text-xs text-muted-foreground">
                  {r.onTime} / {r.expected}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="h-2 w-24 bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                </div>
                <span className="text-sm font-semibold w-10 text-end">{pct}%</span>
              </div>
            </Card>
          );
        })}
      </div>

      <h2 className="text-sm font-semibold text-muted-foreground uppercase mb-3">
        {t("history.day_breakdown")}
      </h2>
      {dayList.length === 0 ? (
        <Card className="p-5 text-center text-sm text-muted-foreground">
          {t("history.no_data")}
        </Card>
      ) : (
        <div className="space-y-2">
          {dayList.map(({ date, map }) => (
            <Card key={date} className="p-3 flex items-center justify-between">
              <p className="text-sm font-medium">{fmtDate(date)}</p>
              <div className="flex items-center gap-1.5">
                {PRAYERS.map((p) => {
                  const s = map.get(p);
                  return (
                    <div
                      key={p}
                      title={`${t(`prayers.${p}`)}${s ? ": " + t(`status.${s}`) : ""}`}
                      className={cn(
                        "h-2.5 w-2.5 rounded-full",
                        s ? statusDot[s] : "bg-muted border border-border"
                      )}
                    />
                  );
                })}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
