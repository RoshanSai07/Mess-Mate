import { View } from "react-native";
import { MEALS } from "../constants/meals";
import { Meal } from "../types/menu";
import MealCard from "./MealCard";

interface Props {
  meals: Meal[];
}

export default function MealSection({ meals }: Props) {
  return (
    <View>
      {MEALS.map((config) => {
        const meal = meals.find((m) => m.type === config.type);

        if (!meal) return null;
        console.log(config);
        return (
          <MealCard
            key={config.type}
            meal={meal}
            time={config.time}
            start={config.startTime}
            end={config.endTime}
          />
        );
      })}
    </View>
  );
}
