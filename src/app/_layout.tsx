import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
} from "@expo-google-fonts/dm-sans";
import {
  Manrope_700Bold,
  Manrope_800ExtraBold,
} from "@expo-google-fonts/manrope";
import { useFonts } from "expo-font";
import { router, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { ActivityIndicator, Platform, StyleSheet, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import ThemeProvider from "../components/ThemeProvider";
import { useTheme } from "../hooks/useTheme";
import {
  addMealNotificationResponseListener,
  clearLastMealNotificationResponse,
  getLastMealNotificationResponse,
  handleMealNotificationResponse,
  initializeMealNotifications,
  MealNotificationResponse,
  observeAppStateForReminderReconciliation,
} from "../services/notifications";

function RootNavigator() {
  const { colors, colorMode, preferencesLoaded } = useTheme();
  const [fontsLoaded, fontError] = useFonts({
    "DMSans-Regular": DMSans_400Regular,
    "DMSans-Medium": DMSans_500Medium,
    "DMSans-SemiBold": DMSans_600SemiBold,
    "DMSans-Bold": DMSans_700Bold,
    "Manrope-Bold": Manrope_700Bold,
    "Manrope-ExtraBold": Manrope_800ExtraBold,
  });

  useEffect(() => {
    if (
      Platform.OS === "web" ||
      !preferencesLoaded ||
      (!fontsLoaded && !fontError)
    ) {
      return;
    }

    let active = true;
    const processedResponses = new Set<string>();
    const processResponse = async (response: MealNotificationResponse) => {
      const responseKey = `${response.notification.request.identifier}:${response.actionIdentifier}`;
      if (processedResponses.has(responseKey)) return;
      processedResponses.add(responseKey);

      try {
        const data = await handleMealNotificationResponse(response);
        if (active && data) {
          router.push({ pathname: "/menu", params: { date: data.date } });
        }
      } catch (error) {
        console.error("Could not handle meal notification action:", error);
      } finally {
        try {
          await clearLastMealNotificationResponse();
        } catch (error) {
          console.error(
            "Could not clear the handled notification response:",
            error,
          );
        }
      }
    };

    const responseSubscription = addMealNotificationResponseListener(
      (response) => {
        void processResponse(response);
      },
    );
    const removeAppStateObserver = observeAppStateForReminderReconciliation(
      (error) => console.error("Could not reconcile meal reminders:", error),
    );

    void initializeMealNotifications().catch((error) => {
      console.error("Could not initialize meal notifications:", error);
    });

    const lastResponse = getLastMealNotificationResponse();
    if (lastResponse) void processResponse(lastResponse);

    return () => {
      active = false;
      responseSubscription.remove();
      removeAppStateObserver();
    };
  }, [fontError, fontsLoaded, preferencesLoaded]);

  useEffect(() => {
    if (fontError) {
      console.error("Could not load the app fonts:", fontError);
    }
  }, [fontError]);

  if (!preferencesLoaded || (!fontsLoaded && !fontError)) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.background }]}>
        <StatusBar style={colorMode === "dark" ? "light" : "dark"} />
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar style={colorMode === "dark" ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: "none",
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <RootNavigator />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
