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

export const evaluatePhotoFn = async (activityId: string, photoUri: string) => {
    const formData = new FormData();

    const filename = photoUri.split('/').pop() || 'evidencia.jpg';
    const match = /\.(\w+)$/.exec(filename);
    const type = match ? `image/${match[1]}` : `image/jpeg`;

    formData.append('activityId', activityId);

    formData.append('image', {
        uri: photoUri,
        name: filename,
        type: type,
    } as any);

    const response = await api.post('/verificacion/foto', formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
        transformRequest: (data) => data,
    });

    return response.data;
};

export const manualUnlockFn = async (activityId: string) => {
    const response = await api.post('/verificacion/desbloqueo-manual', {
        activityId,
    });
    return response.data;
};

export const completarSinVerificacionFn = async (activityId: string) => {
    const response = await api.post('/verificacion/completar', { activityId });
    return response.data;
};