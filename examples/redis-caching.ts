import { error } from "console";
import dotenv from "dotenv";
import {createClient} from 'redis';

dotenv.config();

const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";

const redis = createClient({
  url: redisUrl
});

//cache key
const cacheKey = "demo:products"
const cacheTTLSeconds = 60 // cache will expire after 60 seconds


let DATABASE = ["keyboard", "Mouse", "Laptop"];

async function run() {
    await redis.connect();

    // first req --> Cache Miss
    let cached = await redis.get(cacheKey);

    //cached aside pattern
    if(cached){
        console.log('Cache Hit');
        console.log("data", JSON.parse(cached));
    } else {
        console.log("Cache Miss");
        // read from db
        const products = DATABASE;

        //save the products in redis cahe
        //setEx - also save ttl so that the cache doesn't leave forever
        await redis.setEx(cacheKey, cacheTTLSeconds, JSON.stringify(products));
    }

    // stale cache problem
    DATABASE = ["keyboard", "Mouse", "Laptop", "Desktop"];

    cached = await redis.get(cacheKey);
    console.log("cached data", JSON.parse(cached!));

    //cache invalidation
    // when DB changes - delete your old cache immidiately
    await redis.del(cacheKey);
    console.log('Cache Deleted');
    cached = await redis.get(cacheKey);
    if(!cached){
        console.log("Cache data after delete");
        const freshProducts = DATABASE;
        await redis.setEx(cacheKey, cacheTTLSeconds, JSON.stringify(freshProducts));
         console.log("Fresh data", freshProducts);
    }

   
    await redis.quit();
}

run().catch((error) => {
    console.log("Caching demo failed: ", error);
    process.exit(1);
});