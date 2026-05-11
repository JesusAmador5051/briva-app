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
        backgroundColor: "#ffffff"
      },
      ios: {
        supportsTablet: true
      },
      android: {
        adaptiveIcon: {
          foregroundImage: "./assets/icono.png",
          backgroundColor: "#ffffff"
        },
        edgeToEdgeEnabled: true,
        predictiveBackGestureEnabled: false,
        package: "com.andy.palma.BRIVA"
      },
      web: {
        favicon: "./assets/icono.png"
      },
      plugins: [
        "expo-secure-store",
        "@react-native-community/datetimepicker"
      ],
      extra: {
        apiUrl: "http://192.168.1.77:3000/api"
      }
    }
  };