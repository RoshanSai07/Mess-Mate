import { MealType } from "../types/menu";

export const MEALS: {
  type: MealType;
  label: string;
  time: string;
}[] = [
  { type: "breakfast", label: "Breakfast", time: "7:30 AM" },
  { type: "lunch", label: "Lunch", time: "12:30 PM" },
  { type: "snacks", label: "Snacks", time: "4:30 PM" },
  { type: "dinner", label: "Dinner", time: "7:30 PM" },
];
