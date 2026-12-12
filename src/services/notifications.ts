import * as Notifications from "expo-notifications";
import {
  AndroidImportance,
  AndroidNotificationPriority,
  IosAuthorizationStatus,
  SchedulableTriggerInputTypes,
} from "expo-notifications";
import { AppState, Platform } from "react-native";

import { getMealScheduleError, MEALS } from "../constants/meals";
import { MealType, MessType, WeeklyMenu } from "../types/menu";
import { MealReminderPreference } from "../types/settings";
import { getMenus, getMessType, getUserPreferences } from "./storage";

const APP_ID = "messmate.meal-reminders";
const CHANNEL_ID = "meal-reminders";

const MENU_PREVIEW_LIMIT = 6;
const IOS_PENDING_NOTIFICATION_LIMIT = 64;

type NotificationStage = "before" | "start" | "ending";

export interface MealNotificationData extends Record<string, unknown> {
  appId: typeof APP_ID;
  kind: "meal-event";
  notificationKey: string;
  menuId: string;
  messType: MessType;
  mealType: MealType;
  date: string;
  stage: NotificationStage;
  scheduledAt: number;
  endAt: number;
}

export type ReminderPermissionResult =
  | { granted: true }
  | {
      granted: false;
      reason: "notifications" | "exact-alarm" | "unsupported";
    };

interface PlannedNotification {
  key: string;
  mealType: MealType;
  date: string;
  stage: NotificationStage;
  at: Date;
  endAt: number;
  offsetMinutes: number;
}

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

function isNotificationStage(value: unknown): value is NotificationStage {
  return value === "before" || value === "start" || value === "ending";
}

function parseMealNotificationData(
  value: unknown,
): MealNotificationData | null {
  if (typeof value !== "object" || value === null) return null;

  const data = value as Record<string, unknown>;

  if (
    data.appId !== APP_ID ||
    data.kind !== "meal-event" ||
    typeof data.notificationKey !== "string" ||
    typeof data.menuId !== "string" ||
    !isMessType(data.messType) ||
    !isMealType(data.mealType) ||
    !isNotificationStage(data.stage) ||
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

// Also recognises old reminders and snoozes,
// so they can be removed during migration.
function isOwnedNotification(
  request: Notifications.NotificationRequest,
): boolean {
  const data = request.content.data;

  return (
    typeof data === "object" &&
    data !== null &&
    (data as Record<string, unknown>).appId === APP_ID
  );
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

  if (!parts || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    return null;
  }

  const [year, month, day] = parts;
  const [hour, minute] = time.split(":").map(Number);

  return new Date(year, month - 1, day, hour, minute, 0, 0);
}

function notificationKey(
  menuId: string,
  messType: MessType,
  mealType: MealType,
  date: string,
  stage: NotificationStage,
): string {
  return [
    APP_ID,
    encodeURIComponent(menuId),
    encodeURIComponent(messType),
    mealType,
    date,
    stage,
  ].join(":");
}

function getMenuPreview(
  menu: WeeklyMenu,
  date: string,
  mealType: MealType,
): string {
  const day = menu.days.find((item) => item.date === date);
  const meal = day?.meals.find((item) => item.type === mealType);

  const items = (meal?.items ?? []).map((item) => item.trim()).filter(Boolean);

  if (items.length === 0) {
    return "Check today's menu for what's being served.";
  }

  const visibleItems = items.slice(0, MENU_PREVIEW_LIMIT);
  const remaining = items.length - visibleItems.length;

  const preview = visibleItems.join(" • ");

  return remaining > 0 ? `${preview} +${remaining} more` : preview;
}

function getNotificationMessage(
  stage: NotificationStage,
  mealLabel: string,
  preview: string,
  offsetMinutes: number,
): { title: string; body: string } {
  switch (stage) {
    case "before":
      return {
        title: `${mealLabel} starts soon`,
        body: `In ${offsetMinutes} min · ${preview}`,
      };

    case "start":
      return {
        title: `${mealLabel} time`,
        body: preview,
      };

    case "ending":
      return {
        title: `${mealLabel} ends soon`,
        body: `${offsetMinutes} min left · ${preview}`,
      };
  }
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
      description: "Reminders with a preview of your daily menu.",
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 180, 120, 180],
      lightColor: "#C9A84C",
      sound: "default",
    });
  }
}

export async function requestMealReminderPermissions(): Promise<ReminderPermissionResult> {
  if (Platform.OS === "web") {
    return { granted: false, reason: "unsupported" };
  }

  await configureNotificationInfrastructure();

  let permissions = await Notifications.getPermissionsAsync();

  if (!canShowNotifications(permissions)) {
    permissions = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: false,
        allowSound: true,
      },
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

async function hasSchedulingPermission(): Promise<boolean> {
  const permissions = await Notifications.getPermissionsAsync();

  if (!canShowNotifications(permissions)) return false;

  if (Platform.OS === "android") {
    try {
      const exactAlarm = await Notifications.getExactAlarmPermissionsAsync();

      return exactAlarm.granted;
    } catch (error) {
      console.error(
        "Could not verify exact-alarm access while reconciling:",
        error,
      );
      return false;
    }
  }

  return true;
}

function makeNotificationContent(
  data: MealNotificationData,
  menu: WeeklyMenu,
  mealLabel: string,
  offsetMinutes: number,
): Notifications.NotificationContentInput {
  const preview = getMenuPreview(menu, data.date, data.mealType);

  const message = getNotificationMessage(
    data.stage,
    mealLabel,
    preview,
    offsetMinutes,
  );

  return {
    title: message.title,
    body: message.body,
    data,
    sound: true,
    priority: AndroidNotificationPriority.HIGH,
    threadIdentifier: `${data.mealType}-${data.date}`,
  };
}

function makeTrigger(date: Date): Notifications.DateTriggerInput {
  return {
    type: SchedulableTriggerInputTypes.DATE,
    date,
    ...(Platform.OS === "android"
      ? {
          channelId: CHANNEL_ID,
          delivery: "alarmClock" as const,
        }
      : {}),
  };
}

async function scheduleMealNotification(
  menu: WeeklyMenu,
  messType: MessType,
  reminder: PlannedNotification,
) {
  const meal = MEALS.find(({ type }) => type === reminder.mealType);

  if (!meal) return;

  const data: MealNotificationData = {
    appId: APP_ID,
    kind: "meal-event",
    notificationKey: reminder.key,
    menuId: menu.id,
    messType,
    mealType: reminder.mealType,
    date: reminder.date,
    stage: reminder.stage,
    scheduledAt: reminder.at.getTime(),
    endAt: reminder.endAt,
  };

  await Notifications.scheduleNotificationAsync({
    identifier: data.notificationKey,
    content: makeNotificationContent(
      data,
      menu,
      meal.label,
      reminder.offsetMinutes,
    ),
    trigger: makeTrigger(reminder.at),
  });
}

function getMealNotificationTimes(
  date: string,
  reminder: MealReminderPreference,
): {
  stage: NotificationStage;
  at: Date;
  offsetMinutes: number;
}[] {
  const startAt = dateAtLocalTime(date, reminder.startTime);
  const endAt = dateAtLocalTime(date, reminder.endTime);

  if (!startAt || !endAt) return [];

  const notificationTimes: {
    stage: NotificationStage;
    at: Date;
    offsetMinutes: number;
  }[] = [];

  if (reminder.beforeMealEnabled) {
    notificationTimes.push({
      stage: "before",
      at: new Date(startAt.getTime() - reminder.beforeMealMinutes * 60_000),
      offsetMinutes: reminder.beforeMealMinutes,
    });
  }

  if (reminder.mealTimeEnabled) {
    const reminderAt = dateAtLocalTime(date, reminder.reminderTime);
    if (!reminderAt) return [];
    notificationTimes.push({
      stage: "start",
      at: reminderAt,
      offsetMinutes: 0,
    });
  }

  if (reminder.endingSoonEnabled) {
    notificationTimes.push({
      stage: "ending",
      at: new Date(endAt.getTime() - reminder.endingSoonMinutes * 60_000),
      offsetMinutes: reminder.endingSoonMinutes,
    });
  }

  return notificationTimes;
}

function hasActiveMenuDate(menu: WeeklyMenu, date: string): boolean {
  return menu.days.some((day) => day.date === date);
}

async function cancelScheduled(requests: Notifications.NotificationRequest[]) {
  await Promise.all(
    requests.map(({ identifier }) =>
      Notifications.cancelScheduledNotificationAsync(identifier),
    ),
  );
}

// --------------------------------------------------
// Reconcile all scheduled meal notifications
// --------------------------------------------------

async function reconcileMealNotificationsNow(): Promise<void> {
  if (Platform.OS === "web") return;

  await configureNotificationInfrastructure();

  const [menus, selectedMessType, preferences, pending] = await Promise.all([
    getMenus(),
    getMessType(),
    getUserPreferences(),
    Notifications.getAllScheduledNotificationsAsync(),
  ]);

  // Include legacy snoozes/reminders so this update
  // removes old scheduled notifications too.
  const owned = pending.filter(isOwnedNotification);

  let messType = selectedMessType;

  if (!messType && menus) {
    messType = menus["Veg & Non-Veg"]
      ? "Veg & Non-Veg"
      : menus.Special
        ? "Special"
        : null;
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
    await cancelScheduled(owned);
    return;
  }

  const now = Date.now();

  const desired = new Map<string, PlannedNotification>();

  for (const meal of MEALS) {
    if (!enabledMeals.has(meal.type)) continue;

    const reminder = preferences.mealReminders[meal.type];
    const scheduleError = getMealScheduleError(
      meal.type,
      reminder,
      preferences.mealReminders,
    );

    if (scheduleError) {
      console.warn(
        `Skipping ${meal.type}: ${scheduleError}`,
      );
      continue;
    }

    for (const day of menu.days) {
      const endDate = dateAtLocalTime(day.date, reminder.endTime);
      const endAt = endDate?.getTime() ?? null;
      if (endAt === null || endAt <= now) continue;

      const notificationTimes = getMealNotificationTimes(day.date, reminder);

      for (const notification of notificationTimes) {
        const scheduledAt = notification.at.getTime();

        // Never schedule something in the past or at/after
        // the end of the meal.
        if (scheduledAt <= now || scheduledAt >= endAt) {
          continue;
        }

        const key = notificationKey(
          menu.id,
          messType,
          meal.type,
          day.date,
          notification.stage,
        );

        desired.set(key, {
          key,
          mealType: meal.type,
          date: day.date,
          stage: notification.stage,
          at: notification.at,
          endAt,
          offsetMinutes: notification.offsetMinutes,
        });
      }
    }
  }

  const plan = [...desired.values()].sort(
    (a, b) => a.at.getTime() - b.at.getTime(),
  );

  // iOS limits pending scheduled notifications.
  const unrelatedCount = pending.length - owned.length;

  const capacity =
    Platform.OS === "ios"
      ? Math.max(0, IOS_PENDING_NOTIFICATION_LIMIT - unrelatedCount)
      : Number.POSITIVE_INFINITY;

  if (plan.length > capacity) {
    console.warn(
      `Only ${capacity} upcoming meal notifications can be scheduled on iOS at this time.`,
    );
  }

  const limitedPlan = plan.slice(0, capacity);
  const planned = new Map(limitedPlan.map((item) => [item.key, item]));

  const retained = new Set<string>();
  const toCancel: Notifications.NotificationRequest[] = [];

  // Keep unchanged current notifications.
  // Cancel old snoozes, duplicates and outdated reminders.
  for (const request of owned) {
    const data = parseMealNotificationData(request.content.data);

    if (!data) {
      toCancel.push(request);
      continue;
    }

    const next = planned.get(data.notificationKey);
    const meal = MEALS.find(({ type }) => type === data.mealType);
    const expectedContent =
      next && meal
        ? makeNotificationContent(
            {
              ...data,
              scheduledAt: next.at.getTime(),
              endAt: next.endAt,
            },
            menu,
            meal.label,
            next.offsetMinutes,
          )
        : null;

    if (
      !next ||
      data.scheduledAt !== next.at.getTime() ||
      data.endAt !== next.endAt ||
      data.menuId !== menu.id ||
      data.messType !== messType ||
      data.stage !== next.stage ||
      !expectedContent ||
      request.content.title !== expectedContent.title ||
      request.content.body !== expectedContent.body ||
      retained.has(data.notificationKey)
    ) {
      toCancel.push(request);
      continue;
    }

    retained.add(data.notificationKey);
  }

  await cancelScheduled(toCancel);

  // Schedule only missing notifications.
  for (const [key, reminder] of planned) {
    if (retained.has(key)) continue;

    if (
      reminder.at.getTime() <= Date.now() ||
      reminder.at.getTime() >= reminder.endAt
    ) {
      continue;
    }

    await scheduleMealNotification(menu, messType, reminder);

    console.info(
      `Scheduled ${reminder.stage} ${reminder.mealType} notification for ${reminder.date} at ${reminder.at.toLocaleTimeString()}.`,
    );
  }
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

  const pending = await Notifications.getAllScheduledNotificationsAsync();

  const owned = pending.filter(isOwnedNotification);

  await cancelScheduled(owned);
}

// --------------------------------------------------
// Handle notification taps
// --------------------------------------------------

async function handleMealNotificationResponseNow(
  response: Notifications.NotificationResponse,
): Promise<MealNotificationData | null> {
  const data = parseMealNotificationData(
    response.notification.request.content.data,
  );

  if (!data) return null;

  if (
    response.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER &&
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
  if (Platform.OS === "web") {
    return () => undefined;
  }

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
      const data = parseMealNotificationData(notification.request.content.data);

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
