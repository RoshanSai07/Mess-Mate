import type { MealType, MessType } from "../types/menu";
import type { MealNotificationChoice } from "../types/settings";

export interface MealNotificationData extends Record<string, unknown> {
  appId: "messmate.meal-reminders";
  kind: "meal-event";
  notificationKey: string;
  menuId: string;
  messType: MessType;
  mealType: MealType;
  date: string;
  notificationChoice: Exclude<MealNotificationChoice, "off">;
  scheduledAt: number;
}

export interface MealNotificationResponse {
  actionIdentifier: string;
  notification: {
    request: {
      identifier: string;
    };
  };
}

export type ReminderPermissionResult =
  | { granted: true }
  | {
      granted: false;
      reason: "notifications" | "exact-alarm" | "unsupported";
    };

export function reconcileMealNotifications(): Promise<void> {
  return Promise.resolve();
}

export function addMealNotificationResponseListener(
  _listener: (response: MealNotificationResponse) => void,
): { remove: () => void } {
  return { remove: () => undefined };
}

export function getLastMealNotificationResponse(): MealNotificationResponse | null {
  return null;
}

export async function clearLastMealNotificationResponse(): Promise<void> {
  return;
}

export async function scheduleMealNotifications(): Promise<void> {
  return;
}

export async function cancelMealNotifications(): Promise<void> {
  return;
}

export async function requestMealReminderPermissions(): Promise<ReminderPermissionResult> {
  return { granted: false, reason: "unsupported" };
}

export async function handleMealNotificationResponse(
  _response: unknown,
): Promise<MealNotificationData | null> {
  return null;
}

export function observeAppStateForReminderReconciliation(
  _onError: (error: unknown) => void,
): () => void {
  return () => undefined;
}

export async function initializeMealNotifications(): Promise<void> {
  return;
}
