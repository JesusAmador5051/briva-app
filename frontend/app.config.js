export default {
  expo: {
    name: "BRIVA",
    slug: "BRIVA",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icono.png",
    userInterfaceStyle: "light",
    newArchEnabled: true,
    splash: {
      image: "./assets/icono.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff",
    },
    ios: {
      supportsTablet: true,
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/icono.png",
        backgroundColor: "#ffffff",
      },
      edgeToEdgeEnabled: true,
      predictiveBackGestureEnabled: false,
      package: "com.briva.app",
      googleServicesFile: "./google-services.json"
    },
    web: {
      favicon: "./assets/icono.png",
    },
    plugins: ["expo-secure-store", "@react-native-community/datetimepicker"],
    extra: {
      apiUrl: process.env.API_URL || "http://10.41.16.156:3000/api",
      eas: {
        projectId: "65a6fcce-ab00-499c-b4d0-4acc72e0df36",
      },
    },
  },
};
