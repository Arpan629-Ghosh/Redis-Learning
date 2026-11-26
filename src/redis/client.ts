import {createClient} from 'redis';

export const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

export const redisClient = createClient({url: redisUrl});

redisClient.on("connect", () => {
    console.log("Redis client connected");
});

redisClient.on("ready", () => {
    console.log("Redis client ready");
});


redisClient.on("error", (error) => {
    console.log("Redis client error", error);
});

redisClient.on("end", (error) => {
    console.log("Redis client connection closed", error);
}); 

export async function connectRedis(): Promise<void> {
    if(!redisClient.isOpen){
        await redisClient.connect();
    }

    const pong = await redisClient.ping();
    console.log('====================================');
    console.log("redis ping response", pong);
    console.log('====================================');
}

export async function disconnectRedis(): Promise<void> {
    if(redisClient.isOpen){
        await redisClient.quit();
    }
}