import type { PrayerName } from "./db";
import { parseTimeToDate } from "./utils";

type ScheduleItem = { prayer: PrayerName; at: number };

let timers: number[] = [];

export async function requestNotificationPermission(): Promise<boolean> {
  if (!("Notification" in window)) return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;
  try {
    const res = await Notification.requestPermission();
    return res === "granted";
  } catch {
    return false;
  }
}

export function clearScheduled() {
  timers.forEach((t) => clearTimeout(t));
  timers = [];
}

export async function scheduleToday(times: Record<PrayerName, string>) {
  clearScheduled();
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  if (!("serviceWorker" in navigator)) return;
  const reg = await navigator.serviceWorker.getRegistration();
  if (!reg) return;

  const prayerLabels: Record<PrayerName, string> = {
    fajr: "Fajr",
    dhuhr: "Dhuhr",
    asr: "Asr",
    maghrib: "Maghrib",
    isha: "Isha",
  };

  const now = Date.now();
  const items: ScheduleItem[] = (Object.keys(times) as PrayerName[]).map((p) => ({
    prayer: p,
    at: parseTimeToDate(times[p]).getTime(),
  }));

  for (const item of items) {
    const delay = item.at - now;
    if (delay <= 0) continue;
    const id = window.setTimeout(() => {
      reg.showNotification(`${prayerLabels[item.prayer]} time`, {
        body: "Tap to mark your prayer: Jamaat, Solo, Late or Qaza.",
        icon: "/icon-192.png",
        badge: "/icon-192.png",
        tag: `prayer-${item.prayer}`,
        requireInteraction: true,
        data: { prayer: item.prayer, url: `/?log=${item.prayer}` },
      } as NotificationOptions);
    }, delay);
    timers.push(id);
  }
}
