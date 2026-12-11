export type MealType = "breakfast" | "lunch" | "snacks" | "dinner";

export type MessType = "Veg & Non-Veg" | "Special";

export interface Meal {
  type: MealType;
  items: string[];
}

export interface DailyMenu {
  date: string;
  meals: Meal[];
}

export interface WeeklyMenu {
  id: string;
  name: string;
  messType: MessType;
  month: number;
  year: number;
  days: DailyMenu[];
}

export type SavedMenus = Partial<Record<MessType, WeeklyMenu>>;
export type ImportedMenus = Record<MessType, WeeklyMenu>;
