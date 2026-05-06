import {
  View, Text, TextInput, TouchableOpacity, Image, StyleSheet, Alert, KeyboardAvoidingView,
  Platform, ScrollView
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';

import { useState, useRef } from 'react';
import { registerApi } from '../../api/auth';
import { useAuthStore } from '../../store/authStore';
import { Ionicons } from '@expo/vector-icons';


export default function RegisterScreen({ navigation }: any) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswd, setShowPasswd] = useState(false);
  const [keepSession, setKeepSession] = useState(false);
  const [loading, setLoading] = useState(false);

  const setTokens = useAuthStore((state) => state.setTokens);
  const scrollRef = useRef<ScrollView>(null);

  const handleRegister = async () => {
    // — Paso 1: Validación local (nunca vas al API con datos sucios)
    if (!name || !email || !password || !confirmPassword) {
      Alert.alert('Error', 'Por favor completa todos los campos');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Las contraseñas no coinciden');
      return;
    }

    // — Paso 2: Armas el payload que pide RegisterPayload
    const payload = { name, email, password, confirmPassword };

    try {
      setLoading(true);

      // — Paso 3: Llamas al API (lanza excepción si falla)
      const response = await registerApi(payload);

      // — Paso 4: Guardas los tokens (setTokens viene del store)
      await setTokens(response);

      // — Paso 5: Navegas (el store ya marca isAuthenticated: true)
      navigation.navigate('Home'); // ajusta al nombre de tu ruta

    } catch (error: any) {
      // — Paso 6: Manejas el error del servidor
      const message =
        error.response?.data?.message || 'Error al registrarse, intenta de nuevo';
      Alert.alert('Error', message);

    } finally {
      // — Siempre: apagas el loading, haya éxito o error
      setLoading(false);
    }
  };
  return (
    <KeyboardAwareScrollView
      enableOnAndroid
      extraScrollHeight={20}
      keyboardShouldPersistTaps="handled"
      style={{ flex: 1, backgroundColor: '#fff' }}
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: 'space-between',
      }}
      overScrollMode="never"    // 👈 Android (quita el “glow” y arrastre extra)

    >
      <View style={styles.container}>
        <Text style={styles.title}>
          <Text style={styles.titleTeal}>Crear </Text>
          Cuenta
        </Text>
        <Text style={styles.subtitle}>Completa los campos para registrarte</Text>

        <View style={styles.card}>

          <Text style={styles.label}>Nombre completo</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            keyboardType="default"
            autoCapitalize="none"
          />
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
          <Text style={styles.label}>Confirmar contraseña</Text>
          <View style={{ position: 'relative' }}>
            <TextInput
              style={styles.input}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={true}
              
            />
          </View>


          <TouchableOpacity
            style={[styles.button, loading && { opacity: 0.7 }]}
            onPress={handleRegister}
            disabled={loading}
          >
            <Text style={styles.buttonText}>{loading ? 'Entrando...' : 'Entrar'}</Text>
          </TouchableOpacity>



          <Text style={styles.linkText}>
            ¿Ya tienes una cuenta?{' '}
            <Text style={styles.link} onPress={() => navigation.navigate('Login')}>
              Inicia sesion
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
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent:'space-between',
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
    width: 200,
    height: 200,
    marginTop: 20,
    marginRight: 0,
    alignSelf: 'flex-start',
  },
});