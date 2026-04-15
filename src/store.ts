import { create } from "zustand";
import {
  ensurePersistentStorage,
  getProfile,
  openDb,
  setProfile as dbSetProfile,
  type UserProfile,
} from "./lib/db";

type State = {
  profile: UserProfile | null;
  loaded: boolean;
  route: "home" | "history" | "settings" | "onboarding";
  loadError: string | null;
  setRoute: (r: State["route"]) => void;
  load: () => Promise<void>;
  saveProfile: (p: UserProfile) => Promise<void>;
};

export const useStore = create<State>((set) => ({
  profile: null,
  loaded: false,
  route: "home",
  loadError: null,
  setRoute: (route) => set({ route }),
  load: async () => {
    try {
      await ensurePersistentStorage();
      await openDb();
      const p = await getProfile();
      set({
        profile: p ?? null,
        loaded: true,
        route: p ? "home" : "onboarding",
        loadError: null,
      });
    } catch (e: any) {
      set({ loaded: true, loadError: e?.message || "Failed to load data" });
    }
  },
  saveProfile: async (p) => {
    await dbSetProfile(p);
    set({ profile: { ...p }, route: "home" });
  },
}));
