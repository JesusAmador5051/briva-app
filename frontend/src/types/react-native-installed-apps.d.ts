declare module 'react-native-installed-apps' {
    interface InstalledApp {
        appName: string;
        packageName: string;
        icon: string; // base64
    }

    const InstalledApps: {
        getApps(): Promise<InstalledApp[]>;
    };

    export default InstalledApps;
}