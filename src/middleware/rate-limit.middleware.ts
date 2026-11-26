import {Request, Response, NextFunction} from 'express'
import { redisClient } from '../redis/client';

const RATE_LIMIT_WINDOW_SECONDS = 60;
const RATE_LIMIT_MAX_REQUESTS = 5;

export async function productRateLimiter(
    req: Request,
    res: Response,
    next: NextFunction
) {
    
    try {

        // each ip will get its own counter in redis
        // let's say one user is crossing the limit - it will not going to block other users
        // real production pattern will be to use redis to store the counter and the timestamp of the first request in the current window
        // react production pattern - behind a proxy like nginx or cloudflare, you can use the X-Forwarded-For header to get the real client IP address

        const ip = req.ip || 'unkonwn';
        const rateLimiterKey = `rate_limit:products:${ip}`;

        const requestCount = await redisClient.incr(rateLimiterKey);

        // after 60 sec redis will delete this key and start from fresh
        if(requestCount === 1){
            await redisClient.expire(rateLimiterKey, RATE_LIMIT_WINDOW_SECONDS)
        }

        res.setHeader("X-RateLimit-Limit", RATE_LIMIT_MAX_REQUESTS);

        res.setHeader("X-RateLimit-Remaining",
            Math.max(0, RATE_LIMIT_MAX_REQUESTS - requestCount)
        );

        if(requestCount > RATE_LIMIT_MAX_REQUESTS){
            return res.status(429).json({
                success: false,
                message: "Too many requests!"
            });
        }
        
        next();
    } catch (error) {
        console.log("Rate Limit Error: ", error);
        next(error)
    }
}