import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TouchableOpacity, View, StyleSheet } from 'react-native';
import HomeStack from './HomeStack';
import ProfileScreen from '../screens/app/ProfileScreen';
import TimerScreen from '../screens/timer/TimerScreen';
import BlockedAppsScreen from '../screens/config/BlockedAppsScreen';
import NotificacionesScreen from '../screens/notificaciones/NotificacionesScreen';
import VerificationPhotoScreen from '../screens/verification/VerificationPhotoScreen';
import VerificationSummaryScreen from '../screens/verification/VerificationSummaryScreen';
import VerificationQuestionsScreen from '../screens/verification/VerificationQuestionsScreen';
import ProgresoScreen from '../screens/progreso/ProgresoScreen';
import VerificationPenaltyScreen from '../screens/verification/VerificationPenaltyScreen';
import ActividadesAtrasadasScreen from '../screens/actividad/ActividadesAtrasadasScreen';

const Tab = createBottomTabNavigator();
const RootStack = createNativeStackNavigator();

function FabButton({ onPress }: { onPress: () => void }) {
    return (
        <TouchableOpacity style={styles.fab} onPress={onPress} activeOpacity={0.85}>
            <Ionicons name="add" size={32} color="#fff" />
        </TouchableOpacity>
    );
}

// Stack para Atrasadas (necesita EditarActividad accesible)
const AtrasadasStack = createNativeStackNavigator();

function AtrasadasStackScreen() {
    return (
        <AtrasadasStack.Navigator screenOptions={{ headerShown: false }}>
            <AtrasadasStack.Screen
                name="AtrasadasMain"
                component={ActividadesAtrasadasScreen}
                initialParams={{ esTab: true }}
            />
            <AtrasadasStack.Screen
                name="EditarActividad"
                component={require('../screens/actividad/EditarActividadScreen').default}
                options={{ animation: 'slide_from_right' }}
            />
        </AtrasadasStack.Navigator>
    );
}

// Pantalla vacía para el tab central — nunca se renderiza
function EmptyScreen() { return null; }

function Tabs({ navigation }: any) {
    const insets = useSafeAreaInsets();
    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                tabBarItemStyle: { flex: 1 },
                headerShown: false,
                tabBarActiveTintColor: '#1FA9A6',
                tabBarInactiveTintColor: '#aaa',
                tabBarStyle: {
                    backgroundColor: '#fff',
                    borderTopColor: '#e0e0e0',
                    height: 60 + insets.bottom,
                    paddingBottom: insets.bottom || 8,
                },
                tabBarIcon: ({ focused, color, size }) => {
                    if (route.name === 'Home')
                        return <Ionicons name={focused ? 'home' : 'home-outline'} size={size} color={color} />;
                    if (route.name === 'Atrasadas')
                        return <Ionicons name={focused ? 'alert-circle' : 'alert-circle-outline'} size={size} color={color} />;
                    if (route.name === 'Progreso')
                        return <Ionicons name={focused ? 'stats-chart' : 'stats-chart-outline'} size={size} color={color} />;
                    if (route.name === 'Profile')
                        return <Ionicons name={focused ? 'person' : 'person-outline'} size={size} color={color} />;
                    return null;
                },
            })}
        >
            <Tab.Screen name="Home" component={HomeStack} options={{ tabBarLabel: 'Inicio' }} />

            <Tab.Screen
                name="Atrasadas"
                component={AtrasadasStackScreen}
                options={{ tabBarLabel: 'Atrasadas' }}
            />

            {/* Tab central (posición 3 de 5) — solo el FAB */}
            <Tab.Screen
                name="Agregar"
                component={EmptyScreen}
                options={{
                    tabBarLabel: '',
                    tabBarButton: () => (
                        <View style={styles.fabContainer}>
                            <FabButton onPress={() => navigation.navigate('CrearActividad')} />
                        </View>
                    ),
                }}
            />

            <Tab.Screen name="Progreso" component={ProgresoScreen} options={{ tabBarLabel: 'Progreso' }} />
            <Tab.Screen name="Profile" component={ProfileScreen} options={{ tabBarLabel: 'Perfil' }} />
        </Tab.Navigator>
    );
}

export default function TabNavigator() {
    return (
        <RootStack.Navigator screenOptions={{ headerShown: false }}>
            <RootStack.Screen name="Tabs" component={Tabs} />
            <RootStack.Screen
                name="Timer"
                component={TimerScreen}
                options={{
                    presentation: 'fullScreenModal',
                    animation: 'slide_from_bottom',
                }}
            />
            <RootStack.Screen
                name="BlockedApps"
                component={BlockedAppsScreen}
                options={{ animation: 'slide_from_right' }}
            />
            <RootStack.Screen
                name="Notificaciones"
                component={NotificacionesScreen}
                options={{ animation: 'slide_from_right' }}
            />
            <RootStack.Screen
                name="VerificationSummary"
                component={VerificationSummaryScreen}
                options={{
                    presentation: 'fullScreenModal',
                    animation: 'slide_from_bottom',
                }}
            />

            <RootStack.Screen
                name="VerificationPenalty"
                component={VerificationPenaltyScreen}
                options={{
                    presentation: 'fullScreenModal',
                    animation: 'slide_from_bottom',
                    gestureEnabled: false, // Evita que el usuario la cierre deslizando hacia abajo
                }}
            />
            <RootStack.Screen
                name="VerificationPhoto"
                component={VerificationPhotoScreen}
                options={{
                    presentation: 'fullScreenModal',
                    animation: 'slide_from_bottom',
                }}
            />
            <RootStack.Screen
                name="VerificationQuestions"
                component={VerificationQuestionsScreen}
                options={{
                    presentation: 'fullScreenModal',
                    animation: 'slide_from_bottom',
                }}
            />

            <RootStack.Screen
                name="CrearActividad"
                component={require('../screens/actividad/CrearActividadScreen').default}
                options={{ animation: 'slide_from_bottom' }}
            />
        </RootStack.Navigator>
    );
}

const styles = StyleSheet.create({
    fabContainer: {
        flex: 1,
        top: -10,
        paddingLeft: 15,
        justifyContent: 'center',
        alignItems: 'center',
    },
    fab: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: '#C85E02',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
        shadowColor: '#000',
        shadowOpacity: 0.25,
        shadowRadius: 8,
        elevation: 6,
    },
});