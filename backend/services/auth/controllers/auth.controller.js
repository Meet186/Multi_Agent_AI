import crypto from "node:crypto";
import { getAuth } from "firebase-admin/auth";
import { app } from "../config/firebase.js";
import User from "../models/user.model.js";
import redis from "../../../shared/redis/redis.js";
export const login = async (req, res) => {
    try {
        const { token } = req.body;
        const decodedToken = await getAuth(app).verifyIdToken(token);
        let user = await User.findOne({ firebaseUid: decodedToken.uid });
        if (!user) {
            user = await User.create({
                firebaseUid: decodedToken.uid,
                name: decodedToken.name,
                email: decodedToken.email,
                avatar: decodedToken.picture
            });
        }
        const sessionId = crypto.randomUUID();
        await redis.set(`session-${sessionId}`, JSON.stringify(
            { userId: user._id,
              name: user.name,
              email: user.email,
              avatar: user.avatar
            }
             
        ), "EX", 60 * 60 * 24 * 7);

        res.cookie("session", sessionId, { httpOnly: true, secure: false, sameSite: "strict", maxAge: 1000 * 60 * 60 * 24 * 7 });
        return res.status(200).json({ user });
    } catch (error) {
        return res.status(500).json({ error: "Internal Server Error" });
    }
}