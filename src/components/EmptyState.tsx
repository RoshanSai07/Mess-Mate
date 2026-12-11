import { StyleSheet, Text, View } from "react-native";
import { FONT } from "../constants/typography";
import { useTheme } from "../hooks/useTheme";

interface Props {
  title: string;
  description: string;
  children?: React.ReactNode;
}

export default function EmptyState({ title, description, children }: Props) {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { borderColor: colors.border }]}>
      <View style={[styles.rule, { backgroundColor: colors.accent }]} />
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.description, { color: colors.textSecondary }]}>
        {description}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 22,
    overflow: "hidden",
  },
  rule: {
    width: 30,
    height: 3,
    borderRadius: 2,
    marginBottom: 18,
  },
  title: {
    fontFamily: FONT.heading,
    fontSize: 20,
  },
  description: {
    fontFamily: FONT.body,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 18,
  },
});
