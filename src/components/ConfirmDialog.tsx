import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { RADIUS, SPACING } from "../constants/theme";
import { FONT } from "../constants/typography";
import { useTheme } from "../hooks/useTheme";

interface Props {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  destructive = false,
  busy = false,
  onConfirm,
  onCancel,
}: Props) {
  const { colors } = useTheme();
  const confirmColor = destructive ? colors.danger : colors.accentForeground;

  return (
    <Modal
      animationType="fade"
      transparent
      visible={visible}
      onRequestClose={onCancel}
    >
      <View style={styles.overlay}>
        <View
          accessibilityViewIsModal
          style={[
            styles.dialog,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
          <Text style={[styles.message, { color: colors.textSecondary }]}>
            {message}
          </Text>
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              onPress={onCancel}
              style={[styles.action, { borderColor: colors.border }]}
            >
              <Text style={[styles.cancel, { color: colors.textSecondary }]}>
                Cancel
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={onConfirm}
              disabled={busy}
              style={[
                styles.action,
                {
                  backgroundColor: destructive
                    ? colors.dangerSoft
                    : colors.accent,
                  borderColor: "transparent",
                  opacity: busy ? 0.6 : 1,
                },
              ]}
            >
              <Text style={[styles.confirm, { color: confirmColor }]}>
                {confirmLabel}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    padding: SPACING.xl,
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  dialog: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: SPACING.xl,
  },
  title: {
    fontFamily: FONT.heading,
    fontSize: 20,
  },
  message: {
    fontFamily: FONT.body,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 10,
  },
  actions: {
    flexDirection: "row",
    gap: SPACING.sm,
    marginTop: SPACING.xl,
  },
  action: {
    flex: 1,
    minHeight: 46,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  cancel: {
    fontFamily: FONT.semibold,
    fontSize: 14,
  },
  confirm: {
    fontFamily: FONT.bold,
    fontSize: 14,
  },
});
