export const getNivel = (xp: number) => {
    const niveles = [
        { nivel: 1, min: 0, max: 500 },
        { nivel: 2, min: 500, max: 1000 },
        { nivel: 3, min: 1000, max: 2000 },
        { nivel: 4, min: 2000, max: 3500 },
        { nivel: 5, min: 3500, max: 5000 },
        { nivel: 6, min: 5000, max: 8000 },
        { nivel: 7, min: 8000, max: 12000 },
    ];
    const found = niveles.find(n => xp >= n.min && xp < n.max) ?? niveles[niveles.length - 1];
    return found;
};
