// string
// hash
// list
// set
// sorted set
// ttl

//string --> stores one value under one key e.g. key: "name", value: "John Doe". We can store any type of data in string format, including numbers, JSON, and binary data. Strings are the most basic and commonly used data type in Redis.

import dotenv from "dotenv";
import {createClient} from 'redis';

dotenv.config();

const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";

const redis = createClient({
  url: redisUrl
});

async function run(){
    // open connection to redis server
    await redis.connect();
    console.log("Connected to Redis server");
    console.log("ping", await redis.ping());

    //string
    const stringKey = "demo:page_views";

    await redis.set(stringKey, "100");

    const pageViews = await redis.get(stringKey);
    console.log(`Page views: ${pageViews}`);

    // redis strings can also work like counters, we can increment or decrement the value of a string key using the INCR and DECR commands. This is useful for tracking things like page views, likes, or any other metric that can be represented as a number.

    const afterIncr = await redis.incr(stringKey);
    console.log(`Page views after increment: ${afterIncr}`);

    // hash: redis hashes are a data structure that allows you to store multiple key-value pairs under a single key. They are useful for representing objects or entities with multiple attributes. For example, you can use a hash to store user information, where the key is the user ID and the value is a hash containing fields like name, email, and age.

    const hashKey = "demo:user:profile";

    await redis.hSet(hashKey, {
        name: "John Doe",
        email: "john.doe@example.com",
        age: "30"
    });

    const userProfile = await redis.hGetAll(hashKey);
    console.log(`User profile: ${JSON.stringify(userProfile)}`);

    // list: redis lists are ordered collections of strings that can be used to store multiple values under a single key. They are useful for implementing queues, stacks, or any other data structure that requires ordering. You can add elements to the head or tail of the list, and you can also retrieve elements by their index.

    const listKey = "demo:messages";
    await redis.lPush(listKey, "Hello");
    // await redis.rPush(listKey, "World");
    await redis.lPush(listKey, "World");

    //lpush adds an element to the head of the list, while rpush adds an element to the tail of the list. In this example, we first add "Hello" to the head of the list using lpush, and then we add "World" to the head of the list using lpush again. As a result, the final order of elements in the list will be ["World", "Hello"].
    //lrange retrieves a range of elements from the list, based on their index. In this example, we retrieve all elements from the list using lrange with a start index of 0 and an end index of -1, which means "from the first element to the last element". The result is an array containing the elements in the order they were added to the list.

    const messages = await redis.lRange(listKey, 0, -1);
    console.log("Messages: ", messages);

    //set: redis sets are unordered collections of unique strings that can be used to store multiple values under a single key. They are useful for representing relationships, such as friends or followers, and for performing set operations like union, intersection, and difference.

    const setKey = "demo:tags";
    await redis.sAdd(setKey, "redis");
    await redis.sAdd(setKey, "database");
    await redis.sAdd(setKey, "nosql");
    await redis.sAdd(setKey, "database"); // duplicate value, will not be added
    const tagCount = await redis.sCard(setKey);
    console.log(`Number of unique tags: ${tagCount}`);
    const tags = await redis.sMembers(setKey);
    console.log("Tags: ", tags);

    //sorted set: redis sorted sets are similar to sets, but they maintain a unique score for each member, which allows you to order the elements based on their scores. They are useful for implementing leaderboards, ranking systems, or any other scenario where you need to sort elements based on a specific criterion.

    const sortedSetKey = "demo:leaderboard";
    await redis.zAdd(sortedSetKey, [
        { score: 100, value: "Alice" },
        { score: 200, value: "Bob" },
        { score: 150, value: "Charlie" }
    ]);
    
    const newScore = await redis.zIncrBy(sortedSetKey, 50, "Alice");
    console.log(`Alice's new score: ${newScore}`);

    const rank = await redis.zRevRank(sortedSetKey, "Alice");
    console.log("Alice's rank: ", rank); // +1 because rank is zero-based
    const leaderboard = await redis.zRange(sortedSetKey, 0, -1, { REV: true });
    console.log("Leaderboard: ", leaderboard);

    //ttl: redis allows you to set an expiration time (time-to-live) for keys, which means that the key will be automatically deleted after the specified time has passed. This is useful for caching, session management, or any other scenario where you want to limit the lifetime of a key.

    const ttlKey = "demo:temp_key";
    await redis.set(ttlKey, "This is a temporary key");
    await redis.expire(ttlKey, 10); // set expiration time to 10 seconds
    const ttl = await redis.ttl(ttlKey);
    console.log(`Time-to-live for ${ttlKey}: ${ttl} seconds`);


    await redis.quit();
}

run().catch((error) => {
    console.error("Error connecting to Redis server:", error);
    process.exit(1);
});