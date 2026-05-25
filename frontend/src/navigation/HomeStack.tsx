import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from '../screens/app/HomeScreen';
import EditarActividadScreen from '../screens/actividad/EditarActividadScreen';
import BlockedAppsScreen from '../screens/config/BlockedAppsScreen';

const Stack = createNativeStackNavigator();

export default function HomeStack() {
    return (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="HomeMain" component={HomeScreen} />
            <Stack.Screen name="EditarActividad" component={EditarActividadScreen} />
            <Stack.Screen name="BlockedApps" component={BlockedAppsScreen} />
        </Stack.Navigator>
    );
}
