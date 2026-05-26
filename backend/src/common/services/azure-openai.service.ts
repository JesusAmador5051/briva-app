import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

export interface PhotoAnalysisResult {
  approved: boolean;
  feedback: string;
}

export interface GeneratedQuestions {
  questions: string[];
}

export interface EvaluationResult {
  results: { question: string; correct: boolean; feedback: string }[];
  correctCount: number;
}

@Injectable()
export class AzureOpenAIService {
  private client: OpenAI;
  private deployment: string;

  constructor(private readonly configService: ConfigService) {
    this.deployment = this.configService.getOrThrow<string>(
      'AZURE_OPENAI_DEPLOYMENT',
    );

    this.client = new OpenAI({
      baseURL: this.configService.getOrThrow<string>('AZURE_OPENAI_ENDPOINT'),
      apiKey: this.configService.getOrThrow<string>('AZURE_OPENAI_KEY'),
    });
  }

  // Analiza una foto para verificar que el usuario realizó la actividad
  async analyzePhoto(
    base64Image: string,
    mimeType: string,
    activityTitle: string,
    activityDescription: string | null,
  ): Promise<PhotoAnalysisResult> {
    try {
      const response = await this.client.chat.completions.create({
        model: this.deployment,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `Eres un verificador de actividades. El usuario dice haber completado: "${activityTitle}".${activityDescription ? ` Descripción: ${activityDescription}` : ''}. Analiza la imagen adjunta y determina si es evidencia válida. Responde SOLO con este JSON exacto, sin explicaciones ni texto adicional: {"approved": true, "feedback": "razón breve"} o {"approved": false, "feedback": "razón breve"}`,
              },
              {
                type: 'image_url',
                image_url: {
                  url: `data:${mimeType};base64,${base64Image}`,
                  detail: 'low',
                },
              },
            ],
          },
        ],
        max_completion_tokens: 3000,
      });

      console.log('RESPUESTA IA RAW:', JSON.stringify(response.choices[0]));

      const content = response.choices[0]?.message?.content ?? '';
      console.log('CONTENIDO:', content);

      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new InternalServerErrorException(
          'La IA no devolvió un JSON válido: ' + content,
        );
      }
      const parsed = JSON.parse(jsonMatch[0]) as PhotoAnalysisResult;
      return parsed;
    } catch (error) {
      throw new InternalServerErrorException(
        `Error al analizar la foto: ${error instanceof Error ? error.message : 'Error desconocido'}`,
      );
    }
  }

  // Genera preguntas para verificar que el usuario realizó la actividad
  async generateQuestions(
    activityTitle: string,
    activityDescription: string | null,
  ): Promise<GeneratedQuestions> {
    try {
      const response = await this.client.chat.completions.create({
        model: this.deployment,
        messages: [
          {
            role: 'user',
            content: `Eres un verificador de actividades. El usuario completó la actividad: "${activityTitle}".${activityDescription ? ` Descripción: ${activityDescription}` : ''}

Genera exactamente 3 preguntas abiertas en español para verificar que realmente la realizó. Las preguntas deben ser específicas y solo respondibles si la hizo.

Responde ÚNICAMENTE con este JSON sin texto adicional:
{
  "questions": ["pregunta 1", "pregunta 2", "pregunta 3"]
}`,
          },
        ],
        max_completion_tokens: 3000,
      });

      const content = response.choices[0]?.message?.content ?? '';
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new InternalServerErrorException(
          'La IA no devolvió un JSON válido: ' + content,
        );
      }
      return JSON.parse(jsonMatch[0]) as GeneratedQuestions;
    } catch (error) {
      throw new InternalServerErrorException(
        `Error al generar preguntas: ${error instanceof Error ? error.message : 'Error desconocido'}`,
      );
    }
  }

  // Evalúa las respuestas del usuario a las preguntas generadas
  async evaluateAnswers(
    activityTitle: string,
    activityDescription: string | null,
    questions: string[],
    answers: string[],
  ): Promise<EvaluationResult> {
    try {
      const qa = questions
        .map(
          (q, i) =>
            `P${i + 1}: ${q}\nR${i + 1}: ${answers[i] ?? '(sin respuesta)'}`,
        )
        .join('\n\n');

      const response = await this.client.chat.completions.create({
        model: this.deployment,
        messages: [
          {
            role: 'user',
            content: `Eres un evaluador de actividades. El usuario completó: "${activityTitle}".${activityDescription ? ` Descripción: ${activityDescription}` : ''}

Evalúa si estas respuestas demuestran que realmente realizó la actividad:

${qa}

Responde ÚNICAMENTE con este JSON sin texto adicional:
{
  "results": [
    { "question": "pregunta", "correct": true o false, "feedback": "feedback breve" }
  ],
  "correctCount": número
}`,
          },
        ],
        max_completion_tokens: 3000,
      });

      const content = response.choices[0]?.message?.content ?? '';
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new InternalServerErrorException(
          'La IA no devolvió un JSON válido: ' + content,
        );
      }
      return JSON.parse(jsonMatch[0]) as EvaluationResult;
    } catch (error) {
      throw new InternalServerErrorException(
        `Error al evaluar respuestas: ${error instanceof Error ? error.message : 'Error desconocido'}`,
      );
    }
  }
}
