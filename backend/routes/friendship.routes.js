import { Router } from "express";
import friendshipController from "../controllers/friendship.controller.js";
import { protectedAuthMiddleware } from "../middleware/auth.middleware.js";


const router = new Router()

router.get("/friendships", protectedAuthMiddleware, friendshipController.getFriendships)
router.post("/friendships", protectedAuthMiddleware, friendshipController.sendFriendship)
router.post("/friendships/:friendshipID/accept", protectedAuthMiddleware, friendshipController.acceptFriendship)
router.delete("/friendships/:friendshipID", protectedAuthMiddleware, friendshipController.removeFriendship)

export default router
