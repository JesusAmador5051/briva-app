export default {
  expo: {
    name: "BRIVA",
    slug: "BRIVA",
    scheme: "briva", 
    owner: "briva-teams",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icono.png",
    userInterfaceStyle: "light",
    newArchEnabled: false,
    splash: {
      image: "./assets/icono.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff",
    },
    ios: {
      supportsTablet: true,
    },
    android: {
      blockedPermissions: [
        "android.permission.RECORD_AUDIO",
        "android.permission.QUERY_ALL_PACKAGES",
        "android.permission.FOREGROUND_SERVICE_DATA_SYNC",
        "android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS",
      ],
      adaptiveIcon: {
        foregroundImage: "./assets/icono.png",
        backgroundColor: "#ffffff",
      },
      edgeToEdgeEnabled: true,
      predictiveBackGestureEnabled: false,
      package: "com.briva.app",
      googleServicesFile: "./google-services.json",
    },
    web: {
      favicon: "./assets/icono.png",
    },
    plugins: [
      "expo-secure-store",
      "expo-web-browser",
      "@react-native-community/datetimepicker",
      [
        "expo-build-properties",
        {
          android: {
            ndkVersion: "26.1.10909125",
            agpVersion: "8.3.2",
      
          },
        },
      ],
      "./plugins/withAppBlocker",
    ],
    extra: {
      apiUrl: process.env.API_URL,
      googleAndroidClientId: process.env.GOOGLE_ANDROID_CLIENT_ID,
      eas: {
        projectId: "65a6fcce-ab00-499c-b4d0-4acc72e0df36",
      },
    },
  },
};
