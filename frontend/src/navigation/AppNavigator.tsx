import { NavigationContainer } from '@react-navigation/native';
import { useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { useConfigStore } from '../store/configStore';
import AuthNavigator from './AuthNavigator';
import TabNavigator from './TabNavigator';

export default function AppNavigator() {
    const { isAuthenticated, loadTokens } = useAuthStore();
    const loadConfig = useConfigStore((state) => state.loadConfig);

    useEffect(() => {
        loadTokens();
    }, []);

    // Carga la config solo cuando hay sesión activa
    useEffect(() => {
        if (isAuthenticated) {
            loadConfig();
        }
    }, [isAuthenticated]);

    return (
        <NavigationContainer>
            {isAuthenticated ? <TabNavigator /> : <AuthNavigator />}
        </NavigationContainer>
    );
}