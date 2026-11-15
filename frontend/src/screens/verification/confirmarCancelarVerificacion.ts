import { Alert } from 'react-native';

export function confirmarCancelarVerificacion(salir: () => void) {
    Alert.alert(
        '¿Cancelar verificación?',
        'Perderás el avance de esta verificación y tendrás que volver a iniciarla. El temporizador conservará su estado.',
        [
            { text: 'Seguir verificando', style: 'cancel' },
            { text: 'Estoy seguro', style: 'destructive', onPress: salir },
        ],
    );
}
