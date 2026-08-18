import { Request, Response, NextFunction } from "express";
import redisClient from "../lib/redis";

export const cacheMiddleware = (ttlSeconds: number = 3600) => {
    return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        
        const bodyString = req.body && Object.keys(req.body).length > 0 ? `${JSON.stringify(req.body)}` : ''
        const cacheKey = `cache:${req.baseUrl}${req.path}:${JSON.stringify(req.query)}${bodyString}`;

        try {
            const cachedData = await redisClient.get(cacheKey)

            if(cachedData){
                res.setHeader('X-Cache', 'HIT')
                res.status(200).json(JSON.parse(cachedData))
                return
            }

            const originalJSON = res.json

            res.json = function (body: any): Response {
                if(res.statusCode >= 200 && res.statusCode < 300){
                    redisClient.set(cacheKey, JSON.stringify(body), {
                        EX: ttlSeconds
                    }).catch(err => console.error('Redis save error:', err))
                }
                res.setHeader('X-Cache', 'MISS')
                return originalJSON.call(this, body)
            }

            next();
        } catch (error) {
            console.error('Cache middleware error: ', error);
            next();
        }
    }
}