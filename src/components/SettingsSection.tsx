import { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { FONT } from "../constants/typography";
import { SPACING } from "../constants/theme";
import { useTheme } from "../hooks/useTheme";

interface Props {
  title: string;
  description?: string;
  children: ReactNode;
}

export default function SettingsSection({
  title,
  description,
  children,
}: Props) {
  const { colors } = useTheme();

  return (
    <View style={styles.section}>
      <Text style={[styles.title, { color: colors.textMuted }]}>{title}</Text>
      {description ? (
        <Text style={[styles.description, { color: colors.textSecondary }]}>
          {description}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: SPACING.section,
  },
  title: {
    fontFamily: FONT.bold,
    fontSize: 11,
    letterSpacing: 1.25,
    marginBottom: 12,
  },
  description: {
    fontFamily: FONT.body,
    fontSize: 13,
    lineHeight: 19,
    marginTop: -4,
    marginBottom: 14,
  },
});
