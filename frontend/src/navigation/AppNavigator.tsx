import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { useConfigStore } from '../store/configStore';
import AuthNavigator from './AuthNavigator';
import TabNavigator from './TabNavigator';
import * as Notifications from 'expo-notifications';

export const navigationRef = createNavigationContainerRef<any>();

export default function AppNavigator() {
    const { isAuthenticated, loadTokens } = useAuthStore();
    const loadConfig = useConfigStore((state) => state.loadConfig);

    useEffect(() => {
        loadTokens();
    }, []);

    useEffect(() => {
        if (isAuthenticated) {
            loadConfig();
        }
    }, [isAuthenticated]);

    useEffect(() => {
        const sub = Notifications.addNotificationResponseReceivedListener(response => {
            const type = response.notification.request.content.data?.type;
            if (type === 'rescheduling' || type === 'overdue_reminder') {
                if (navigationRef.isReady()) {
                    navigationRef.navigate('Home', {
                        screen: 'ActividadesAtrasadas',
                    });
                }
            }
        });
        return () => sub.remove();
    }, []);

    return (
        <NavigationContainer ref={navigationRef}>
            {isAuthenticated ? <TabNavigator /> : <AuthNavigator />}
        </NavigationContainer>
    );
}