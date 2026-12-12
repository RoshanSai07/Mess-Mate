import { useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { FONT } from "../constants/typography";
import { useTheme } from "../hooks/useTheme";

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

function formatTime(hours: number, minutes: number): string {
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function parseTime(value: string): [number, number] {
  const [hours, minutes] = value.split(":").map(Number);
  return [hours, minutes];
}

export default function TimePickerField({ label, value, onChange }: Props) {
  const { colors } = useTheme();
  const [visible, setVisible] = useState(false);
  const [hours, setHours] = useState(() => parseTime(value)[0]);
  const [minutes, setMinutes] = useState(() => parseTime(value)[1]);

  function adjustHours(amount: number) {
    setHours((current) => (current + amount + 24) % 24);
  }

  function adjustMinutes(amount: number) {
    setMinutes((current) => (current + amount + 60) % 60);
  }

  return (
    <>
      <View style={styles.field}>
        <Text style={[styles.label, { color: colors.textMuted }]}>{label}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}, ${value}`}
          onPress={() => {
            const [nextHours, nextMinutes] = parseTime(value);
            setHours(nextHours);
            setMinutes(nextMinutes);
            setVisible(true);
          }}
          style={({ pressed }) => [
            styles.button,
            {
              backgroundColor: colors.surfaceRaised,
              borderColor: colors.border,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <Text style={[styles.value, { color: colors.text }]}>{value}</Text>
        </Pressable>
      </View>

      <Modal
        animationType="fade"
        transparent
        visible={visible}
        onRequestClose={() => setVisible(false)}
      >
        <View style={styles.overlay}>
          <Pressable
            accessibilityLabel="Close time picker"
            onPress={() => setVisible(false)}
            style={StyleSheet.absoluteFill}
          />
          <View
            style={[
              styles.dialog,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.dialogTitle, { color: colors.text }]}>
              {label}
            </Text>
            <View style={styles.pickers}>
              <TimePart
                label="HOUR"
                value={String(hours).padStart(2, "0")}
                onPrevious={() => adjustHours(-1)}
                onNext={() => adjustHours(1)}
                colors={colors}
              />
              <Text style={[styles.separator, { color: colors.textMuted }]}>
                :
              </Text>
              <TimePart
                label="MINUTE"
                value={String(minutes).padStart(2, "0")}
                onPrevious={() => adjustMinutes(-5)}
                onNext={() => adjustMinutes(5)}
                colors={colors}
              />
            </View>
            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setVisible(false)}
                style={styles.action}
              >
                <Text style={[styles.actionText, { color: colors.textMuted }]}>
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  onChange(formatTime(hours, minutes));
                  setVisible(false);
                }}
                style={styles.action}
              >
                <Text style={[styles.actionText, { color: colors.accent }]}>
                  Done
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

function TimePart({
  label,
  value,
  onPrevious,
  onNext,
  colors,
}: {
  label: string;
  value: string;
  onPrevious: () => void;
  onNext: () => void;
  colors: ReturnType<typeof useTheme>["colors"];
}) {
  return (
    <View style={styles.timePart}>
      <Text style={[styles.partLabel, { color: colors.textMuted }]}>
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Increase ${label.toLowerCase()}`}
        onPress={onNext}
        style={[styles.stepButton, { backgroundColor: colors.surfaceRaised }]}
      >
        <Text style={[styles.stepText, { color: colors.text }]}>+</Text>
      </Pressable>
      <Text style={[styles.partValue, { color: colors.text }]}>{value}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Decrease ${label.toLowerCase()}`}
        onPress={onPrevious}
        style={[styles.stepButton, { backgroundColor: colors.surfaceRaised }]}
      >
        <Text style={[styles.stepText, { color: colors.text }]}>−</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flex: 1,
    minWidth: 75,
    gap: 5,
  },
  label: {
    fontFamily: FONT.bold,
    fontSize: 9,
    letterSpacing: 0.5,
  },
  button: {
    minHeight: 40,
    borderWidth: 1,
    borderRadius: 5,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 5,
  },
  value: {
    fontFamily: FONT.semibold,
    fontSize: 13,
  },
  overlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 22,
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  dialog: {
    width: "100%",
    maxWidth: 360,
    borderWidth: 1,
    borderRadius: 10,
    padding: 16,
  },
  dialogTitle: {
    fontFamily: FONT.semibold,
    fontSize: 16,
    textAlign: "center",
    marginBottom: 16,
  },
  pickers: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  timePart: {
    alignItems: "center",
    gap: 8,
  },
  partLabel: {
    fontFamily: FONT.bold,
    fontSize: 9,
    letterSpacing: 0.6,
  },
  stepButton: {
    width: 52,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 5,
  },
  stepText: {
    fontFamily: FONT.medium,
    fontSize: 21,
    lineHeight: 24,
  },
  partValue: {
    fontFamily: FONT.heading,
    fontSize: 25,
    minWidth: 48,
    textAlign: "center",
  },
  separator: {
    fontFamily: FONT.heading,
    fontSize: 22,
    marginTop: 16,
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 22,
    paddingTop: 20,
  },
  action: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  actionText: {
    fontFamily: FONT.bold,
    fontSize: 13,
  },
});
