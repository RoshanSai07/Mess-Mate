import { Pressable, StyleSheet, Text, View } from "react-native";
import { FONT } from "../constants/typography";
import { MessType } from "../types/menu";
import { useTheme } from "../hooks/useTheme";

const MESS_TYPES: MessType[] = ["Veg & Non-Veg", "Special"];

interface Props {
  selected: MessType | null;
  onSelect: (type: MessType) => void;
}

export default function MessTypeSelector({ selected, onSelect }: Props) {
  const { colors } = useTheme();

  return (
    <View style={styles.row}>
      {MESS_TYPES.map((type) => {
        const active = selected === type;

        return (
          <Pressable
            key={type}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(type)}
            style={({ pressed }) => [
              styles.option,
              {
                backgroundColor: active ? colors.accentSoft : colors.surface,
                borderColor: active ? colors.accent : colors.border,
                opacity: pressed ? 0.78 : 1,
              },
            ]}
          >
            <View
              style={[
                styles.indicator,
                {
                  borderColor: active ? colors.accent : colors.textMuted,
                },
              ]}
            >
              {active ? (
                <View
                  style={[
                    styles.indicatorFill,
                    { backgroundColor: colors.accent },
                  ]}
                />
              ) : null}
            </View>
            <Text
              style={[
                styles.label,
                { color: active ? colors.text : colors.textSecondary },
              ]}
            >
              {type}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 10,
  },
  option: {
    flex: 1,
    minHeight: 60,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },
  indicator: {
    width: 17,
    height: 17,
    borderWidth: 1.4,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  indicatorFill: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  label: {
    fontFamily: FONT.semibold,
    fontSize: 13,
  },
});
