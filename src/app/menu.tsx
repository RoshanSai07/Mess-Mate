import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import EmptyState from "../components/EmptyState";
import { NoticeKind } from "../components/FeedbackNotice";
import MenuExperience from "../components/MenuExperience";
import PrimaryButton from "../components/PrimaryButton";
import { useMenu } from "../hooks/useMenu";
import { useTheme } from "../hooks/useTheme";
import { MessType } from "../types/menu";

export default function MenuScreen() {
  const { colors, preferences } = useTheme();
  const { menus, messType, loading, error, selectMessType } = useMenu();
  const { date } = useLocalSearchParams<{ date?: string }>();
  const [notice, setNotice] = useState<{
    message: string;
    kind: NoticeKind;
  } | null>(null);

  async function changeMessType(type: MessType) {
    try {
      await selectMessType(type);
      setNotice({
        message: menus?.[type]
          ? `${type} selected. Showing its saved menu.`
          : `No ${type} menu has been saved yet.`,
        kind: menus?.[type] ? "success" : "info",
      });
    } catch (selectionError) {
      console.error("Could not save mess type:", selectionError);
      setNotice({
        message:
          "Your mess selection was saved, but meal reminders could not be updated.",
        kind: "error",
      });
    }
  }

  if (loading) {
    return (
      <SafeAreaView
        edges={["top", "bottom"]}
        style={[styles.center, { backgroundColor: colors.background }]}
      >
        <ActivityIndicator color={colors.accent} />
      </SafeAreaView>
    );
  }

  if (!menus || !messType) {
    return (
      <SafeAreaView
        edges={["top", "bottom"]}
        style={[styles.center, { backgroundColor: colors.background }]}
      >
        <EmptyState
          title={error ? "Menu unavailable" : "No menu uploaded"}
          description={
            error ??
            "Import your monthly Excel menu to browse meals by date."
          }
        >
          <PrimaryButton
            label="Return to home"
            onPress={() => router.replace("/")}
          />
        </EmptyState>
      </SafeAreaView>
    );
  }

  return (
    <MenuExperience
      key={typeof date === "string" ? date : "menu"}
      menus={menus}
      messType={messType}
      displayName={preferences.displayName}
      onSettingsPress={() => router.push("/settings")}
      onMessTypeChange={(type) => void changeMessType(type)}
      initialDate={typeof date === "string" ? date : undefined}
      onReplaceMenu={() => router.replace("/")}
      notice={notice}
      onDismissNotice={() => setNotice(null)}
    />
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
  },
});
