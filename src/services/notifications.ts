import {
  AndroidImportance,
  AndroidNotificationPriority,
  IosAuthorizationStatus,
  SchedulableTriggerInputTypes,
} from "expo-notifications";
import * as Notifications from "expo-notifications";
import { AppState, Platform } from "react-native";
import { isReminderTimeInMealWindow, MEALS } from "../constants/meals";
import { getUserPreferences, getMenus, getMessType } from "./storage";
import { MealType, MessType, WeeklyMenu } from "../types/menu";

const APP_ID = "messmate.meal-reminders";
const CHANNEL_ID = "meal-reminders";
const CATEGORY_ID = "meal-reminder-actions";
const SNOOZE_ACTIONS: Record<string, number> = {
  SNOOZE_5: 5,
  SNOOZE_10: 10,
  SNOOZE_15: 15,
  SNOOZE_30: 30,
};
const IOS_PENDING_NOTIFICATION_LIMIT = 64;

export interface MealNotificationData extends Record<string, unknown> {
  appId: typeof APP_ID;
  kind: "reminder" | "snooze";
  notificationKey: string;
  menuId: string;
  messType: MessType;
  mealType: MealType;
  date: string;
  scheduledAt: number;
  endAt: number;
}

export type ReminderPermissionResult =
  | { granted: true }
  | {
      granted: false;
      reason: "notifications" | "exact-alarm" | "unsupported";
    };

function isMealType(value: unknown): value is MealType {
  return (
    value === "breakfast" ||
    value === "lunch" ||
    value === "snacks" ||
    value === "dinner"
  );
}

function isMessType(value: unknown): value is MessType {
  return value === "Veg & Non-Veg" || value === "Special";
}

function parseMealNotificationData(
  value: unknown,
): MealNotificationData | null {
  if (typeof value !== "object" || value === null) return null;

  const data = value as Record<string, unknown>;
  if (
    data.appId !== APP_ID ||
    (data.kind !== "reminder" && data.kind !== "snooze") ||
    typeof data.notificationKey !== "string" ||
    typeof data.menuId !== "string" ||
    !isMessType(data.messType) ||
    !isMealType(data.mealType) ||
    typeof data.date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(data.date) ||
    typeof data.scheduledAt !== "number" ||
    !Number.isFinite(data.scheduledAt) ||
    typeof data.endAt !== "number" ||
    !Number.isFinite(data.endAt)
  ) {
    return null;
  }

  return data as MealNotificationData;
}

function localDateParts(date: string): [number, number, number] | null {
  const match = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(year, month - 1, day);
  if (
    check.getFullYear() !== year ||
    check.getMonth() !== month - 1 ||
    check.getDate() !== day
  ) {
    return null;
  }
  return [year, month, day];
}

function dateAtLocalTime(date: string, time: string): Date | null {
  const parts = localDateParts(date);
  if (!parts || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;

  const [year, month, day] = parts;
  const [hour, minute] = time.split(":").map(Number);
  return new Date(year, month - 1, day, hour, minute, 0, 0);
}

function notificationKey(
  menuId: string,
  messType: MessType,
  mealType: MealType,
  date: string,
  kind: MealNotificationData["kind"],
): string {
  return `${APP_ID}:${encodeURIComponent(menuId)}:${encodeURIComponent(messType)}:${mealType}:${date}:${kind}`;
}

function getMealEndAt(date: string, mealType: MealType): number | null {
  const meal = MEALS.find(({ type }) => type === mealType);
  const end = meal && dateAtLocalTime(date, meal.endTime);
  return end?.getTime() ?? null;
}

function canShowNotifications(
  permissions: Notifications.NotificationPermissionsStatus,
): boolean {
  return (
    permissions.granted ||
    (Platform.OS === "ios" &&
      permissions.ios?.status === IosAuthorizationStatus.PROVISIONAL)
  );
}

async function configureNotificationInfrastructure() {
  if (Platform.OS === "web") return;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: "Meal reminders",
      description: "Scheduled reminders for meals in your saved menu.",
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 180, 120, 180],
      lightColor: "#C9A84C",
      sound: "default",
    });
  }

  await Notifications.setNotificationCategoryAsync(CATEGORY_ID, [
    { identifier: "SNOOZE_5", buttonTitle: "Snooze 5 min", options: { opensAppToForeground: true } },
    { identifier: "SNOOZE_10", buttonTitle: "Snooze 10 min", options: { opensAppToForeground: true } },
    { identifier: "SNOOZE_15", buttonTitle: "Snooze 15 min", options: { opensAppToForeground: true } },
    { identifier: "SNOOZE_30", buttonTitle: "Snooze 30 min", options: { opensAppToForeground: true } },
    { identifier: "DONE", buttonTitle: "Done", options: { opensAppToForeground: true } },
  ]);
}

export async function requestMealReminderPermissions(): Promise<ReminderPermissionResult> {
  if (Platform.OS === "web") {
    return { granted: false, reason: "unsupported" };
  }

  await configureNotificationInfrastructure();

  let permissions = await Notifications.getPermissionsAsync();
  if (!canShowNotifications(permissions)) {
    permissions = await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowBadge: false, allowSound: true },
    });
  }

  if (!canShowNotifications(permissions)) {
    return { granted: false, reason: "notifications" };
  }

  if (Platform.OS === "android") {
    try {
      let exactAlarm = await Notifications.getExactAlarmPermissionsAsync();
      if (!exactAlarm.granted) {
        exactAlarm = await Notifications.requestExactAlarmPermissionsAsync();
      }
      if (!exactAlarm.granted) {
        return { granted: false, reason: "exact-alarm" };
      }
    } catch (error) {
      console.error("Could not verify exact-alarm access:", error);
      return { granted: false, reason: "exact-alarm" };
    }
  }

  return { granted: true };
}

function makeNotificationContent(
  data: MealNotificationData,
  title: string,
  body: string,
): Notifications.NotificationContentInput {
  return {
    title,
    body,
    data,
    categoryIdentifier: CATEGORY_ID,
    sound: true,
    priority: AndroidNotificationPriority.HIGH,
    threadIdentifier: `${data.mealType}-${data.date}`,
  };
}

function makeTrigger(date: Date): Notifications.DateTriggerInput {
  return {
    type: SchedulableTriggerInputTypes.DATE,
    date,
    ...(Platform.OS === "android" ? { channelId: CHANNEL_ID, delivery: "alarmClock" as const } : {}),
  };
}

async function scheduleMealReminder(
  menu: WeeklyMenu,
  messType: MessType,
  mealType: MealType,
  date: string,
  at: Date,
  endAt: number,
) {
  const meal = MEALS.find(({ type }) => type === mealType);
  if (!meal) return;

  const data: MealNotificationData = {
    appId: APP_ID,
    kind: "reminder",
    notificationKey: notificationKey(menu.id, messType, mealType, date, "reminder"),
    menuId: menu.id,
    messType,
    mealType,
    date,
    scheduledAt: at.getTime(),
    endAt,
  };

  await Notifications.scheduleNotificationAsync({
    identifier: data.notificationKey,
    content: makeNotificationContent(
      data,
      `${meal.label} reminder`,
      `It's time for ${meal.label.toLowerCase()}. This reminder expires at ${meal.endTime}.`,
    ),
    trigger: makeTrigger(at),
  });
}

function hasActiveMenuDate(menu: WeeklyMenu, date: string): boolean {
  return menu.days.some((day) => day.date === date);
}

function isValidSnooze(
  data: MealNotificationData,
  menu: WeeklyMenu,
  messType: MessType,
  enabledMeals: Set<MealType>,
  now: number,
): boolean {
  const endAt = getMealEndAt(data.date, data.mealType);
  return (
    data.kind === "snooze" &&
    data.menuId === menu.id &&
    data.messType === messType &&
    hasActiveMenuDate(menu, data.date) &&
    enabledMeals.has(data.mealType) &&
    endAt !== null &&
    data.endAt === endAt &&
    data.scheduledAt < endAt &&
    endAt > now
  );
}

async function hasSchedulingPermission(): Promise<boolean> {
  const permissions = await Notifications.getPermissionsAsync();
  if (!canShowNotifications(permissions)) return false;

  if (Platform.OS === "android") {
    try {
      const exactAlarm = await Notifications.getExactAlarmPermissionsAsync();
      return exactAlarm.granted;
    } catch (error) {
      console.error("Could not verify exact-alarm access while reconciling:", error);
      return false;
    }
  }
  return true;
}

async function cancelScheduled(
  requests: Notifications.NotificationRequest[],
) {
  await Promise.all(
    requests.map(({ identifier }) =>
      Notifications.cancelScheduledNotificationAsync(identifier),
    ),
  );
}

let expiryCleanupTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleExpiryCleanup(
  menu: WeeklyMenu,
  enabledMeals: Set<MealType>,
) {
  if (expiryCleanupTimer) clearTimeout(expiryCleanupTimer);
  expiryCleanupTimer = null;

  let nextEndAt: number | null = null;
  for (const day of menu.days) {
    for (const mealType of enabledMeals) {
      const endAt = getMealEndAt(day.date, mealType);
      if (endAt !== null && endAt > Date.now()) {
        nextEndAt =
          nextEndAt === null ? endAt : Math.min(nextEndAt, endAt);
      }
    }
  }
  if (nextEndAt === null) return;

  expiryCleanupTimer = setTimeout(() => {
    expiryCleanupTimer = null;
    void reconcileMealNotifications().catch((error) => {
      console.error("Could not clean up expired meal notifications:", error);
    });
  }, Math.max(1, nextEndAt - Date.now() + 50));
}

async function reconcileMealNotificationsNow(): Promise<void> {
  if (Platform.OS === "web") return;
  if (expiryCleanupTimer) clearTimeout(expiryCleanupTimer);
  expiryCleanupTimer = null;

  await configureNotificationInfrastructure();
  const [menus, selectedMessType, preferences, pending] = await Promise.all([
    getMenus(),
    getMessType(),
    getUserPreferences(),
    Notifications.getAllScheduledNotificationsAsync(),
  ]);
  const owned = pending
    .map((request) => ({
      request,
      data: parseMealNotificationData(request.content.data),
    }))
    .filter(
      (entry): entry is { request: Notifications.NotificationRequest; data: MealNotificationData } =>
        entry.data !== null,
    );

  let messType = selectedMessType;
  if (!messType && menus) {
    messType = menus["Veg & Non-Veg"] ? "Veg & Non-Veg" : menus.Special ? "Special" : null;
  }
  const menu = messType ? menus?.[messType] : null;
  const enabledMeals = new Set(
    MEALS.filter((meal) => preferences.mealReminders[meal.type].enabled).map(
      (meal) => meal.type,
    ),
  );

  if (
    !menu ||
    !messType ||
    enabledMeals.size === 0 ||
    !(await hasSchedulingPermission())
  ) {
    await cancelScheduled(owned.map(({ request }) => request));
    return;
  }

  const now = Date.now();
  const desired = new Map<
    string,
    { mealType: MealType; date: string; at: Date; endAt: number }
  >();

  for (const meal of MEALS) {
    if (!enabledMeals.has(meal.type)) continue;
    const reminder = preferences.mealReminders[meal.type];
    if (!isReminderTimeInMealWindow(meal.type, reminder.time)) {
      console.warn(
        `Skipping ${meal.type} notifications: reminder time "${reminder.time}" is outside its meal window.`,
      );
      continue;
    }

    for (const day of menu.days) {
      const at = dateAtLocalTime(day.date, reminder.time);
      const endAt = getMealEndAt(day.date, meal.type);
      if (!at || endAt === null || at.getTime() <= now || at.getTime() >= endAt) {
        continue;
      }
      desired.set(
        notificationKey(menu.id, messType, meal.type, day.date, "reminder"),
        { mealType: meal.type, date: day.date, at, endAt },
      );
    }
  }

  const validSnoozes = owned
    .filter(({ data }) =>
      isValidSnooze(data, menu, messType, enabledMeals, now),
    )
    .sort((first, second) => first.data.scheduledAt - second.data.scheduledAt);
  const planned = new Map<string, MealNotificationData>();
  for (const { data } of validSnoozes) {
    if (!planned.has(data.notificationKey)) planned.set(data.notificationKey, data);
  }

  const reminderPlan = [...desired.entries()]
    .map(([key, reminder]) => ({ key, ...reminder }))
    .sort((first, second) => first.at.getTime() - second.at.getTime());

  const unrelatedCount = pending.length - owned.length;
  const capacity =
    Platform.OS === "ios"
      ? Math.max(0, IOS_PENDING_NOTIFICATION_LIMIT - unrelatedCount)
      : Number.POSITIVE_INFINITY;
  const prioritizedSnoozes = [...planned.entries()].slice(0, capacity);
  planned.clear();
  for (const [key, data] of prioritizedSnoozes) planned.set(key, data);
  const remainingSlots = Math.max(0, capacity - planned.size);
  if (reminderPlan.length > remainingSlots) {
    console.warn(
      `The iOS pending-notification limit allows ${remainingSlots} additional meal reminders; the rest will be reconciled when the app is opened again.`,
    );
  }
  for (const reminder of reminderPlan.slice(0, remainingSlots)) {
    planned.set(reminder.key, {
      appId: APP_ID,
      kind: "reminder",
      notificationKey: reminder.key,
      menuId: menu.id,
      messType,
      mealType: reminder.mealType,
      date: reminder.date,
      scheduledAt: reminder.at.getTime(),
      endAt: reminder.endAt,
    });
  }

  const retained = new Set<string>();
  const toCancel: Notifications.NotificationRequest[] = [];
  for (const { request, data } of owned) {
    const plannedData = planned.get(data.notificationKey);
    if (
      !plannedData ||
      data.scheduledAt !== plannedData.scheduledAt ||
      data.endAt !== plannedData.endAt ||
      data.menuId !== plannedData.menuId ||
      data.messType !== plannedData.messType ||
      retained.has(data.notificationKey)
    ) {
      toCancel.push(request);
      continue;
    }
    retained.add(data.notificationKey);
  }
  await cancelScheduled(toCancel);

  for (const [key, data] of planned) {
    if (retained.has(key) || data.kind === "snooze") continue;
    if (data.scheduledAt <= Date.now() || data.scheduledAt >= data.endAt) {
      continue;
    }
    const at = new Date(data.scheduledAt);
    await scheduleMealReminder(
      menu,
      messType,
      data.mealType,
      data.date,
      at,
      data.endAt,
    );
    console.info(
      `Scheduled ${data.mealType} reminder for ${data.date} at ${at.toLocaleTimeString()}.`,
    );
  }

  scheduleExpiryCleanup(menu, enabledMeals);
}

let notificationWorkQueue: Promise<void> = Promise.resolve();

function serializeNotificationWork<T>(work: () => Promise<T>): Promise<T> {
  const next = notificationWorkQueue.then(work, work);
  notificationWorkQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

export function reconcileMealNotifications(): Promise<void> {
  return serializeNotificationWork(reconcileMealNotificationsNow);
}

export async function scheduleMealNotifications(): Promise<void> {
  await reconcileMealNotifications();
}

export async function cancelMealNotifications(): Promise<void> {
  if (Platform.OS === "web") return;
  if (expiryCleanupTimer) clearTimeout(expiryCleanupTimer);
  expiryCleanupTimer = null;
  const pending = await Notifications.getAllScheduledNotificationsAsync();
  const owned = pending.filter((request) =>
    parseMealNotificationData(request.content.data),
  );
  await cancelScheduled(owned);
}

async function cancelMealDateNotifications(
  mealType: MealType,
  date: string,
  kind?: MealNotificationData["kind"],
) {
  const pending = await Notifications.getAllScheduledNotificationsAsync();
  const matching = pending.filter((request) => {
    const candidate = parseMealNotificationData(request.content.data);
    return (
      candidate?.mealType === mealType &&
      candidate.date === date &&
      (!kind || candidate.kind === kind)
    );
  });
  await cancelScheduled(matching);
}

async function scheduleSnooze(
  data: MealNotificationData,
  minutes: number,
): Promise<void> {
  await cancelMealDateNotifications(data.mealType, data.date, "snooze");

  const [menus, selectedMessType, preferences] = await Promise.all([
    getMenus(),
    getMessType(),
    getUserPreferences(),
  ]);
  const now = Date.now();
  const endAt = getMealEndAt(data.date, data.mealType);
  const scheduledAt = now + minutes * 60_000;
  const activeMessType =
    selectedMessType ??
    (menus?.["Veg & Non-Veg"]
      ? "Veg & Non-Veg"
      : menus?.Special
        ? "Special"
        : null);
  const activeMenu = activeMessType ? menus?.[activeMessType] : null;
  const reminderEnabled =
    preferences.mealReminders[data.mealType].enabled;
  if (
    endAt === null ||
    scheduledAt >= endAt ||
    now >= endAt ||
    activeMessType !== data.messType ||
    activeMenu?.id !== data.menuId ||
    !activeMenu ||
    !hasActiveMenuDate(activeMenu, data.date) ||
    !reminderEnabled ||
    endAt !== data.endAt
  ) {
    console.info(
      `Snooze skipped for ${data.mealType} on ${data.date}; the menu, preference, or meal window is no longer active.`,
    );
    return;
  }

  const meal = MEALS.find(({ type }) => type === data.mealType);
  if (!meal) return;
  const nextData: MealNotificationData = {
    ...data,
    kind: "snooze",
    notificationKey: notificationKey(
      data.menuId,
      data.messType,
      data.mealType,
      data.date,
      "snooze",
    ),
    scheduledAt,
    endAt,
  };

  await Notifications.scheduleNotificationAsync({
    identifier: nextData.notificationKey,
    content: makeNotificationContent(
      nextData,
      `${meal.label} reminder`,
      `Your ${meal.label.toLowerCase()} reminder is snoozed. This reminder expires at ${meal.endTime}.`,
    ),
    trigger: makeTrigger(new Date(scheduledAt)),
  });
  console.info(
    `Snoozed ${data.mealType} reminder for ${minutes} minutes on ${data.date}.`,
  );
}

async function handleMealNotificationResponseNow(
  response: Notifications.NotificationResponse,
): Promise<MealNotificationData | null> {
  const data = parseMealNotificationData(
    response.notification.request.content.data,
  );
  if (!data) return null;

  const action = response.actionIdentifier;
  if (action === "DONE") {
    await cancelMealDateNotifications(data.mealType, data.date);
    await Notifications.dismissNotificationAsync(
      response.notification.request.identifier,
    );
    console.info(`Handled ${data.mealType} reminder for ${data.date}.`);
    return null;
  }

  const snoozeMinutes = SNOOZE_ACTIONS[action];
  if (snoozeMinutes) {
    await scheduleSnooze(data, snoozeMinutes);
    await Notifications.dismissNotificationAsync(
      response.notification.request.identifier,
    );
    return null;
  }

  if (
    action === Notifications.DEFAULT_ACTION_IDENTIFIER &&
    data.endAt > Date.now()
  ) {
    return data;
  }

  return null;
}

export function handleMealNotificationResponse(
  response: Notifications.NotificationResponse,
): Promise<MealNotificationData | null> {
  return serializeNotificationWork(() =>
    handleMealNotificationResponseNow(response),
  );
}

export function observeAppStateForReminderReconciliation(
  onError: (error: unknown) => void,
) {
  if (Platform.OS === "web") return () => undefined;

  const subscription = AppState.addEventListener("change", (state) => {
    if (state === "active") {
      void reconcileMealNotifications().catch(onError);
    }
  });
  return () => subscription.remove();
}

export async function initializeMealNotifications(): Promise<void> {
  if (Platform.OS === "web") return;
  await configureNotificationInfrastructure();
  await reconcileMealNotifications();
}

if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
      const data = parseMealNotificationData(
        notification.request.content.data,
      );
      const withinMealWindow = !data || Date.now() < data.endAt;
      return {
        shouldShowBanner: withinMealWindow,
        shouldShowList: withinMealWindow,
        shouldPlaySound: withinMealWindow,
        shouldSetBadge: false,
      };
    },
  });
}
