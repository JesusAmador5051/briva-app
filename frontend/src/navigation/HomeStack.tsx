import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from '../screens/app/HomeScreen';
import EditarActividadScreen from '../screens/actividad/EditarActividadScreen';
import BlockedAppsScreen from '../screens/config/BlockedAppsScreen';
import ActividadesAtrasadasScreen from '../screens/actividad/ActividadesAtrasadasScreen';

const Stack = createNativeStackNavigator();

export default function HomeStack() {
    return (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="HomeMain" component={HomeScreen} />
            <Stack.Screen name="EditarActividad" component={EditarActividadScreen} />
            <Stack.Screen name="BlockedApps" component={BlockedAppsScreen} />
            <Stack.Screen
                name="ActividadesAtrasadas"
                component={ActividadesAtrasadasScreen}
                options={{ animation: 'slide_from_right' }}
            />
        </Stack.Navigator>
    );
}