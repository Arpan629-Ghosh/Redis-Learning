//publish / subscribe
// publisher sends messages to a channel
// subscriber listens to messages from a channel
// channel is a string that identifies a topic

import dotenv from "dotenv";
import { resolve } from "path";
import {createClient} from 'redis';

dotenv.config();

const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";

const channel = "demo:notifications";

async function run() {
    // needs two clients
    // one client will be to publish and one to subscribe

    const publisher = createClient({
        url: redisUrl
    });

    const subscriber = createClient({
        url: redisUrl
    })

    await publisher.connect();
    await subscriber.connect();

    console.log('publisher connected');
    console.log('subscriber connected');

    console.log("ping ->", await publisher.ping());
    console.log("subscriber listens");

    // subscriber must be active before publish
    await subscriber.subscribe(channel, (message) => {
        const data = JSON.parse(message);
        console.log("subscriber received");
        console.log("title", data.title);
        console.log("message", data.message);
    })

    console.log("subscribe to channel", channel);

    console.log("publisher is now sending event");

    const event = {
        title: "redis course",
        message: 'pub/sub demo'
    }

    const receivers = await publisher.publish(channel, JSON.stringify(event));
    console.log("published event");
    console.log("active subscribers", receivers);


    await new Promise((resolve) => setTimeout(resolve, 300));

    await subscriber.unsubscribe(channel);

    await subscriber.quit();
    await publisher.quit();

    console.log("pub/sub demo done")
}

run().catch((error) => {
    console.log("pub-sub demo failed: ", error);
    process.exit(1);
});