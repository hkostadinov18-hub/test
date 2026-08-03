import React from "react";
import { ActivityIndicator, View } from "react-native";
import { NavigationContainer, DarkTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useAuth } from "../context/AuthContext";
import LoginScreen from "../screens/LoginScreen";
import RegisterScreen from "../screens/RegisterScreen";
import CameraScreen from "../screens/CameraScreen";
import AnalysisResultScreen from "../screens/AnalysisResultScreen";
import DiaryScreen from "../screens/DiaryScreen";
import ProfileScreen from "../screens/ProfileScreen";
import type { AuthStackParamList, MainTabParamList, SnapStackParamList } from "./types";

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const SnapStack = createNativeStackNavigator<SnapStackParamList>();
const Tabs = createBottomTabNavigator<MainTabParamList>();

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Register" component={RegisterScreen} />
    </AuthStack.Navigator>
  );
}

function SnapNavigator() {
  return (
    <SnapStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: "#111827" },
        headerTintColor: "#F9FAFB",
      }}
    >
      <SnapStack.Screen name="Camera" component={CameraScreen} options={{ title: "Снимай храна" }} />
      <SnapStack.Screen
        name="AnalysisResult"
        component={AnalysisResultScreen}
        options={{ title: "Резултат" }}
      />
    </SnapStack.Navigator>
  );
}

function MainNavigator() {
  return (
    <Tabs.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: "#111827", borderTopColor: "#1F2937" },
        tabBarActiveTintColor: "#10B981",
        tabBarInactiveTintColor: "#6B7280",
      }}
    >
      <Tabs.Screen name="Snap" component={SnapNavigator} options={{ title: "Снимай" }} />
      <Tabs.Screen name="Diary" component={DiaryScreen} options={{ title: "Дневник" }} />
      <Tabs.Screen name="Profile" component={ProfileScreen} options={{ title: "Профил" }} />
    </Tabs.Navigator>
  );
}

const navigationDarkTheme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: "#111827", card: "#111827" },
};

export default function RootNavigator() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#111827" }}>
        <ActivityIndicator size="large" color="#10B981" />
      </View>
    );
  }

  return (
    <NavigationContainer theme={navigationDarkTheme}>
      {user ? <MainNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}
