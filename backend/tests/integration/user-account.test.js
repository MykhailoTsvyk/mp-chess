import {afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi} from "vitest"
import request from "supertest"
import * as bc from "bcrypt"
import db from "../../db/db.js"
import emailService from "../../services/email.service.js"
import gameService from "../../services/game.service.js"
import {createUser, getGameRow, getUser, resetDatabase} from "../helpers/db.js"
import {clearLiveGames} from "../helpers/games.js"
import {connectAs, connectWithCookie, issueTokens, nextEvent, startServer} from "../helpers/server.js"

const PASSWORD = "old-password"

let server
let sendEmail

async function createAccount() {
    const user = await createUser()
    return db.one(`UPDATE users SET password = $1 WHERE id = $2 RETURNING *`, [await bc.hash(PASSWORD, 4), user.id])
}

async function send(user, method, url, body) {
    const {access} = await issueTokens(user)
    return request(server.app)[method](url).set("Authorization", `Bearer ${access}`).send(body)
}

const update = (user, body, id = user.id) => send(user, "put", `/api/user/${id}`, body)
const remove = (user, body, id = user.id) => send(user, "delete", `/api/user/${id}`, body)
const login = (email, password) => request(server.app).post("/api/login").send({email, password})

const startGame = (white, black) => {
    vi.spyOn(Math, "random").mockReturnValue(0)
    return gameService.start([white, black].map(user => ({user, join: () => {}})), `game_${white.id}_${black.id}`, "10+0", () => {})
}

beforeAll(async () => {
    server = await startServer()
})

beforeEach(async () => {
    await resetDatabase()
    vi.spyOn(console, "log").mockImplementation(() => {})
    vi.spyOn(console, "error").mockImplementation(() => {})
    // never send real emails from tests
    sendEmail = vi.spyOn(emailService, "sendActivationEmail").mockResolvedValue()
})

afterEach(() => {
    clearLiveGames()
    vi.restoreAllMocks()
})

afterAll(async () => {
    await server.close()
    await db.$pool.end()
})

describe("updating an account", () => {
    test("changes only the username, without a password, and returns a working session", async () => {
        const user = await createAccount()

        const res = await update(user, {username: "  new_name "})

        expect(res.status).toBe(200)
        expect(res.body.user).toMatchObject({id: user.id, username: "new_name", email: user.email, is_activated: true})
        expect(res.body.user).not.toHaveProperty("password")
        expect(await getUser(user.id)).toEqual({...user, username: "new_name"})
        expect(sendEmail).not.toHaveBeenCalled()

        const cookie = res.headers["set-cookie"][0].split(";")[0]
        expect((await request(server.app).post("/api/refresh").set("Cookie", cookie)).status).toBe(200)
    })

    test("changes the password only with the current one, and ends older sessions", async () => {
        const user = await createAccount()
        const old = await issueTokens(user)

        for (const currentPassword of [undefined, "", "wrong-password"]) {
            expect((await update(user, {newPassword: "new-password", currentPassword})).status).toBe(403)
        }
        expect((await login(user.email, PASSWORD)).status).toBe(200)

        // the new username makes the new token differ even within the same second
        const res = await update(user, {username: "renamed", newPassword: "new-password", currentPassword: PASSWORD})
        expect(res.status).toBe(200)
        expect((await request(server.app).post("/api/refresh").set("Cookie", `refreshToken=${old.refresh}`)).status).toBe(401)
        expect((await login(user.email, PASSWORD)).status).toBe(401)
        expect((await login(user.email, "new-password")).status).toBe(200)
    })

    test("a new email needs the password and has to be verified with a new link", async () => {
        const user = await createAccount()
        await db.none(`INSERT INTO activation_tokens (user_id, token) VALUES ($1, 'old-link')`, [user.id])

        expect((await update(user, {email: "new@test.com"})).status).toBe(403)
        const res = await update(user, {email: "New@Test.com", currentPassword: PASSWORD})

        expect(res.status).toBe(200)
        expect(res.body.user).toMatchObject({email: "new@test.com", is_activated: false})
        expect(sendEmail).toHaveBeenCalledOnce()
        const [recipient, link] = sendEmail.mock.calls[0]
        expect(recipient.email).toBe("new@test.com")

        expect((await request(server.app).post("/api/activate/old-link")).status).toBe(400)
        expect((await request(server.app).post(`/api/activate/${link.split("/").pop()}`)).status).toBe(200)
        expect((await getUser(user.id)).is_activated).toBe(true)
    })

    test("sending the same email keeps it verified", async () => {
        const user = await createAccount()

        const res = await update(user, {username: "renamed", email: user.email})

        expect(res.status).toBe(200)
        expect(res.body.user.is_activated).toBe(true)
        expect(sendEmail).not.toHaveBeenCalled()
    })

    test("resending the link with an older access token uses the current email", async () => {
        const user = await createAccount()
        await update(user, {email: "new@test.com", currentPassword: PASSWORD})

        // `user` still has the old email, so this token does too
        expect((await send(user, "post", "/api/resend-activation")).status).toBe(200)

        expect(sendEmail.mock.lastCall[0].email).toBe("new@test.com")
    })

    test("refuses taken names, invalid fields and other people's accounts", async () => {
        const user = await createAccount()
        const other = await createAccount()

        const takenName = await update(user, {username: other.username})
        expect(takenName.status).toBe(409)
        expect(takenName.body.message).toBe("Username is already taken")
        const takenEmail = await update(user, {email: other.email, currentPassword: PASSWORD})
        expect(takenEmail.status).toBe(409)
        expect(takenEmail.body.message).toBe("Email is already taken")

        const invalid = [undefined, {}, {is_activated: false}, {username: "ab"}, {username: "a b c"}, {username: 123}, {username: null},
            {email: "nope"}, {email: `${"a".repeat(50)}@test.com`}, {newPassword: "short", currentPassword: PASSWORD}]
        for (const body of invalid) {
            expect((await update(user, body)).status).toBe(400)
        }

        expect((await update(user, {username: "hacked"}, other.id)).status).toBe(403)
        expect((await update(user, {username: "hacked"}, "abc")).status).toBe(400)
        expect(await getUser(user.id)).toEqual(user)
        expect(await getUser(other.id)).toEqual(other)
    })

    test("the email can't change during a live game, but the username can", async () => {
        const user = await createAccount()
        await startGame(user, await createAccount())

        expect((await update(user, {email: "new@test.com", currentPassword: PASSWORD})).status).toBe(409)
        expect((await update(user, {username: "renamed"})).status).toBe(200)
    })

    test("connected sockets get the new username", async () => {
        const user = await createAccount()
        const socket = await connectAs(server.url, user)

        try {
            await update(user, {username: "renamed"})
            await vi.waitFor(async () => {
                const [serverSocket] = await server.io.in(`user:${user.id}`).fetchSockets()
                expect(serverSocket.user.username).toBe("renamed")
            })
        } finally {
            socket.close()
        }
    })
})

describe("deleting an account", () => {
    test("removes the user's data and keeps finished games for the opponent", async () => {
        const user = await createAccount()
        const opponent = await createAccount()
        const gameID = await startGame(user, opponent)
        await gameService.resign(opponent.id, gameID)
        const {refresh} = await issueTokens(user)

        const res = await remove(user, {password: PASSWORD})

        expect(res.status).toBe(204)
        expect(res.headers["set-cookie"][0]).toMatch(/^refreshToken=;/)
        expect(await db.oneOrNone(`SELECT id FROM users WHERE id = $1`, [user.id])).toBeNull()
        expect(await db.any(`SELECT id FROM tokens WHERE user_id = $1`, [user.id])).toHaveLength(0)
        expect(await getGameRow(gameID)).toMatchObject({status: "finished", white_player: null, winner_id: null, black_player: opponent.id})

        const matches = await send(opponent, "get", `/api/recent-matches/${opponent.id}`)
        expect(matches.body[0]).toMatchObject({id: gameID, result: "loss", white: {id: null, username: null}})
        expect((await login(user.email, PASSWORD)).status).toBe(401)
        expect((await request(server.app).post("/api/refresh").set("Cookie", `refreshToken=${refresh}`)).status).toBe(401)
    })

    test("removes their friend requests live for the other user, and disconnects their own tabs", async () => {
        const user = await createAccount()
        const other = await createAccount()
        const userSocket = await connectAs(server.url, user)
        const otherSocket = await connectAs(server.url, other)

        try {
            const notified = nextEvent(otherSocket, "notification:new")
            const sent = await send(user, "post", "/api/friendships", {recipientID: other.id})
            const notification = await notified

            const removed = nextEvent(otherSocket, "notification:removed")
            const changed = nextEvent(otherSocket, "friendship:changed", e => e.friendshipID === sent.body.id)
            const disconnected = nextEvent(userSocket, "disconnect")
            expect((await remove(user, {password: PASSWORD})).status).toBe(204)

            expect(await removed).toEqual({id: notification.id})
            await changed
            await disconnected
            expect(await db.any(`SELECT id FROM notifications`)).toHaveLength(0)
            expect(await db.any(`SELECT id FROM friendships`)).toHaveLength(0)
        } finally {
            userSocket.close()
            otherSocket.close()
        }
    })

    test("needs the right password and only works on your own account", async () => {
        const user = await createAccount()
        const other = await createAccount()

        expect((await remove(user)).status).toBe(400)
        expect((await remove(user, {password: "wrong-password"})).status).toBe(403)
        expect((await remove(user, {password: PASSWORD}, other.id)).status).toBe(403)
        expect((await request(server.app).delete(`/api/user/${user.id}`).send({password: PASSWORD})).status).toBe(401)
        expect(await db.any(`SELECT id FROM users`)).toHaveLength(2)
    })

    test("isn't possible during a live game", async () => {
        const user = await createAccount()
        await startGame(user, await createAccount())

        expect((await remove(user, {password: PASSWORD})).status).toBe(409)
        expect(await getUser(user.id)).toBeTruthy()
    })
})

test("demo accounts can't be changed or deleted", async () => {
    const user = await createAccount()
    const demo = await db.one(`UPDATE users SET email = 'demo1@example.com' WHERE id = $1 RETURNING *`, [user.id])

    expect((await update(demo, {username: "hacked"})).status).toBe(403)
    expect((await update(demo, {newPassword: "new-password", currentPassword: PASSWORD})).status).toBe(403)
    expect((await remove(demo, {password: PASSWORD})).status).toBe(403)
    expect(await getUser(demo.id)).toEqual(demo)
})

describe("logging out", () => {
    test("ends the session in the database and clears the cookie", async () => {
        const user = await createAccount()
        const {refresh} = await issueTokens(user)

        const res = await request(server.app).post("/api/logout").set("Cookie", `refreshToken=${refresh}`)

        expect(res.status).toBe(204)
        expect(res.headers["set-cookie"][0]).toMatch(/^refreshToken=;.*HttpOnly/)
        expect(await db.any(`SELECT id FROM tokens WHERE user_id = $1`, [user.id])).toHaveLength(0)
        expect((await request(server.app).post("/api/refresh").set("Cookie", `refreshToken=${refresh}`)).status).toBe(401)
        await expect(connectWithCookie(server.url, `refreshToken=${refresh}`)).rejects.toThrow()
    })

    test("an old cookie doesn't end a newer session from another device", async () => {
        const user = await createAccount()
        const old = await issueTokens(user)
        // the next login must land in a later second, or its token would be identical
        await new Promise(resolve => setTimeout(resolve, 1100))
        const current = await issueTokens(user)

        expect((await request(server.app).post("/api/logout").set("Cookie", `refreshToken=${old.refresh}`)).status).toBe(204)

        expect((await request(server.app).post("/api/refresh").set("Cookie", `refreshToken=${current.refresh}`)).status).toBe(200)
    })

    test("works without a cookie or with an invalid one", async () => {
        expect((await request(server.app).post("/api/logout")).status).toBe(204)
        expect((await request(server.app).post("/api/logout").set("Cookie", "refreshToken=nonsense")).status).toBe(204)
    })
})
