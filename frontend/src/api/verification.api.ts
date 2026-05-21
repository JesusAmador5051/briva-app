import api from "./axios";

export interface PreguntaOptionMultiple {
    question: string;
    options: string[];
}

export const generateQuestionsFn = async (activityId: string) => {
    const response = await api.post('/verificacion/preguntas/generar', {
        activityId,
    });
    return response.data;
};

export const evaluateQuestionsFn = async (activityId: string, answers: string[]) => {
    const response = await api.post('/verificacion/preguntas/evaluar', {
        activityId,
        answers,
    });
    return response.data;
};

export const evaluatePhotoFn = async (activityId: string, base64Photo: string, mimetype: string) => {
    const response = await api.post('/verificacion/foto', {
        activityId,
        photo: base64Photo, 
        mimetype,
    });
    return response.data;
};