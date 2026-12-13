import * as Notifications from "expo-notifications";
import {
  AndroidImportance,
  AndroidNotificationPriority,
  IosAuthorizationStatus,
  SchedulableTriggerInputTypes,
} from "expo-notifications";
import { AppState, Platform } from "react-native";

import {
  BEFORE_MEAL_REMINDER_MINUTES,
  getMealScheduleError,
  MEALS,
} from "../constants/meals";
import { MealType, MessType, WeeklyMenu } from "../types/menu";
import {
  MealNotificationChoice,
  MealReminderPreference,
} from "../types/settings";
import { getMenus, getMessType, getUserPreferences } from "./storage";

const APP_ID = "messmate.meal-reminders";
const CHANNEL_ID = "meal-reminders";

const MENU_PREVIEW_LIMIT = 6;
const IOS_PENDING_NOTIFICATION_LIMIT = 64;

export interface MealNotificationData extends Record<string, unknown> {
  appId: typeof APP_ID;
  kind: "meal-event";
  notificationKey: string;
  menuId: string;
  messType: MessType;
  mealType: MealType;
  date: string;
  notificationChoice: Exclude<MealNotificationChoice, "off">;
  scheduledAt: number;
}

export type MealNotificationResponse = Notifications.NotificationResponse;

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
  notificationChoice: Exclude<MealNotificationChoice, "off">;
  at: Date;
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

function isScheduledChoice(
  value: unknown,
): value is Exclude<MealNotificationChoice, "off"> {
  return value === "before" || value === "custom";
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
    !isScheduledChoice(data.notificationChoice) ||
    typeof data.date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(data.date) ||
    typeof data.scheduledAt !== "number" ||
    !Number.isFinite(data.scheduledAt)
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
): string {
  return [
    APP_ID,
    encodeURIComponent(menuId),
    encodeURIComponent(messType),
    mealType,
    date,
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
  choice: Exclude<MealNotificationChoice, "off">,
  mealLabel: string,
  preview: string,
): { title: string; body: string } {
  switch (choice) {
    case "before":
      return {
        title: `${mealLabel} starts soon`,
        body: `In ${BEFORE_MEAL_REMINDER_MINUTES} min · ${preview}`,
      };

    case "custom":
      return {
        title: `${mealLabel} time`,
        body: preview,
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
      importance: AndroidImportance.HIGH,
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
): Notifications.NotificationContentInput {
  const preview = getMenuPreview(menu, data.date, data.mealType);

  const message = getNotificationMessage(
    data.notificationChoice,
    mealLabel,
    preview,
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
    notificationChoice: reminder.notificationChoice,
    scheduledAt: reminder.at.getTime(),
  };

  await Notifications.scheduleNotificationAsync({
    identifier: data.notificationKey,
    content: makeNotificationContent(data, menu, meal.label),
    trigger: makeTrigger(reminder.at),
  });
}

function getMealNotificationTimes(
  date: string,
  reminder: MealReminderPreference,
): {
  notificationChoice: Exclude<MealNotificationChoice, "off">;
  at: Date;
}[] {
  if (reminder.notificationChoice === "off") return [];

  if (reminder.notificationChoice === "custom") {
    const customTime = dateAtLocalTime(date, reminder.reminderTime);
    return customTime
      ? [{ notificationChoice: "custom", at: customTime }]
      : [];
  }

  const startAt = dateAtLocalTime(date, reminder.startTime);
  return startAt
    ? [
        {
          notificationChoice: "before",
          at: new Date(
            startAt.getTime() - BEFORE_MEAL_REMINDER_MINUTES * 60_000,
          ),
        },
      ]
    : [];
}

async function cancelScheduled(requests: Notifications.NotificationRequest[]) {
  await Promise.all(
    requests.map(({ identifier }) =>
      Notifications.cancelScheduledNotificationAsync(identifier),
    ),
  );
}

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

  const activeMeals = new Set(
    MEALS.filter(
      (meal) =>
        preferences.mealReminders[meal.type].notificationChoice !== "off",
    ).map((meal) => meal.type),
  );

  if (
    !menu ||
    !messType ||
    activeMeals.size === 0 ||
    !(await hasSchedulingPermission())
  ) {
    await cancelScheduled(owned);
    return;
  }

  const now = Date.now();

  const desired = new Map<string, PlannedNotification>();

  for (const meal of MEALS) {
    if (!activeMeals.has(meal.type)) continue;

    const reminder = preferences.mealReminders[meal.type];
    const scheduleError = getMealScheduleError(
      meal.type,
      reminder,
      preferences.mealReminders,
    );

    if (scheduleError) {
      console.warn(`Skipping ${meal.type}: ${scheduleError}`);
      continue;
    }

    for (const day of menu.days) {
      const notificationTimes = getMealNotificationTimes(day.date, reminder);

      for (const notification of notificationTimes) {
        const scheduledAt = notification.at.getTime();

        if (scheduledAt <= now) continue;

        const key = notificationKey(
          menu.id,
          messType,
          meal.type,
          day.date,
        );

        desired.set(key, {
          key,
          mealType: meal.type,
          date: day.date,
          notificationChoice: notification.notificationChoice,
          at: notification.at,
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
              notificationChoice: next.notificationChoice,
            },
            menu,
            meal.label,
          )
        : null;

    if (
      !next ||
      data.scheduledAt !== next.at.getTime() ||
      data.menuId !== menu.id ||
      data.messType !== messType ||
      data.notificationChoice !== next.notificationChoice ||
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

    if (reminder.at.getTime() <= Date.now()) {
      continue;
    }

    await scheduleMealNotification(menu, messType, reminder);

    console.info(
      `Scheduled ${reminder.mealType} notification for ${reminder.date} at ${reminder.at.toLocaleTimeString()}.`,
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

export function addMealNotificationResponseListener(
  listener: (response: MealNotificationResponse) => void,
) {
  return Notifications.addNotificationResponseReceivedListener(listener);
}

export function getLastMealNotificationResponse(): MealNotificationResponse | null {
  return Notifications.getLastNotificationResponse();
}

export function clearLastMealNotificationResponse(): Promise<void> {
  return Notifications.clearLastNotificationResponseAsync();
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

  return response.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER
    ? data
    : null;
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
    handleNotification: async () => {
      return {
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      };
    },
  });
}
