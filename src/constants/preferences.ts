import { UserPreferences } from "../types/settings";

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  displayName: "",
  appearance: "system",
  mealReminders: {
    breakfast: { enabled: false, time: "07:30" },
    lunch: { enabled: false, time: "12:30" },
    snacks: { enabled: false, time: "16:30" },
    dinner: { enabled: false, time: "19:30" },
  },
};
