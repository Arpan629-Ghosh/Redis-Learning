import { createClient } from "redis";
import { redisClient, redisUrl } from "../redis/client";

const notificationChannel = "notifications";

export interface NotificationPayload {
  id: string;
  title: string;
  message: string;
  createdAt: string;
}

export async function publishNotification(
  notification: NotificationPayload,
): Promise<void> {
  await redisClient.publish(notificationChannel, JSON.stringify(notification));
}

const subscriberClient = createClient({ url: redisUrl });

subscriberClient.on("error", (err) => {
  console.error("subs redis error", err);
});

async function startNotificationSubscriber(): Promise<void> {
  await subscriberClient.connect();

  await subscriberClient.subscribe(notificationChannel, (message) => {
    try {
      const notification = JSON.parse(message) as NotificationPayload;

      console.log("New notification received");

      console.log("notification: ", notification);
    } catch {
      console.log("New notification received", message);
    }
  });
}

startNotificationSubscriber().catch((error) => {
    console.error("failed to start notification", error);
    process.exit(1);
})
