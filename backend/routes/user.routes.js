import {Router} from "express";
import userController from "../controllers/user.controller.js";
import {validateRegistration, validateLogin, validateUserSearch, validateUserUpdate, validateUserDelete, protectedAuthMiddleware} from "../middleware/auth.middleware.js";

const router = new Router()


router.post("/register", validateRegistration, userController.register)
router.post("/login", validateLogin, userController.login)
router.post("/activate/:link", userController.activate)
router.post("/refresh", userController.refresh)
router.post("/logout", userController.logout)
router.get("/user/:id", protectedAuthMiddleware, userController.getOneUser)
router.put("/user/:id", protectedAuthMiddleware, validateUserUpdate, userController.updateUser)
router.delete("/user/:id", protectedAuthMiddleware, validateUserDelete, userController.deleteUser)
router.get("/recent-matches/:id", protectedAuthMiddleware, userController.getUserMatches)
router.get("/users", protectedAuthMiddleware, validateUserSearch, userController.getUsersByUsername)

// redo activation function to produce new tokens where email is verified
router.post("/resend-activation", protectedAuthMiddleware, userController.resendActivation)

export default router