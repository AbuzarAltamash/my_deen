import Dexie, { type Table } from "dexie";

export type PrayerName = "fajr" | "dhuhr" | "asr" | "maghrib" | "isha";
export type PrayerStatus = "jamaat" | "solo" | "late" | "qaza" | "missed";

export interface UserProfile {
  id: string;
  name: string;
  dob: string;
  email: string;
  phone: string;
  calculationMethod: number;
  madhab: 0 | 1;
  language: "en" | "ur";
  latitude?: number;
  longitude?: number;
  notificationsEnabled: boolean;
  onboardedAt: number;
}

export interface PrayerRecord {
  id?: number;
  date: string;
  prayer: PrayerName;
  status: PrayerStatus;
  loggedAt: number;
  prayerTime?: string;
}

export interface PrayerTimesCache {
  date: string;
  latitude: number;
  longitude: number;
  method: number;
  madhab: number;
  times: Record<PrayerName, string>;
  fetchedAt: number;
}

class NamazDB extends Dexie {
  profile!: Table<UserProfile, string>;
  records!: Table<PrayerRecord, number>;
  timesCache!: Table<PrayerTimesCache, string>;

  constructor() {
    super("namaz-counter");
    this.version(1).stores({
      profile: "id",
      records: "++id, date, prayer, [date+prayer]",
      timesCache: "date",
    });
  }
}

export const db = new NamazDB();

export async function ensurePersistentStorage(): Promise<boolean> {
  try {
    if (navigator.storage && navigator.storage.persist) {
      const already = await navigator.storage.persisted();
      if (already) return true;
      return await navigator.storage.persist();
    }
  } catch {
    /* ignore */
  }
  return false;
}

export async function openDb(): Promise<void> {
  if (!db.isOpen()) await db.open();
}

export async function getProfile(): Promise<UserProfile | undefined> {
  return db.profile.get("me");
}

export async function setProfile(p: UserProfile): Promise<void> {
  await db.profile.put({ ...p, id: "me" });
}

export async function logPrayer(
  date: string,
  prayer: PrayerName,
  status: PrayerStatus,
  prayerTime?: string
): Promise<void> {
  await db.transaction("rw", db.records, async () => {
    const existing = await db.records.where({ date, prayer }).first();
    if (existing) {
      await db.records.update(existing.id!, { status, loggedAt: Date.now(), prayerTime });
    } else {
      await db.records.add({ date, prayer, status, loggedAt: Date.now(), prayerTime });
    }
  });
}

export async function clearPrayer(date: string, prayer: PrayerName): Promise<void> {
  await db.transaction("rw", db.records, async () => {
    const existing = await db.records.where({ date, prayer }).first();
    if (existing) await db.records.delete(existing.id!);
  });
}

export async function getDayRecords(date: string): Promise<PrayerRecord[]> {
  return db.records.where("date").equals(date).toArray();
}

export async function getRangeRecords(from: string, to: string): Promise<PrayerRecord[]> {
  return db.records.where("date").between(from, to, true, true).toArray();
}

export async function exportData(): Promise<string> {
  const profile = await db.profile.toArray();
  const records = await db.records.toArray();
  const timesCache = await db.timesCache.toArray();
  return JSON.stringify(
    { version: 1, exportedAt: Date.now(), profile, records, timesCache },
    null,
    2
  );
}

export async function importData(json: string): Promise<void> {
  const data = JSON.parse(json);
  if (!data.version) throw new Error("Invalid backup file");
  await db.transaction("rw", db.profile, db.records, db.timesCache, async () => {
    await db.profile.clear();
    await db.records.clear();
    await db.timesCache.clear();
    if (data.profile?.length) await db.profile.bulkAdd(data.profile);
    if (data.records?.length) await db.records.bulkAdd(data.records);
    if (data.timesCache?.length) await db.timesCache.bulkAdd(data.timesCache);
  });
}

export const PRAYERS: PrayerName[] = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
