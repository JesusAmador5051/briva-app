import { View, Text, TextInput, TouchableOpacity, Image, StyleSheet, Alert } from 'react-native';
import { useState } from 'react';
import { loginApi } from '../../api/auth';
import { useAuthStore } from '../../store/authStore';
import { Ionicons } from '@expo/vector-icons';


export default function LoginScreen({ navigation }: any) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPasswd, setShowPasswd] = useState(false);
    const [keepSession, setKeepSession] = useState(false);
    const [loading, setLoading] = useState(false);

    const setTokens = useAuthStore((state) => state.setTokens);

    const handleLogin = async () => {
        if (!email || !password) {
            Alert.alert('Error', 'Por favor completa todos los campos');
            return;
        }
        try {
            setLoading(true);
            const response = await loginApi({ email, password });
            await setTokens(response);
        } catch (error: any) {
            Alert.alert('Error', error?.response?.data?.message || 'Credenciales incorrectas');
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>
                <Text style={styles.titleTeal}>Iniciar </Text>
                Sesión
            </Text>
            <Text style={styles.subtitle}>Organiza tus metas y tareas</Text>

            <View style={styles.card}>
                <Text style={styles.label}>Correo Electrónico</Text>
                <TextInput
                    style={styles.input}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                />

                <Text style={styles.label}>Contraseña</Text>
                <View style={{ position: 'relative' }}>
                    <TextInput
                        style={styles.input}
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry={!showPasswd}
                    />

                    <TouchableOpacity
                        onPress={() => setShowPasswd(!showPasswd)}
                        style={{ position: 'absolute', right: 10, top: 12 }}
                    >
                        <Ionicons
                            name={showPasswd ? 'eye-off' : 'eye'}
                            size={20}
                            color="#888"
                        />
                    </TouchableOpacity>
                </View>
                <TouchableOpacity
                    style={styles.checkRow}
                    onPress={() => setKeepSession(!keepSession)}
                >
                    <View style={[styles.checkbox, keepSession && styles.checkboxActive]} />
                    <Text style={styles.checkLabel}>Mantener sesión iniciada</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.button, loading && { opacity: 0.7 }]}
                    onPress={handleLogin}
                    disabled={loading}
                >
                    <Text style={styles.buttonText}>{loading ? 'Entrando...' : 'Entrar'}</Text>
                </TouchableOpacity>

                <Text style={styles.linkText}>
                    ¿Qué sucede,{' '}
                    <Text style={styles.link}>olvidaste tu contraseña?</Text>
                </Text>

                <Text style={styles.linkText}>
                    ¿No tienes cuenta?{' '}
                    <Text style={styles.link} onPress={() => navigation.navigate('Register')}>
                        Crea una
                    </Text>
                </Text>
            </View>

            <View pointerEvents="none">
                <Image
                    source={require('../../../assets/stickHello.png')}
                    style={styles.mascot}
                    resizeMode="contain"
                />
            </View>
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
    card: {
        width: '100%',
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 24,
        borderWidth: 1,
        borderColor: '#e0e0e0',
        shadowColor: '#000',
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
    },
    label: {
        color: '#1FA9A6',
        fontWeight: '600',
        marginBottom: 6,
        fontSize: 13,
    },
    input: {
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        padding: 10,
        marginBottom: 16,
        fontSize: 14,
        color: '#333',
    },
    checkRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
    },
    checkbox: {
        width: 16,
        height: 16,
        borderWidth: 1.5,
        borderColor: '#aaa',
        borderRadius: 3,
        marginRight: 8,
    },
    checkboxActive: {
        backgroundColor: '#1FA9A6',
        borderColor: '#1FA9A6',
    },
    checkLabel: {
        fontSize: 13,
        color: '#555',
    },
    button: {
        backgroundColor: '#1FA9A6',
        borderRadius: 10,
        paddingVertical: 14,
        alignItems: 'center',
        marginBottom: 16,
    },
    buttonText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16,
    },
    linkText: {
        textAlign: 'center',
        fontSize: 13,
        color: '#555',
        marginBottom: 8,
    },
    link: {
        color: '#2EC4B6',
        fontWeight: '500',
    },
    mascot: {
        width: 800,
        height: 600,
        marginTop: -150,
        marginRight: 290,
    },
});