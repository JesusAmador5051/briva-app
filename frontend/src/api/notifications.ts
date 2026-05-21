import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";

export const registerPushToken = async (accessToken: string) => {
  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== "granted") return;

  const projectId =
    Constants?.expoConfig?.extra?.eas?.projectId ??
    Constants?.easConfig?.projectId;

  const pushToken = (await Notifications.getExpoPushTokenAsync({ projectId }))
    .data;
  const baseUrl = Constants?.expoConfig?.extra?.apiUrl;

  await fetch(`${baseUrl}/notificaciones/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ token: pushToken, platform: Platform.OS }),
  });
};

export const removePushToken = async (
  pushToken: string,
  accessToken: string,
) => {
  const baseUrl = Constants?.expoConfig?.extra?.apiUrl;

  await fetch(`${baseUrl}/notificaciones/token`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ token: pushToken }),
  });
};
