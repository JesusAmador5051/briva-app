import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { useAuthStore } from '../../store/authStore';
import { logoutApi } from '../../api/auth';

export default function HomeScreen() {

    const { clearTokens } = useAuthStore();
    const handleLogout = async () => {
        try {
            console.log('Intentando logout...');
            await logoutApi();
            console.log('Logout exitoso en el back');
        } catch (error) {
            console.log('Error en logout:', error);
        } finally {
            await clearTokens();
        }
    }
    return (
        <View style={styles.container}>
            <Text style={styles.title}>
                <Text style={styles.titleTeal}>Bienvenido </Text>
                a Briva
            </Text>
            <Text style={styles.subtitle}>Organiza tus metas y tareas</Text>

            <View pointerEvents="none">
                <Image
                    source={require('../../../assets/stickHello.png')}
                    style={styles.mascot}
                    resizeMode="contain"
                />
            </View>
            <TouchableOpacity onPress={handleLogout}>
                <Text>Cerrar sesión</Text>
            </TouchableOpacity>

        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
        alignItems: 'center',
        paddingTop: 120,
        paddingHorizontal: 24,
    },
    title: {
        fontSize: 36,
        fontWeight: 'bold',
        color: '#0D1B3E',
        marginBottom: 6,
    },
    titleTeal: {
        color: '#1FA9A6',
    },
    subtitle: {
        fontSize: 14,
        color: '#666',
        marginBottom: 32,
    },
    mascot: {
        width: 200,
        height: 200,
        marginTop: 40,
    },
});