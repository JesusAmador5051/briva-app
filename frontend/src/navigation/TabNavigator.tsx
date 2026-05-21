import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import HomeStack from './HomeStack';
import ProfileScreen from '../screens/app/ProfileScreen';
import TimerScreen from '../screens/timer/TimerScreen';
import BlockedAppsScreen from '../screens/config/BlockedAppsScreen';
import VerificationPhotoScreen from '../screens/verification/VerificationPhotoScreen';
import VerificationSummaryScreen from '../screens/verification/VerificationSummaryScreen';
import VerificationQuestionsScreen from '../screens/verification/VerificationQuestionsScreen';

const Tab = createBottomTabNavigator();
const RootStack = createNativeStackNavigator();

// Tabs igual que antes
function Tabs() {
    const insets = useSafeAreaInsets();
    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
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
                    let iconName: any;
                    if (route.name === 'Home') iconName = focused ? 'home' : 'home-outline';
                    if (route.name === 'Profile') iconName = focused ? 'person' : 'person-outline';
                    return <Ionicons name={iconName} size={size} color={color} />;
                },
            })}
        >
            <Tab.Screen name="Home" component={HomeStack} options={{ tabBarLabel: 'Inicio' }} />
            <Tab.Screen name="Profile" component={ProfileScreen} options={{ tabBarLabel: 'Perfil' }} />
        </Tab.Navigator>
    );
}

// RootStack envuelve las tabs y el Timer
export default function TabNavigator() {
    return (
        <RootStack.Navigator screenOptions={{ headerShown: false }}>
            <RootStack.Screen name="Tabs" component={Tabs} />
            <RootStack.Screen
                name="Timer"
                component={TimerScreen}
                options={{
                    presentation: 'fullScreenModal', // cubre todo incluyendo tab bar
                    animation: 'slide_from_bottom',
                }}
            />
            <RootStack.Screen
                name="BlockedApps"
                component={BlockedAppsScreen}
                options={{
                    animation: 'slide_from_right',
                }}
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
        </RootStack.Navigator>
    );
}