import {parseCookie} from "cookie";
import jwt from "jsonwebtoken";
import UserDto from "../dtos/user.dto.js";
import userDto from "../dtos/user.dto.js";
import tokenService from "../services/token.service.js";
import db from "../db/db.js";

// Regex to validate email and username
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const usernameRegex = /^[a-zA-Z0-9_]+$/

export const validateRegistration = (req, res, next) => {
    let {username, email, password} = req.body
    const errors = []

    // Presence check
    if (!username || typeof username !== 'string') {
        errors.push({ field: 'username', message: 'Username is required and must be text' })
    }
    if (!email || typeof email !== 'string') {
        errors.push({ field: 'email', message: 'Email is required and must be text' })
    }
    if (!password || typeof password !== 'string') {
        errors.push({ field: 'password', message: 'Password is required and must be text' })
    }

    if (errors.length > 0) {
        return res.status(400).json({ status: 'fail', errors })
    }

    username = username.trim()
    email = email.trim().toLowerCase()

    if (username.length < 3 || username.length > 20) {
        errors.push({ field: 'username', message: 'Username must be between 3 and 20 characters long' })
    }
    if (!usernameRegex.test(username)) {
        errors.push({ field: 'username', message: 'Username can only contain letters, numbers, and underscores' })
    }
    if (!emailRegex.test(email)) {
        errors.push({ field: 'email', message: 'Invalid email address format' })
    }
    if (password.length < 8) {
        errors.push({ field: 'password', message: 'Password must be at least 8 characters long' })
    }

    if (errors.length > 0) {
        return res.status(400).json({ status: 'fail', errors })
    }

    req.body.username = username
    req.body.email = email

    next()
}


export const validateUserSearch = (req, res, next) => {
    const {username, limit} = req.query
    const errors = []

    // a repeated parameter (?username=a&username=b) arrives as an array
    if (typeof username !== 'string') {
        return res.status(400).json({ status: 'fail', errors: [{ field: 'username', message: 'Username is required and must be text' }] })
    }

    const search = username.trim()

    if (search.length < 3 || search.length > 20) {
        errors.push({ field: 'username', message: 'Search must be between 3 and 20 characters long' })
    }
    if (!usernameRegex.test(search)) {
        errors.push({ field: 'username', message: 'Search can only contain letters, numbers, and underscores' })
    }

    const parsedLimit = limit === undefined ? 10 : Number(limit)

    if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 20) {
        errors.push({ field: 'limit', message: 'Limit must be a whole number between 1 and 20' })
    }

    if (errors.length > 0) {
        return res.status(400).json({ status: 'fail', errors })
    }

    req.search = {username: search, limit: parsedLimit}

    next()
}

// every field is optional, but at least one must change
export const validateUserUpdate = (req, res, next) => {
    let {username, email, newPassword, currentPassword} = req.body ?? {}
    const errors = []

    for (const [field, value] of Object.entries({username, email, newPassword, currentPassword})) {
        if (value !== undefined && typeof value !== 'string') {
            errors.push({ field, message: `${field} must be text` })
        }
    }
    if (username === undefined && email === undefined && newPassword === undefined) {
        errors.push({ field: 'body', message: 'Nothing to update' })
    }

    if (errors.length > 0) {
        return res.status(400).json({ status: 'fail', errors })
    }

    username = username?.trim()
    email = email?.trim().toLowerCase()

    if (username !== undefined && (username.length < 3 || username.length > 20)) {
        errors.push({ field: 'username', message: 'Username must be between 3 and 20 characters long' })
    }
    if (username !== undefined && !usernameRegex.test(username)) {
        errors.push({ field: 'username', message: 'Username can only contain letters, numbers, and underscores' })
    }
    if (email !== undefined && !emailRegex.test(email)) {
        errors.push({ field: 'email', message: 'Invalid email address format' })
    }
    if (email !== undefined && email.length > 50) {
        errors.push({ field: 'email', message: 'Email must be at most 50 characters long' })
    }
    if (newPassword !== undefined && newPassword.length < 8) {
        errors.push({ field: 'newPassword', message: 'Password must be at least 8 characters long' })
    }

    if (errors.length > 0) {
        return res.status(400).json({ status: 'fail', errors })
    }

    req.body = {username, email, newPassword, currentPassword}

    next()
}

export const validateUserDelete = (req, res, next) => {
    const password = req.body?.password

    if (!password || typeof password !== 'string') {
        return res.status(400).json({ status: 'fail', errors: [{ field: 'password', message: 'Password is required and must be text' }] })
    }

    next()
}

export const validateLogin = (req, res, next) => {
    let {email, password} = req.body

    const errors = []

    //Presence check
    if (!email || typeof email !== 'string') {
        errors.push({ field: 'email', message: 'Email is required and must be text' })
    }
    if (!password || typeof password !== 'string') {
        errors.push({ field: 'password', message: 'Password is required and must be text' })
    }

    //Break if error is already found
    if (errors.length > 0) {
        return res.status(400).json({ status: 'fail', errors })
    }

    email = email.trim().toLowerCase()

    //Regex test for email type
    if (!emailRegex.test(email)) {
        errors.push({ field: 'email', message: 'Invalid email address format' })
    }
    if (password.length < 8) {
        errors.push({ field: 'password', message: 'Password must be at least 8 characters long' })
    }

    if (errors.length > 0) {
        return res.status(400).json({ status: 'fail', errors })
    }

    req.body.email = email

    next()
}

export const protectedAuthMiddleware = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader) {
            return res.status(401).json({
                message: "Unauthorized, no auth header was provided"
            });
        }

        const accessToken = authHeader.split(" ")[1];

        if (!accessToken) {
            return res.status(401).json({
                message: "Unauthorized, no access token received from auth header"
            });
        }

        const userData = tokenService.validateAccess(accessToken);
        if (userData == null) {
            return res.status(401).json({
                message: "Invalid or expired token"
            });
        }

        req.user = userData;

        next();

    } catch (e) {
        console.log(e)
        return res.status(401).json({
            message: e
        });
    }
};


// Websocket Auth middleware

// err.data reaches the client in "connect_error", so it can tell an expired session
// (refresh or log out) from an unverified email (ask to verify)
const socketAuthError = (message, code) => {
    const error = new Error(message)
    error.data = {code}
    return error
}

export const socketAuthMiddleware = async (socket, next) => {
    try {
        const rawCookie = socket.handshake.headers.cookie

        if (!rawCookie){
            return next(socketAuthError("No token found!", "SESSION_EXPIRED"))
        }

        const parsedCookie = parseCookie(rawCookie)

        if (!parsedCookie.refreshToken) {
            return next(socketAuthError("No token found!", "SESSION_EXPIRED"))
        }

        jwt.verify(parsedCookie.refreshToken, process.env.JWT_REFRESH_SECRET)

        const tokenRecord = await db.query(`SELECT user_id FROM tokens WHERE refresh_token = $1`, [parsedCookie.refreshToken])

        if (!tokenRecord || tokenRecord.length === 0) {
            return next(socketAuthError("Auth error: No token or session expired!", "SESSION_EXPIRED"))
        }

        const userRecord = await db.query(`SELECT * FROM users WHERE id = $1`, [tokenRecord[0].user_id])

        if (!userRecord || userRecord.length === 0) {
            return next(socketAuthError("Auth error: User not found!", "SESSION_EXPIRED"))
        }

        if (!userRecord[0].is_activated) {
            return next(socketAuthError("Auth error: email is not verified", "NOT_VERIFIED"))
        }

        socket.user = new userDto(userRecord[0])
        return next()
    } catch (e) {
        return next(socketAuthError("Auth error: Invalid or expired refresh token", "SESSION_EXPIRED"))
    }
}
