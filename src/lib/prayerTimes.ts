import { db, type PrayerName, type PrayerTimesCache } from "./db";
import { todayKey } from "./utils";

const PRAYER_KEYS: Array<{ api: string; key: PrayerName }> = [
  { api: "Fajr", key: "fajr" },
  { api: "Dhuhr", key: "dhuhr" },
  { api: "Asr", key: "asr" },
  { api: "Maghrib", key: "maghrib" },
  { api: "Isha", key: "isha" },
];

export async function fetchPrayerTimes(
  date: Date,
  latitude: number,
  longitude: number,
  method: number,
  madhab: number
): Promise<PrayerTimesCache> {
  const dateKey = todayKey(date);
  const cached = await db.timesCache.get(dateKey);
  if (
    cached &&
    cached.latitude === latitude &&
    cached.longitude === longitude &&
    cached.method === method &&
    cached.madhab === madhab
  ) {
    return cached;
  }

  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  const url = `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=${latitude}&longitude=${longitude}&method=${method}&school=${madhab}`;

  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch prayer times");
  const data = await res.json();
  const timings = data.data.timings;

  const times = {} as Record<PrayerName, string>;
  for (const { api, key } of PRAYER_KEYS) {
    times[key] = (timings[api] as string).slice(0, 5);
  }

  const entry: PrayerTimesCache = {
    date: dateKey,
    latitude,
    longitude,
    method,
    madhab,
    times,
    fetchedAt: Date.now(),
  };
  await db.timesCache.put(entry);
  return entry;
}

export const CALCULATION_METHODS = [
  { id: 1, name: "University of Islamic Sciences, Karachi" },
  { id: 2, name: "Islamic Society of North America (ISNA)" },
  { id: 3, name: "Muslim World League (MWL)" },
  { id: 4, name: "Umm Al-Qura, Makkah" },
  { id: 5, name: "Egyptian General Authority" },
  { id: 7, name: "Institute of Geophysics, Tehran" },
  { id: 8, name: "Gulf Region" },
  { id: 9, name: "Kuwait" },
  { id: 10, name: "Qatar" },
  { id: 11, name: "Majlis Ugama Islam Singapura" },
  { id: 12, name: "Union Organization Islamic de France" },
  { id: 13, name: "Diyanet İşleri Başkanlığı, Turkey" },
  { id: 14, name: "Spiritual Administration of Muslims of Russia" },
];
