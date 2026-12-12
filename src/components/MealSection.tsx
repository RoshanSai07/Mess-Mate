import { View } from "react-native";
import { MEALS } from "../constants/meals";
import { useTheme } from "../hooks/useTheme";
import { Meal } from "../types/menu";
import MealCard from "./MealCard";

interface Props {
  meals: Meal[];
}

export default function MealSection({ meals }: Props) {
  const { preferences } = useTheme();

  return (
    <View>
      {MEALS.map((config) => {
        const meal = meals.find((m) => m.type === config.type);

        if (!meal) return null;
        const schedule = preferences.mealReminders[config.type];
        return (
          <MealCard
            key={config.type}
            meal={meal}
            start={schedule.startTime}
            end={schedule.endTime}
          />
        );
      })}
    </View>
  );
}
