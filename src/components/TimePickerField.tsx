import { DateTimePicker } from "@expo/ui/community/datetime-picker";
import { useState } from "react";
import {
  Modal,
  Platform,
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

function dateFromTime(time: string): Date {
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(2000, 0, 1, hours, minutes, 0, 0);
}

function timeFromDate(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export default function TimePickerField({ label, value, onChange }: Props) {
  const { colors, colorMode } = useTheme();
  const [visible, setVisible] = useState(false);
  const [pendingDate, setPendingDate] = useState(() => dateFromTime(value));

  function openPicker() {
    setPendingDate(dateFromTime(value));
    setVisible(true);
  }

  function handleValueChange(_event: unknown, date: Date) {
    setPendingDate(date);

    if (Platform.OS === "android") {
      onChange(timeFromDate(date));
      setVisible(false);
    }
  }

  return (
    <>
      <View style={styles.field}>
        <Text style={[styles.label, { color: colors.textMuted }]}>{label}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}, ${value}`}
          onPress={openPicker}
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

      {visible && Platform.OS === "android" ? (
        <DateTimePicker
          value={pendingDate}
          mode="time"
          display="default"
          presentation="dialog"
          is24Hour
          accentColor={colors.accent}
          themeVariant={colorMode}
          positiveButton={{ label: "Done" }}
          negativeButton={{ label: "Cancel" }}
          onValueChange={handleValueChange}
          onDismiss={() => setVisible(false)}
        />
      ) : null}

      {Platform.OS === "ios" ? (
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
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.dialogTitle, { color: colors.text }]}>
                {label}
              </Text>
              <DateTimePicker
                value={pendingDate}
                mode="time"
                display="spinner"
                presentation="inline"
                is24Hour
                accentColor={colors.accent}
                themeVariant={colorMode}
                onValueChange={handleValueChange}
              />
              <View style={styles.actions}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setVisible(false)}
                  style={styles.action}
                >
                  <Text
                    style={[styles.actionText, { color: colors.textMuted }]}
                  >
                    Cancel
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    onChange(timeFromDate(pendingDate));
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
      ) : null}
    </>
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
    marginBottom: 8,
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 22,
    paddingTop: 4,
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
