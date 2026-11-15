import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Alert,
    ActivityIndicator,
    TextInput,
    KeyboardAvoidingView,
    Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { generateQuestionsFn, evaluateQuestionsFn } from '../../api/verification.api';
import ActividadCompletadaModal from '../../components/ActividadCompletadaModal';
import type { XpBreakdown } from '../../api/gamificacion';
import { confirmarCancelarVerificacion } from './confirmarCancelarVerificacion';

export default function VerificationQuestionsScreen({ route, navigation }: any) {
    const insets = useSafeAreaInsets();
    const { actividad } = route.params;

    // Estados de carga y flujo
    const [loading, setLoading] = useState(true);
    const [evaluating, setEvaluating] = useState(false);
    const [resultadoCompletado, setResultadoCompletado] = useState<XpBreakdown | null>();
    
    // Almacén de preguntas (strings planos) y respuestas del usuario
    const [questions, setQuestions] = useState<string[]>([]);
    const [answers, setAnswers] = useState<string[]>([]);
    
    const [currentIndex, setCurrentIndex] = useState(0);
    const [currentAnswerText, setCurrentAnswerText] = useState('');

    // Cargar las preguntas reales desde NestJS al arrancar
    useEffect(() => {
        const fetchQuestions = async () => {
            try {
                const data = await generateQuestionsFn(actividad.id);
                setQuestions(data.questions);
                setLoading(false);
            } catch (error: any) {
                setLoading(false);
                Alert.alert(
                    'Error', 
                    error?.response?.data?.message || 'No se pudieron generar las preguntas con IA.'
                );
                navigation.goBack();
            }
        };

        fetchQuestions();
    }, []);

    const totalQuestions = questions.length;
    const currentQuestion = questions[currentIndex];
    const progressPercent = totalQuestions > 0 ? ((currentIndex + 1) / totalQuestions) * 100 : 0;

    const handleNext = async () => {
        if (currentAnswerText.trim().length < 3) {
            Alert.alert('Respuesta incompleta', 'Por favor, escribe una respuesta válida para que la IA la evalúe.');
            return;
        }

        // Guardamos la respuesta actual en el arreglo
        const newAnswers = [...answers, currentAnswerText.trim()];
        setAnswers(newAnswers);

        if (currentIndex < totalQuestions - 1) {
            // Siguiente pregunta: avanzamos índice y limpiamos la caja de texto
            setCurrentIndex(currentIndex + 1);
            setCurrentAnswerText('');
        } else {
            // ¡Llegamos al final! Enviamos el bloque de texto a evaluar
            setEvaluating(true);
            try {
                const result = await evaluateQuestionsFn(actividad.id, newAnswers);
                setEvaluating(false);

                if (result.approved) {
                    setResultadoCompletado(result.xpBreakdown ?? null);
                } else {
                    Alert.alert(
                        'Verificación Fallida ❌',
                        'Tus respuestas no coinciden con los criterios de la IA. Vuelve a intentarlo.',
                        [{ text: 'Entendido', onPress: () => navigation.navigate('Tabs', { screen: 'Home' }) }]
                    );
                }
            } catch (error: any) {
                setEvaluating(false);
                Alert.alert('Error de evaluación', error?.response?.data?.message || 'Ocurrió un problema.');
            }
        }
    };

    // Pantalla de carga estética mientras Gemini responde
    if (loading) {
        return (
            <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color="#1FA9A6" />
                <Text style={{ marginTop: 16, color: '#64748B', fontWeight: '600' }}>
                    Gemini IA está analizando tu actividad...
                </Text>
            </View>
        );
    }

    return (
        <KeyboardAvoidingView 
            style={styles.container} 
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
            <ActividadCompletadaModal resultado={resultadoCompletado} onContinuar={() => {
                setResultadoCompletado(undefined);
                navigation.navigate('Tabs', { screen: 'Home' });
            }} />
            {/* ── Header / Barra de Progreso ── */}
            <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
                <View style={styles.headerTopRow}>
                    <TouchableOpacity style={styles.closeBtn} accessibilityLabel="Cancelar verificación" disabled={evaluating}
                        onPress={() => confirmarCancelarVerificacion(() => navigation.navigate('Tabs', { screen: 'Home' }))}>
                        <Ionicons name="close" size={24} color="#64748B" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Preguntas con IA</Text>
                    <View style={{ width: 40 }} />
                </View>

                <View style={styles.progressInfoRow}>
                    <Text style={styles.progressText}>
                        Pregunta <Text style={styles.boldText}>{currentIndex + 1}</Text> de {totalQuestions}
                    </Text>
                    <Text style={styles.actividadNombre}>{actividad.title}</Text>
                </View>

                <View style={styles.progressTrack}>
                    <View style={[styles.progressBar, { width: `${progressPercent}%` }]} />
                </View>
            </View>

            {/* ── Cuerpo: Pregunta y Text Input ── */}
            <ScrollView 
                style={styles.content} 
                contentContainerStyle={styles.contentContext}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                {/* Imprime el string directo de la pregunta */}
                <View style={styles.questionCard}>
                    <Text style={styles.questionText}>{currentQuestion}</Text>
                </View>

                <Text style={styles.instructionText}>Tu respuesta:</Text>

                {/* Caja de respuestas limpia y moderna */}
                <View style={styles.inputContainer}>
                    <TextInput
                        style={styles.textInput}
                        placeholder="Escribe aquí lo que hiciste o el resultado..."
                        placeholderTextColor="#94A3B8"
                        multiline
                        numberOfLines={5}
                        value={currentAnswerText}
                        onChangeText={setCurrentAnswerText}
                        editable={!evaluating}
                    />
                </View>
            </ScrollView>

            {/* ── Footer / Botón Continuar ── */}
            <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
                <TouchableOpacity 
                    style={[
                        styles.btnSiguiente, 
                        (currentAnswerText.trim().length === 0 || evaluating) && styles.btnSiguienteDisabled
                    ]} 
                    onPress={handleNext}
                    disabled={evaluating}
                >
                    {evaluating ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <>
                            <Text style={styles.btnSiguienteText}>
                                {currentIndex === totalQuestions - 1 ? 'Evaluar respuestas' : 'Siguiente pregunta'}
                            </Text>
                            <Ionicons 
                                name={currentIndex === totalQuestions - 1 ? "sparkles" : "arrow-forward"} 
                                size={20} 
                                color="#fff" 
                                style={{ marginLeft: 8 }} 
                            />
                        </>
                    )}
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F4F9FB' },
    header: { backgroundColor: '#fff', paddingHorizontal: 20, paddingBottom: 20, borderBottomWidth: 1, borderColor: '#E2E8F0' },
    headerTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    closeBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F1F5F9' },
    headerTitle: { fontSize: 17, fontWeight: '700', color: '#1E293B' },
    progressInfoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, marginBottom: 8 },
    progressText: { fontSize: 14, color: '#64748B' },
    boldText: { fontWeight: '700', color: '#1FA9A6' },
    actividadNombre: { fontSize: 13, fontWeight: '600', color: '#94A3B8', textTransform: 'uppercase' },
    progressTrack: { height: 6, backgroundColor: '#E2E8F0', borderRadius: 3, overflow: 'hidden' },
    progressBar: { height: '100%', backgroundColor: '#1FA9A6', borderRadius: 3 },
    content: { flex: 1 },
    contentContext: { padding: 20 },
    questionCard: { backgroundColor: '#fff', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: '#E2E8F0', shadowColor: '#000', shadowOpacity: 0.02, shadowRadius: 10, elevation: 2, marginBottom: 24 },
    questionText: { fontSize: 17, fontWeight: '700', color: '#1E293B', lineHeight: 25 },
    instructionText: { fontSize: 14, fontWeight: '600', color: '#64748B', marginBottom: 12, paddingLeft: 4 },
    inputContainer: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1.5, borderColor: '#CBD5E1', padding: 4 },
    textInput: { minHeight: 120, padding: 12, fontSize: 15, color: '#334155', textAlignVertical: 'top' },
    footer: { paddingHorizontal: 20, backgroundColor: '#fff', borderTopWidth: 1, borderColor: '#E2E8F0', paddingTop: 16 },
    btnSiguiente: { backgroundColor: '#C85E02', borderRadius: 14, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
    btnSiguienteDisabled: { backgroundColor: '#CBD5E1' },
    btnSiguienteText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
