// screens/ProfileScreen.tsx
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '../../store/authStore';
import { logoutApi } from '../../api/auth';

export default function ProfileScreen() {
    const insets = useSafeAreaInsets();
    const clearTokens = useAuthStore((state) => state.clearTokens);

    const handleLogout = async () => {
        await logoutApi();
        await clearTokens();
    };

    return (
        <View style={[styles.container, { paddingTop: insets.top + 12 }]}>
            <Text style={styles.titulo}>Mi perfil</Text>

            <TouchableOpacity style={styles.botonLogout} onPress={handleLogout}>
                <Ionicons name="log-out-outline" size={20} color="#DC2626" />
                <Text style={styles.botonLogoutText}>Cerrar sesión</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
        paddingHorizontal: 24,
    },
    titulo: {
        fontSize: 32,
        fontWeight: '900',
        color: '#0D1B3E',
        marginBottom: 32,
    },
    botonLogout: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        borderWidth: 1.5,
        borderColor: '#DC2626',
        borderRadius: 12,
        padding: 14,
    },
    botonLogoutText: {
        color: '#DC2626',
        fontWeight: '600',
        fontSize: 15,
    },
});