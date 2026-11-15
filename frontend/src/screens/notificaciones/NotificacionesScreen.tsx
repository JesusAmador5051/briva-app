import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Switch,
  TextInput,
  Alert,
  ActivityIndicator,
  Linking,
  AppState,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState, useEffect, useRef, useCallback } from 'react';
import * as Notifications from 'expo-notifications';

import { useConfigStore } from '../../store/configStore';
import { useAuthStore } from '../../store/authStore';
import { updateConfig } from '../../api/config';
import { NotificationConfig } from '../../types/config.types';
import Collapsible from '../actividad/components/Collapsible';
import {
  getNotificationPermission,
  registerPushToken,
  PermisoNotificaciones,
} from '../../api/notifications';

// Regex simple HH:mm
const HORA_RE = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

// "22:00" -> "10:00 p. m."
const formatoHora = (h: string): string => {
  if (!HORA_RE.test(h)) return h;
  const [hh, mm] = h.split(':').map(Number);
  const sufijo = hh >= 12 ? 'p. m.' : 'a. m.';
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${h12}:${String(mm).padStart(2, '0')} ${sufijo}`;
};

// 15 -> "15 minutos", 60 -> "1 hora", 120 -> "2 horas"
const textoAnticipacion = (min: number): string => {
  if (isNaN(min) || min < 1) return '—';
  if (min % 60 === 0) {
    const h = min / 60;
    return `${h} ${h === 1 ? 'hora' : 'horas'}`;
  }
  return `${min} ${min === 1 ? 'minuto' : 'minutos'}`;
};

// Etiqueta corta de los botones rápidos: "15 min antes" / "1 hora antes"
const etiquetaPreset = (v: number): string => `${textoAnticipacion(v)} antes`;

export default function NotificacionesScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();

  const config = useConfigStore((state) => state.config);
  const setConfig = useConfigStore((state) => state.setConfig);
  const accessToken = useAuthStore((state) => state.accessToken);

  const [notif, setNotif] = useState<NotificationConfig>({
    globalEnabled: true,
    notifyUpcoming: true,
    notifyOverdue: true,
    anticipationMinutes: 15,
    silenceStart: null,
    silenceEnd: null,
  });

  const [anticipacion, setAnticipacion] = useState('15');
  const [silenceStart, setSilenceStart] = useState('');
  const [silenceEnd, setSilenceEnd] = useState('');
  const [silencioActivo, setSilencioActivo] = useState(false);
  const [saving, setSaving] = useState(false);
  const [cargando, setCargando] = useState(true);
  // Secciones plegables (se abren solas si hay un error dentro)
  const [abrirAnticipacion, setAbrirAnticipacion] = useState(false);
  const [abrirSilencio, setAbrirSilencio] = useState(false);

  // null = todavía no sabemos; 'denied' = bloqueadas en los ajustes de Android
  const [permiso, setPermiso] = useState<PermisoNotificaciones | null>(null);
  const permisoPrevio = useRef<PermisoNotificaciones | null>(null);

  const permisoBloqueado = permiso === 'denied';

  useEffect(() => {
    if (config?.notifications) {
      const n = config.notifications;
      setNotif(n);
      setAnticipacion(String(n.anticipationMinutes));
      const tieneHorario = !!n.silenceStart && !!n.silenceEnd;
      setSilencioActivo(tieneHorario);
      setSilenceStart(n.silenceStart ?? '');
      setSilenceEnd(n.silenceEnd ?? '');
    }
    setCargando(false);
  }, [config]);

  // ── Permiso del sistema ────────────────────────────────────────────────────
  const revisarPermiso = useCallback(async () => {
    try {
      const actual = await getNotificationPermission();
      const anterior = permisoPrevio.current;
      permisoPrevio.current = actual;
      setPermiso(actual);

      // Si el usuario lo activó desde los ajustes, el token nunca se registró
      // (antes registerPushToken se salía en silencio). Lo registramos ahora.
      if (actual === 'granted' && anterior !== null && anterior !== 'granted' && accessToken) {
        registerPushToken(accessToken).catch(() => {});
      }
    } catch {
      // Si no podemos leerlo no bloqueamos la pantalla
    }
  }, [accessToken]);

  // Revisar al abrir y cada vez que se vuelve a la app (por ejemplo desde Ajustes)
  useEffect(() => {
    revisarPermiso();
    const sub = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') revisarPermiso();
    });
    return () => sub.remove();
  }, [revisarPermiso]);

  const abrirAjustes = () => {
    Linking.openSettings().catch(() =>
      Alert.alert('Error', 'No se pudieron abrir los ajustes. Búscalos en Ajustes > Apps > BRIVA.')
    );
  };

  const mostrarAvisoBloqueo = () => {
    Alert.alert(
      'Notificaciones bloqueadas',
      'Android tiene bloqueadas las notificaciones de BRIVA, por eso no recibirás recordatorios. Actívalas en los ajustes de la app.',
      [
        { text: 'Ahora no', style: 'cancel' },
        { text: 'Abrir ajustes', onPress: abrirAjustes },
      ]
    );
  };

  // Antes de encender un switch de notificaciones, comprobamos el permiso.
  const activarConPermiso = async (partial: Partial<NotificationConfig>) => {
    if (permiso === null || permiso === 'granted') {
      patchNotif(partial);
      return;
    }

    if (permiso === 'undetermined') {
      const { status } = await Notifications.requestPermissionsAsync();
      await revisarPermiso();
      if (status === 'granted') {
        patchNotif(partial);
        return;
      }
    }

    // Bloqueado: no encendemos el switch, explicamos y llevamos a Ajustes
    mostrarAvisoBloqueo();
  };

  const patchNotif = (partial: Partial<NotificationConfig>) => {
    setNotif((prev) => ({ ...prev, ...partial }));
  };

  const validarHora = (h: string) => HORA_RE.test(h);

  const validarCampos = (): string | null => {
    const minutos = parseInt(anticipacion, 10);
    if (isNaN(minutos) || minutos < 1 || minutos > 120) {
      setAbrirAnticipacion(true);
      return 'La anticipación debe estar entre 1 y 120 minutos';
    }
    if (silencioActivo && (!validarHora(silenceStart) || !validarHora(silenceEnd))) {
      setAbrirSilencio(true);
      return 'Escribe horas válidas en formato de 24 horas, como 22:00 o 07:00.';
    }
    if (silencioActivo && silenceStart === silenceEnd) {
      setAbrirSilencio(true);
      return 'Elige horas distintas para iniciar y terminar el silencio.';
    }
    return null;
  };

  const guardar = async (confirmoCruce = false) => {
    const errorMsg = validarCampos();
    if (errorMsg) { Alert.alert('Error', errorMsg); return; }
    if (!confirmoCruce && notif.globalEnabled && silencioActivo && silenceEnd < silenceStart) {
      Alert.alert(
        '¿Silenciar hasta el día siguiente?',
        `No recibirás avisos desde las ${formatoHora(silenceStart)} hasta las ${formatoHora(silenceEnd)} del día siguiente.`,
        [
          { text: 'Corregir horario', style: 'cancel', onPress: () => setAbrirSilencio(true) },
          { text: 'Guardar horario', onPress: () => void guardar(true) },
        ],
      );
      return;
    }

    const minutos = parseInt(anticipacion, 10);
    setSaving(true);
    try {
      const actualizado = await updateConfig({
        notifications: {
          ...notif,
          anticipationMinutes: minutos,
          silenceStart: silencioActivo ? silenceStart : null,
          silenceEnd: silencioActivo ? silenceEnd : null,
        },
      });
      setConfig(actualizado);

      if (permisoBloqueado && notif.globalEnabled) {
        Alert.alert(
          'Guardado, pero no llegarán',
          'Tu configuración se guardó, pero Android bloquea las notificaciones de BRIVA. No recibirás recordatorios hasta que las actives.',
          [
            { text: 'Entendido', style: 'cancel' },
            { text: 'Abrir ajustes', onPress: abrirAjustes },
          ]
        );
      } else {
        Alert.alert('Listo', 'Configuración de notificaciones guardada');
      }
    } catch {
      Alert.alert('Error', 'No se pudo guardar la configuración');
    } finally {
      setSaving(false);
    }
  };

  if (cargando) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color="#1FA9A6" size="large" />
      </View>
    );
  }

  const disabled = saving || !notif.globalEnabled;

  const minutosAnt = parseInt(anticipacion, 10);
  const horasSilencioValidas = silencioActivo && validarHora(silenceStart) && validarHora(silenceEnd);
  const textoSilencio = horasSilencioValidas
    ? `de ${formatoHora(silenceStart)} a ${formatoHora(silenceEnd)}`
    : null;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: '#E8FFFF' }}
      contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#0D1B3E" />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Notificaciones</Text>
          <Text style={styles.headerSub}>Controla cuándo y cómo recibes alertas</Text>
        </View>
      </View>

      <View style={styles.content}>
        {/* Aviso: permiso bloqueado en Android */}
        {permisoBloqueado && (
          <View style={styles.permisoBanner}>
            <View style={styles.permisoBannerTop}>
              <Ionicons name="notifications-off-outline" size={20} color="#C85E02" />
              <View style={{ flex: 1 }}>
                <Text style={styles.permisoBannerTitulo}>Notificaciones bloqueadas en tu celular</Text>
                <Text style={styles.permisoBannerDesc}>
                  Aunque las actives aquí, no recibirás recordatorios hasta que permitas las
                  notificaciones de BRIVA en los ajustes de Android.
                </Text>
              </View>
            </View>
            <TouchableOpacity style={styles.permisoBannerBtn} onPress={abrirAjustes}>
              <Ionicons name="settings-outline" size={16} color="#fff" />
              <Text style={styles.permisoBannerBtnText}>Abrir ajustes</Text>
            </TouchableOpacity>
          </View>
        )}

        <Text style={styles.seccionTitulo}>General</Text>
        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View style={styles.switchIcon}>
              <Ionicons name="notifications" size={20} color="#1FA9A6" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.switchLabel}>Notificaciones activas</Text>
              <Text style={styles.itemDesc}>Activa o desactiva todas las notificaciones</Text>
            </View>
            <Switch
              value={notif.globalEnabled}
              onValueChange={(v) =>
                v ? activarConPermiso({ globalEnabled: true }) : patchNotif({ globalEnabled: false })
              }
              trackColor={{ false: '#ddd', true: '#1FA9A6' }}
              thumbColor={notif.globalEnabled ? '#fff' : '#f4f3f4'}
              disabled={saving}
            />
          </View>
        </View>

        <Text style={[styles.seccionTitulo, disabled && styles.seccionTituloDisabled]}>
          Tipos de alerta
        </Text>
        <View style={[styles.card, disabled && styles.cardDisabled]}>
          <View style={[styles.switchRow, styles.itemBorder]}>
            <View style={styles.switchIcon}>
              <Ionicons name="time-outline" size={20} color={disabled ? '#ccc' : '#1FA9A6'} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.switchLabel, disabled && styles.textDisabled]}>
                Avisarme antes de una actividad
              </Text>
              <Text style={styles.itemDesc}>
                Recibe un recordatorio cuando se acerque la hora de empezar.
              </Text>
            </View>
            <Switch
              value={notif.notifyUpcoming}
              onValueChange={(v) =>
                v ? activarConPermiso({ notifyUpcoming: true }) : patchNotif({ notifyUpcoming: false })
              }
              trackColor={{ false: '#ddd', true: '#1FA9A6' }}
              thumbColor={notif.notifyUpcoming ? '#fff' : '#f4f3f4'}
              disabled={disabled}
            />
          </View>

          <View style={styles.switchRow}>
            <View style={styles.switchIcon}>
              <Ionicons name="alert-circle-outline" size={20} color={disabled ? '#ccc' : '#C85E02'} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.switchLabel, disabled && styles.textDisabled]}>
                Avisarme si una actividad se atrasa
              </Text>
              <Text style={styles.itemDesc}>
                Recibe un aviso cuando pase la hora de una actividad pendiente.
              </Text>
            </View>
            <Switch
              value={notif.notifyOverdue}
              onValueChange={(v) =>
                v ? activarConPermiso({ notifyOverdue: true }) : patchNotif({ notifyOverdue: false })
              }
              trackColor={{ false: '#ddd', true: '#1FA9A6' }}
              thumbColor={notif.notifyOverdue ? '#fff' : '#f4f3f4'}
              disabled={disabled}
            />
          </View>
        </View>

        {notif.globalEnabled && notif.notifyUpcoming && (
          <Collapsible
            titulo="Cuándo avisarme"
            resumen={`Avisarme ${textoAnticipacion(minutosAnt)} antes`}
            info={{
              titulo: 'Anticipación',
              descripcion:
                'Cuánto tiempo antes de que empiece una actividad recibes el aviso. Por ejemplo, con 15 minutos te avisamos a las 8:45 si empieza a las 9:00.',
            }}
            open={abrirAnticipacion}
            onToggle={setAbrirAnticipacion}
          >
            <View style={styles.card}>
              <View style={styles.anticipacionRow}>
                <View style={styles.switchIcon}>
                  <Ionicons name="hourglass-outline" size={20} color="#1FA9A6" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.switchLabel}>Elige cuánto tiempo antes</Text>
                </View>
                <View style={styles.anticipacionInputWrapper}>
                  <TextInput
                    style={styles.anticipacionInput}
                    value={anticipacion}
                    onChangeText={(v) => setAnticipacion(v.replace(/[^0-9]/g, ''))}
                    keyboardType="numeric"
                    maxLength={3}
                    editable={!saving}
                  />
                  <Text style={styles.anticipacionUnidad}>min</Text>
                </View>
              </View>
              <View style={styles.sliderHint}>
                {[5, 10, 15, 30, 60].map((v) => (
                  <TouchableOpacity
                    key={v}
                    style={[
                      styles.presetBtn,
                      anticipacion === String(v) && styles.presetBtnActivo,
                    ]}
                    onPress={() => setAnticipacion(String(v))}
                    disabled={saving}
                  >
                    <Text
                      style={[
                        styles.presetBtnText,
                        anticipacion === String(v) && styles.presetBtnTextActivo,
                      ]}
                    >
                      {etiquetaPreset(v)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </Collapsible>
        )}

        <Collapsible
          titulo="Horario de silencio"
          resumen={silencioActivo ? (textoSilencio ? `Silencio ${textoSilencio}` : 'Activado') : 'Desactivado'}
          info={{
            titulo: 'Horario de silencio',
            descripcion:
              'Durante este horario no recibirás notificaciones. Si el inicio es más tarde que el fin (por ejemplo de 22:00 a 07:00), el silencio cruza la medianoche.',
          }}
          atenuado={disabled}
          open={abrirSilencio}
          onToggle={setAbrirSilencio}
        >
        <View style={[styles.card, disabled && styles.cardDisabled]}>
          <View style={[styles.switchRow, silencioActivo && styles.itemBorder]}>
            <View style={styles.switchIcon}>
              <Ionicons name="moon-outline" size={20} color={disabled ? '#ccc' : '#1FA9A6'} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.switchLabel, disabled && styles.textDisabled]}>
                Silenciar en el horario que elijas
              </Text>
              <Text style={styles.itemDesc}>
                {textoSilencio
                  ? `Sin notificaciones ${textoSilencio}`
                  : 'Sin notificaciones en el horario que elijas'}
              </Text>
            </View>
            <Switch
              value={silencioActivo}
              onValueChange={(v) => setSilencioActivo(v)}
              trackColor={{ false: '#ddd', true: '#1FA9A6' }}
              thumbColor={silencioActivo ? '#fff' : '#f4f3f4'}
              disabled={disabled}
            />
          </View>

          {silencioActivo && !disabled && (
            <View style={styles.silencioHoras}>
              <View style={styles.horaCol}>
                <Text style={styles.horaLabel}>
                  <Ionicons name="moon" size={12} color="#888" /> Inicio
                </Text>
                <TextInput
                  style={styles.horaInput}
                  value={silenceStart}
                  onChangeText={setSilenceStart}
                  placeholder="22:00"
                  placeholderTextColor="#ccc"
                  maxLength={5}
                  keyboardType="numbers-and-punctuation"
                  editable={!saving}
                />
                {silenceStart.length > 0 && !validarHora(silenceStart) && (
                  <Text style={styles.horaError}>Escribe una hora como 22:00.</Text>
                )}
              </View>
              <View style={styles.horaSeparador}>
                <Ionicons name="arrow-forward" size={16} color="#bbb" />
              </View>
              <View style={styles.horaCol}>
                <Text style={styles.horaLabel}>
                  <Ionicons name="sunny" size={12} color="#888" /> Fin
                </Text>
                <TextInput
                  style={styles.horaInput}
                  value={silenceEnd}
                  onChangeText={setSilenceEnd}
                  placeholder="07:00"
                  placeholderTextColor="#ccc"
                  maxLength={5}
                  keyboardType="numbers-and-punctuation"
                  editable={!saving}
                />
                {silenceEnd.length > 0 && !validarHora(silenceEnd) && (
                  <Text style={styles.horaError}>Escribe una hora como 07:00.</Text>
                )}
              </View>
            </View>
          )}
        </View>
        </Collapsible>

        <TouchableOpacity
          style={[styles.btnGuardar, saving && { opacity: 0.6 }]}
          onPress={() => void guardar()}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Ionicons name="checkmark" size={18} color="#fff" />
          )}
          <Text style={styles.btnGuardarText}>
            {saving ? 'Guardando...' : 'Guardar configuración'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E8FFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingBottom: 16,
    shadowColor: '#0D4F5C',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
    marginBottom: 16,
  },
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#0D1B3E',
  },
  headerSub: {
    fontSize: 12,
    color: '#888',
    marginTop: 1,
  },
  content: {
    paddingHorizontal: 16,
  },

  // Banner de permiso bloqueado
  permisoBanner: {
    backgroundColor: '#FEF9E7',
    borderColor: '#F59E0B',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    gap: 12,
  },
  permisoBannerTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  permisoBannerTitulo: {
    fontSize: 14,
    fontWeight: '700',
    color: '#C85E02',
  },
  permisoBannerDesc: {
    fontSize: 12,
    color: '#92400E',
    marginTop: 3,
    lineHeight: 17,
  },
  permisoBannerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#C85E02',
    borderRadius: 10,
    paddingVertical: 10,
  },
  permisoBannerBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },

  seccionTitulo: {
    fontSize: 12,
    fontWeight: '700',
    color: '#888',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 20,
    marginBottom: 8,
  },
  seccionTituloDisabled: {
    color: '#ccc',
  },
  seccionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 20,
    marginBottom: 8,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#0D4F5C',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardDisabled: {
    opacity: 0.5,
  },
  itemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  switchIcon: {
    width: 32,
    alignItems: 'center',
  },
  switchLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  textDisabled: {
    color: '#bbb',
  },
  itemDesc: {
    fontSize: 12,
    color: '#999',
  },
  // Anticipación
  anticipacionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  anticipacionInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#d0eef0',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 4,
  },
  anticipacionInput: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0D1B3E',
    width: 36,
    textAlign: 'center',
  },
  anticipacionUnidad: {
    fontSize: 12,
    color: '#888',
  },
  sliderHint: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    padding: 12,
    paddingTop: 10,
  },
  presetBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#d0eef0',
    backgroundColor: '#F7FEFF',
  },
  presetBtnActivo: {
    backgroundColor: '#1FA9A6',
    borderColor: '#1FA9A6',
  },
  presetBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1FA9A6',
  },
  presetBtnTextActivo: {
    color: '#fff',
  },
  // Silencio
  silencioHoras: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    gap: 8,
  },
  horaCol: {
    flex: 1,
  },
  horaLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#888',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  horaInput: {
    borderWidth: 1.5,
    borderColor: '#d0eef0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 18,
    fontWeight: '700',
    color: '#0D1B3E',
    textAlign: 'center',
    backgroundColor: '#F7FEFF',
  },
  horaError: {
    fontSize: 10,
    color: '#DC2626',
    marginTop: 4,
    textAlign: 'center',
  },
  horaSeparador: {
    paddingTop: 34,
    alignItems: 'center',
  },
  // Botón
  btnGuardar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#1FA9A6',
    marginTop: 24,
    borderRadius: 14,
    paddingVertical: 16,
  },
  btnGuardarText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
});
