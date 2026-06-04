import { Request, Response, NextFunction } from 'express';
import { validate as isUuid, version as getUuidVersion } from 'uuid';

export const validateIdV7 = (req: Request, res: Response, next: NextFunction) => {
    const id = req.params.id || req.query.id || req.body.id;

    // 1. Verificamos que sea un UUID válido estructuralmente
    if (!id || !isUuid(id)) {
        return res.status(400).json({ error: 'Invalid ID format.' });
    }

    // 2. Verificamos que la versión sea específicamente la 7
    // Nota: uuid.version() detecta la versión basándose en los bits del string
    if (getUuidVersion(id) !== 7) {
        return res.status(403).json({ error: 'Security Alert: Only UUIDv7 is allowed.' });
    }

    next();
};