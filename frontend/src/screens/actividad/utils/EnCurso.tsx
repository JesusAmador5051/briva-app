import * as SecureStore from 'expo-secure-store';

// Parche local: guarda en el dispositivo los IDs de actividades iniciadas
// para que "En curso" sobreviva al refresh mientras el backend no lo guarde.
// Cuando exista un endpoint (PUT /actividades/:id/iniciar) se puede borrar este archivo.
const CLAVE = 'actividadesEnCurso';

export const getEnCurso = async (): Promise<string[]> => {
    try {
        const raw = await SecureStore.getItemAsync(CLAVE);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
};

const guardar = async (ids: string[]) => {
    try {
        await SecureStore.setItemAsync(CLAVE, JSON.stringify(ids));
    } catch { /* no bloquea la app */ }
};

export const marcarEnCurso = async (id: string) => {
    const ids = await getEnCurso();
    if (!ids.includes(id)) await guardar([...ids, id]);
};

export const quitarEnCurso = async (id: string) => {
    const ids = await getEnCurso();
    if (ids.includes(id)) await guardar(ids.filter((x) => x !== id));
};