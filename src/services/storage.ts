import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  DEFAULT_REMINDER_TIMES,
  isValidClockTime,
  MEALS,
} from "../constants/meals";
import { DEFAULT_USER_PREFERENCES } from "../constants/preferences";
import {
  ImportedMenus,
  MealType,
  MessType,
  SavedMenus,
  WeeklyMenu,
} from "../types/menu";
import {
  AppearanceMode,
  MealNotificationChoice,
  UserPreferences,
} from "../types/settings";

const MENU_KEY = "@mess_menu";
const MESS_KEY = "@mess_type";
const PREFERENCES_KEY = "@messmate_preferences";

const APPEARANCE_MODES: AppearanceMode[] = ["system", "light", "dark"];

function isMealNotificationChoice(
  value: unknown,
): value is MealNotificationChoice {
  return value === "before" || value === "custom" || value === "off";
}

function isMessType(value: unknown): value is MessType {
  return value === "Veg & Non-Veg" || value === "Special";
}

function isWeeklyMenu(value: unknown): value is WeeklyMenu {
  if (typeof value !== "object" || value === null) return false;

  const menu = value as Record<string, unknown>;
  return (
    typeof menu.id === "string" &&
    typeof menu.name === "string" &&
    isMessType(menu.messType) &&
    typeof menu.month === "number" &&
    typeof menu.year === "number" &&
    Array.isArray(menu.days)
  );
}

export async function saveMenus(menus: ImportedMenus) {
  await AsyncStorage.setItem(MENU_KEY, JSON.stringify(menus));
}

export async function getMenus(): Promise<SavedMenus | null> {
  const data = await AsyncStorage.getItem(MENU_KEY);
  if (!data) return null;

  const stored: unknown = JSON.parse(data);
  if (isWeeklyMenu(stored)) {
    return { [stored.messType]: stored };
  }
  if (typeof stored !== "object" || stored === null) {
    throw new Error("The saved menu data is invalid.");
  }

  const collection = stored as Partial<Record<MessType, unknown>>;
  const menus: SavedMenus = {};

  for (const type of ["Veg & Non-Veg", "Special"] as const) {
    const candidate = collection[type];
    if (candidate === undefined) continue;

    if (!isWeeklyMenu(candidate) || candidate.messType !== type) {
      throw new Error(`The saved "${type}" menu data is invalid.`);
    }

    menus[type] = candidate;
  }

  return Object.keys(menus).length ? menus : null;
}

export async function deleteMenu() {
  await AsyncStorage.removeItem(MENU_KEY);
}

export async function saveMessType(type: MessType) {
  await AsyncStorage.setItem(MESS_KEY, type);
}

export async function getMessType(): Promise<MessType | null> {
  const value = await AsyncStorage.getItem(MESS_KEY);

  return isMessType(value) ? value : null;
}

export async function getUserPreferences(): Promise<UserPreferences> {
  const data = await AsyncStorage.getItem(PREFERENCES_KEY);
  if (!data) return DEFAULT_USER_PREFERENCES;

  const parsed: unknown = JSON.parse(data);
  const stored =
    typeof parsed === "object" && parsed !== null
      ? (parsed as Record<string, unknown>)
      : {};
  const savedReminders =
    typeof stored.mealReminders === "object" && stored.mealReminders !== null
      ? (stored.mealReminders as Record<string, unknown>)
      : {};
  const appearance =
    typeof stored.appearance === "string" &&
    APPEARANCE_MODES.includes(stored.appearance as AppearanceMode)
      ? (stored.appearance as AppearanceMode)
      : DEFAULT_USER_PREFERENCES.appearance;
  const readReminder = (mealType: MealType) => {
    const rawSaved = savedReminders[mealType];
    const saved =
      typeof rawSaved === "object" && rawSaved !== null
        ? (rawSaved as Record<string, unknown>)
        : {};
    const fallback = DEFAULT_USER_PREFERENCES.mealReminders[mealType];
    const startCandidate = isValidClockTime(saved.startTime)
      ? saved.startTime
      : fallback.startTime;
    const endCandidate = isValidClockTime(saved.endTime)
      ? saved.endTime
      : fallback.endTime;
    const hasValidWindow = startCandidate < endCandidate;
    const startTime = hasValidWindow ? startCandidate : fallback.startTime;
    const endTime = hasValidWindow ? endCandidate : fallback.endTime;
    const legacyTime = saved.time;
    const reminderTime = isValidClockTime(saved.reminderTime)
      ? saved.reminderTime
      : isValidClockTime(legacyTime)
        ? legacyTime
        : DEFAULT_REMINDER_TIMES[mealType];
    const hasLegacyChoice =
      "enabled" in saved ||
      "beforeMealEnabled" in saved ||
      "mealTimeEnabled" in saved ||
      "endingSoonEnabled" in saved;
    const notificationChoice = isMealNotificationChoice(
      saved.notificationChoice,
    )
      ? saved.notificationChoice
      : !hasLegacyChoice
        ? fallback.notificationChoice
        : saved.enabled !== true
          ? "off"
          : saved.mealTimeEnabled === true
            ? "custom"
            : saved.beforeMealEnabled === true
              ? "before"
              : "off";

    return {
      startTime,
      endTime,
      notificationChoice,
      reminderTime,
    };
  };

  const preferences: UserPreferences = {
    ...DEFAULT_USER_PREFERENCES,
    ...stored,
    displayName:
      typeof stored.displayName === "string" ? stored.displayName : "",
    appearance,
    mealReminders: {
      breakfast: readReminder("breakfast"),
      lunch: readReminder("lunch"),
      snacks: readReminder("snacks"),
      dinner: readReminder("dinner"),
    },
  };

  const needsScheduleMigration = MEALS.some((meal) => {
    const saved = savedReminders[meal.type];
    if (typeof saved !== "object" || saved === null) return true;

    const fields = saved as Record<string, unknown>;
    return (
      !isValidClockTime(fields.startTime) ||
      !isValidClockTime(fields.endTime) ||
      !isMealNotificationChoice(fields.notificationChoice) ||
      !isValidClockTime(fields.reminderTime) ||
      "enabled" in fields ||
      "beforeMealEnabled" in fields ||
      "mealTimeEnabled" in fields ||
      "endingSoonEnabled" in fields ||
      "beforeMealMinutes" in fields ||
      "endingSoonMinutes" in fields
    );
  });

  if (needsScheduleMigration) {
    try {
      await AsyncStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
    } catch (error) {
      console.error("Could not persist reminder preference migration:", error);
    }
  }

  return preferences;
}

export async function saveUserPreferences(preferences: UserPreferences) {
  await AsyncStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
}

export async function deleteUserPreferences() {
  await AsyncStorage.removeItem(PREFERENCES_KEY);
}
