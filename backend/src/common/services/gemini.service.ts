import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  GoogleGenerativeAI,
  HarmBlockThreshold,
  HarmCategory,
} from '@google/generative-ai';

export interface PhotoAnalysisResult {
  approved: boolean;
  reason: string;
}

export interface GeneratedQuestions {
  questions: string[];
}

export interface EvaluationResult {
  results: boolean[];
  correctCount: number;
}

@Injectable()
export class GeminiService {
  private readonly model;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.getOrThrow<string>('GEMINI_API_KEY');
    const genAI = new GoogleGenerativeAI(apiKey);

    this.model = genAI.getGenerativeModel({
      model: 'gemini-3.1-flash-lite-preview',
      // Reducir bloqueos por contenido sensible
      safetySettings: [
        {
          category: HarmCategory.HARM_CATEGORY_HARASSMENT,
          threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
        },
        {
          category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
          threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
        },
      ],
    });
  }

  async analyzePhoto(
    imageBase64: string,
    mimeType: string,
    activityTitle: string,
    activityDescription: string | null,
  ): Promise<PhotoAnalysisResult> {
    const prompt = `Eres un asistente de verificación de actividades de productividad personal.
    El usuario afirma haber completado la siguiente actividad:
    - Título: ${activityTitle}
    - Descripción: ${activityDescription ?? 'Sin descripción'}

    Analiza la imagen proporcionada y determina si es evidencia real de que la actividad específica fue realizada.

    REGLAS DE EVALUACIÓN:
    1. Sé tolerante con la calidad de la luz, rayones o letra fea, pero sé ESTRICTO con la temática del título.
    2. Si el título o la descripción detallan un tipo de ejercicio matemático específico (ej. "sumas"), la imagen DEBE mostrar operaciones con ese signo (+). Si la imagen muestra operaciones completamente distintas (como multiplicaciones 'x' o divisiones '÷') sin rastro de sumas, debes rechazarla (approved: false).
    3. Si el título es genérico (ej. "Estudiar" o "Leer"), sé más flexible y aprueba si guarda relación parcial.

    Responde ÚNICAMENTE con un JSON válido con esta estructura exacta, sin texto adicional:
    {"approved": false, "reason": "breve explicación en español de lo que encontraste y por qué no coincide con el título"}`;

    try {
      const result = await this.model.generateContent([
        { text: prompt },
        {
          inlineData: {
            mimeType,
            data: imageBase64,
          },
        },
      ]);

      const text = result.response.text().trim();
      const clean = text.replace(/```json|```/g, '').trim();
      return JSON.parse(clean) as PhotoAnalysisResult;
    } catch (error) {
      console.error('Gemini error:', error);
      throw new InternalServerErrorException(
        'Error al analizar la fotografía con IA',
      );
    }
  }

  async generateQuestions(
    activityTitle: string,
    activityDescription: string | null,
  ): Promise<GeneratedQuestions> {
    const prompt = `Eres un asistente de verificación de actividades de productividad personal.
El usuario dice haber completado la siguiente actividad:
- Título: ${activityTitle}
- Descripción: ${activityDescription ?? 'Sin descripción'}

Genera exactamente 3 preguntas cortas y simples en español para verificar que el usuario realmente realizó la actividad.
Las preguntas deben ser específicas al contenido de la actividad, no genéricas.
Responde ÚNICAMENTE con un JSON válido con esta estructura exacta, sin texto adicional:
{"questions": ["pregunta 1", "pregunta 2", "pregunta 3"]}`;

    try {
      const result = await this.model.generateContent(prompt);
      const text = result.response.text().trim();
      const clean = text.replace(/```json|```/g, '').trim();
      return JSON.parse(clean) as GeneratedQuestions;
    } catch (error) {
      console.error('Gemini error:', error);
      throw new InternalServerErrorException(
        'Error al generar las preguntas con IA',
      );
    }
  }

  async evaluateAnswers(
    activityTitle: string,
    activityDescription: string | null,
    questions: string[],
    answers: string[],
  ): Promise<EvaluationResult> {
    const qa = questions
      .map((q, i) => `P${i + 1}: ${q}\nR${i + 1}: ${answers[i] ?? ''}`)
      .join('\n');

    const prompt = `Eres un asistente de verificación de actividades de productividad personal.
El usuario realizó la actividad: "${activityTitle}".
${activityDescription ? `Descripción: ${activityDescription}` : ''}
Evalúa si las siguientes respuestas demuestran que el usuario realizó la actividad.
Sé razonable: una respuesta parcialmente correcta o que demuestre esfuerzo cuenta como correcta.

${qa}

Responde ÚNICAMENTE con un JSON válido con esta estructura exacta, sin texto adicional:
{"results": [true, false, true], "correctCount": 2}
Donde results[i] es true si la respuesta i es correcta.`;

    try {
      const result = await this.model.generateContent(prompt);
      const text = result.response.text().trim();
      const clean = text.replace(/```json|```/g, '').trim();
      return JSON.parse(clean) as EvaluationResult;
    } catch (error) {
      console.error('Gemini error:', error);
      throw new InternalServerErrorException(
        'Error al evaluar las respuestas con IA',
      );
    }
  }
}
