import {Request, Response, NextFunction} from 'express';
import { publishNotification } from '../subscribers/notifications.subscribers';

export async function publishNotificationController(req: Request, res: Response, next: NextFunction) {
    try {
        const {title, message} = req.body

        const notification = {
            id: Date.now().toString(),
            title,
            message,
            createdAt: new Date().toString()
        }

        await publishNotification(notification);

        res.status(201).json({
            success: true,
            message: "Notification published successfully",
            data: {
                notification
            }
        })

    } catch (error) {
        next(error)
    }
}