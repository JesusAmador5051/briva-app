import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from '../screens/app/HomeScreen';
import CrearActividadScreen from '../screens/actividad/CrearActividadScreen'; // ← correcto

const Stack = createNativeStackNavigator();

export default function HomeStack() {
    return (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="HomeMain" component={HomeScreen} />
            <Stack.Screen name="CrearActividad" component={CrearActividadScreen} />
        </Stack.Navigator>
    );
}