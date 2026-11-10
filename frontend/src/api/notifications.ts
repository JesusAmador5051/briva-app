import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";

export type PermisoNotificaciones = "granted" | "denied" | "undetermined";

// Lee el estado actual del permiso SIN mostrar ningún diálogo.
export const getNotificationPermission = async (): Promise<PermisoNotificaciones> => {
  const { status } = await Notifications.getPermissionsAsync();
  return status as PermisoNotificaciones;
};

// Devuelve el estado del permiso en vez de callarse cuando no está concedido.
export const registerPushToken = async (
  accessToken: string,
): Promise<PermisoNotificaciones> => {
  // En Android 13+ el diálogo de permiso solo aparece si ya existe un canal.
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "General",
      importance: Notifications.AndroidImportance.MAX,
    });
  }

  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== "granted") return status as PermisoNotificaciones;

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

  return "granted";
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