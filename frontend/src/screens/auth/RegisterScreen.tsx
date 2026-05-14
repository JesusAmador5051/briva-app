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
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState<String | null>(null);
  const [passwordError, setPasswordError] = useState(false);

  const setTokens = useAuthStore((state) => state.setTokens);


  const handleRegister = async () => {

    if (!name || !email || !password || !confirmPassword) {
      setError('Por favor completa todos los campos');
      return;
    }

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden');
      setPasswordError(true); 
      return;
    }

    const payload = { name, email, password, confirmPassword };

    try {
      setLoading(true);
      const response = await registerApi(payload);
      await setTokens(response);
      //navigation.navigate('Login');

    } catch (error: any) {

      const message = error.response?.data?.message || 'Error al registrarse, intenta de nuevo';
      Alert.alert('Error', message);

    } finally {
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
      overScrollMode="never"

    >
      <View style={styles.container}>
        <Text style={styles.title}>
          <Text style={styles.titleTeal}>Crear </Text>
          Cuenta
        </Text>
        <Text style={styles.subtitle}>Completa los campos para registrarte</Text>




        <View style={styles.card}>


          {error && (
            <View style={styles.errorBox}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                <Image
                  source={require('../../../assets/war.png')}
                  style={{ width: 20, height: 20, marginRight: 8 }}
                  resizeMode="contain"
                />
                <Text style={styles.errorText} numberOfLines={3}>
                  {error}
                </Text>
              </View>
            </View>
          )}

          <Text style={styles.label}>Nombre completo</Text>

          <View style={[styles.inputWrapper, !!error && !passwordError && styles.inputWrapperError]}>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={(text) => {
                setName(text);
                setError(null);
              }}
              keyboardType="default"
              autoCapitalize="none"
            />
          </View>

          <Text style={styles.label}>Correo Electrónico</Text>
          <View style={[styles.inputWrapper, !!error && !passwordError && styles.inputWrapperError]}>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                setError(null)
              }}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <Text style={styles.label}>Contraseña</Text>
          <View style={[styles.inputWrapper, (!!error || passwordError) && styles.inputWrapperError]}>
            <TextInput
              style={styles.input}        // <- tiene flex: 1, empuja el ícono a la derecha
              value={password}
              onChangeText={(texto) => {
                setPassword(texto);
                setError(null);
                setPasswordError(false);
              }}
              secureTextEntry={!showPasswd}
            />
            <TouchableOpacity
              onPress={() => setShowPasswd(!showPasswd)}
              style={{ paddingRight: 12 }}
            >
              <Ionicons name={showPasswd ? 'eye-off' : 'eye'} size={20} color="#888" />
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Confirmar contraseña</Text>
          <View style={[styles.inputWrapper, (!!error || passwordError) && styles.inputWrapperError]}>
            <TextInput
              style={styles.input}
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                setError(null);
                setPasswordError(false);
              }}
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
    justifyContent: 'space-between',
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
  }
  ,
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    marginBottom: 16,
    backgroundColor: '#fff',
  },
  inputWrapperError: {
    borderColor: '#FF9E85',
    backgroundColor: '#FEF2F2',
  },
  input: {
    flex: 1,
    paddingLeft: 14,
    paddingRight: 10,
    paddingTop: 10,
    paddingBottom: 10,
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
  errorBox: {
    width: '100%',
    backgroundColor: '#FEF2F2',
    borderColor: '#FF9E85',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    color: '#C95E02',
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
    flexWrap: 'wrap',
  },
});