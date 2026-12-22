import userService from "../services/user.service.js";
import emailService from "../services/email.service.js";
import tokenService from "../services/token.service.js";
import userDto from "../dtos/user.dto.js";

// secure: only sent over HTTPS, so it's off for http://localhost in development
// sameSite lax: not sent with requests started by other sites (frontend and API share one domain)
const REFRESH_COOKIE_OPTIONS = {
    maxAge: 14 * 24 * 60 * 60 * 1000,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax"
}

// the :id of a request that may only touch the user's own account; answers the request and returns null otherwise
const requireOwnID = (req, res) => {
    const userID = Number(req.params.id)

    if (!Number.isInteger(userID)) {
        res.status(400).json({message: "Invalid user id"})
        return null
    }
    if (userID !== req.user.id) {
        res.status(403).json({message: "You can only change your own account"})
        return null
    }
    return userID
}

const sendError = (res, e) => {
    if (e.status) return res.status(e.status).json({message: e.message})

    console.error(e)
    return res.status(500).json({message: "Internal server error"})
}

class userController {
    async register(req, res) {
        const {username, email, password} = req.body
        try {
            const userData = await userService.registerUser(username, email, password)
            const link = await userService.generateActivationLink(userData.user.id)
            await emailService.sendActivationEmail(userData.user, link)
            res.cookie('refreshToken', userData.refresh, REFRESH_COOKIE_OPTIONS)
            res.json({access: userData.access, user: userData.user})
        } catch (e) {
            res.status(e.status || 400).json({
                message: e.message || 'Registration error'
            })
        }

    }

    async login(req, res) {
        const {email, password} = req.body

        try {
            const result = await userService.loginUser(email, password)
            res.cookie('refreshToken', result.refresh, REFRESH_COOKIE_OPTIONS)
            res.json({
                access: result.access,
                user: result.user
            })
        } catch (e) {
            res.status(401).json({message: e.message})
        }
    }

    async activate(req, res) {
        try {
            const activationLink = req.params.link

            const user = await userService.activate(activationLink)

            // same token payload as login and register
            const tokens = tokenService.generateTokens({...new userDto(user)})

            await tokenService.saveToken(user.id, tokens.refresh)

            res.cookie("refreshToken", tokens.refresh, REFRESH_COOKIE_OPTIONS)

            return res.json({
                accessToken: tokens.access,
                user: new userDto(user)
            })

        } catch (e) {
            console.log(e)

            return res.status(400).json({
                message: e.message
            })
        }
    }


    async resendActivation(req, res){
        try {
            // from the DB: an older access token can still hold a previous email
            const user = await userService.getUserByID(req.user.id)
            if (!user) return res.status(404).json({message: "User not found"})

            const activationLink = await userService.generateActivationLink(user.id)
            await emailService.sendActivationEmail(new userDto(user), activationLink)
            return res.status(200).json({
                message: "Link was sent to the email!"
            })
        } catch (e) {
            console.log(e)
            res.status(400).json({
                message: "Error: Activation link was not sent"
            })
        }
    }

    // no access token needed, so an expired session can still log out
    async logout(req, res) {
        try {
            const {refreshToken} = req.cookies
            if (refreshToken) await tokenService.removeToken(refreshToken)

            const {maxAge, ...cookieOptions} = REFRESH_COOKIE_OPTIONS
            res.clearCookie('refreshToken', cookieOptions)
            return res.status(204).end()
        } catch (e) {
            console.error(e)
            return res.status(500).json({message: "Logout failed"})
        }
    }

    async refresh(req, res){
        try {
            const {refreshToken} = req.cookies
            const tokens = await userService.refresh(refreshToken)
            res.cookie('refreshToken', tokens.refresh, REFRESH_COOKIE_OPTIONS)
            res.json({access: tokens.access, user: tokens.user})
        } catch (e) {
            res.status(401).json({
                message: e.message
            })
        }

    }

    async getOneUser(req, res) {
        const userID = Number(req.params.id)

        if (!Number.isInteger(userID)) {
            return res.status(400).json({message: "Invalid user id"})
        }

        try {
            const profile = await userService.getProfile(userID, req.user.id)

            if (!profile) {
                return res.status(404).json({message: "User not found"})
            }

            return res.json(profile)
        } catch (e) {
            console.log(e)
            return res.status(500).json({message: "Internal server error"})
        }
    }

    async updateUser(req, res) {
        const userID = requireOwnID(req, res)
        if (userID === null) return

        try {
            const {access, refresh, user, isEmailChanged} = await userService.updateUser(userID, req.body)
            res.cookie('refreshToken', refresh, REFRESH_COOKIE_OPTIONS)

            if (isEmailChanged) {
                // the change is already saved; the user can ask for another link if this fails
                try {
                    await emailService.sendActivationEmail(user, await userService.generateActivationLink(userID))
                } catch (e) {
                    console.error(e)
                }
            }

            return res.json({access, user})
        } catch (e) {
            return sendError(res, e)
        }
    }

    async deleteUser(req, res) {
        const userID = requireOwnID(req, res)
        if (userID === null) return

        try {
            await userService.deleteUser(userID, req.body.password)

            const {maxAge, ...cookieOptions} = REFRESH_COOKIE_OPTIONS
            res.clearCookie('refreshToken', cookieOptions)
            return res.status(204).end()
        } catch (e) {
            return sendError(res, e)
        }
    }

    async getUserMatches(req, res) {
        const userID = Number(req.params.id)

        if (!Number.isInteger(userID)) {
            return res.status(400).json({message: "Invalid user id"})
        }

        const limit = req.query.limit === undefined ? 5 : Number(req.query.limit)
        const offset = req.query.offset === undefined ? 0 : Number(req.query.offset)

        if (!Number.isInteger(limit) || limit < 1 || limit > 50 || !Number.isInteger(offset) || offset < 0) {
            return res.status(400).json({message: "Invalid limit or offset"})
        }

        try {
            const matches = await userService.getUserMatches(userID, limit, offset)

            if (!matches) {
                return res.status(404).json({message: "User not found"})
            }

            return res.json(matches)
        } catch (e) {
            console.log(e)
            return res.status(500).json({message: "Internal server error, no matches retrieved"})
        }
    }

    async getUsersByUsername(req, res) {
        const {username, limit} = req.search

        try {
            let users = await userService.getUsersByUsername(username, limit, req.user.id)
            return res.status(200).json({users})
        } catch (e) {
            console.log(e)
            return res.status(500).json({message: "Bad request"})
        }
    }

}

export default new userController()