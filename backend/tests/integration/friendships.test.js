import {afterAll, beforeAll, beforeEach, afterEach, describe, expect, test, vi} from "vitest"
import request from "supertest"
import db from "../../db/db.js"
import {createUser, resetDatabase} from "../helpers/db.js"
import {connectAs, issueTokens, nextEvent, startServer} from "../helpers/server.js"

let server

// an HTTP client for one user, logged in with a real access token
async function as(user) {
    const {access} = await issueTokens(user)
    const auth = (req) => req.set("Authorization", `Bearer ${access}`)
    return {
        get: (url) => auth(request(server.app).get(url)),
        post: (url, body) => auth(request(server.app).post(url)).send(body),
        delete: (url) => auth(request(server.app).delete(url)),
    }
}

const friendRequestNotifications = (userID) =>
    db.any(`SELECT * FROM notifications WHERE user_id = $1 AND type = 'friend_request'`, [userID])

// notifications are saved after the response is sent, so the tests wait for the row to appear
async function waitForNotifications(userID, type, count = 1) {
    for (let i = 0; i < 50; i++) {
        const rows = await db.any(`SELECT * FROM notifications WHERE user_id = $1 AND type = $2`, [userID, type])
        if (rows.length >= count) return rows
        await new Promise(resolve => setTimeout(resolve, 20))
    }
    throw new Error(`no ${type} notification for user ${userID}`)
}

beforeAll(async () => {
    server = await startServer()
})

beforeEach(async () => {
    await resetDatabase()
    vi.spyOn(console, "error").mockImplementation(() => {})
    vi.spyOn(console, "log").mockImplementation(() => {})
})

afterEach(() => vi.restoreAllMocks())

afterAll(async () => {
    await server.close()
    await db.$pool.end()
})

describe("sending a friend request", () => {
    test("creates a pending request that both users see from their own side", async () => {
        const alice = await createUser()
        const bob = await createUser()

        const sent = await (await as(alice)).post("/api/friendships", {recipientID: bob.id})
        expect(sent.status).toBe(201)
        expect(sent.body.status).toBe("pending")

        const aliceView = (await (await as(alice)).get("/api/friendships")).body
        const bobView = (await (await as(bob)).get("/api/friendships")).body

        expect(aliceView.outgoing).toHaveLength(1)
        expect(aliceView.outgoing[0]).toMatchObject({friendshipID: sent.body.id, user: {id: bob.id, username: bob.username}})
        expect(aliceView.incoming).toHaveLength(0)
        expect(bobView.incoming[0]).toMatchObject({friendshipID: sent.body.id, user: {id: alice.id}})
        expect(bobView.friends).toHaveLength(0)
    })

    test("notifies the recipient", async () => {
        const alice = await createUser()
        const bob = await createUser()

        const sent = await (await as(alice)).post("/api/friendships", {recipientID: bob.id})

        const [notification] = await waitForNotifications(bob.id, "friend_request")
        expect(notification.data).toEqual({fromUserID: alice.id, fromUsername: alice.username, friendshipID: sent.body.id})
    })

    test("rejects invalid, self, unknown and duplicate requests", async () => {
        const alice = await createUser()
        const bob = await createUser()
        const client = await as(alice)

        expect((await client.post("/api/friendships", {recipientID: "abc"})).status).toBe(400)
        expect((await client.post("/api/friendships", {})).status).toBe(400)
        expect((await client.post("/api/friendships", {recipientID: alice.id})).status).toBe(400)
        expect((await client.post("/api/friendships", {recipientID: 9999})).status).toBe(404)

        expect((await client.post("/api/friendships", {recipientID: bob.id})).status).toBe(201)
        const again = await client.post("/api/friendships", {recipientID: bob.id})
        expect(again.status).toBe(409)
        expect(again.body.message).toBe("Friend request already sent")
    })

    test("sending one back to someone who already asked makes you friends and clears their request", async () => {
        const alice = await createUser()
        const bob = await createUser()

        const first = await (await as(alice)).post("/api/friendships", {recipientID: bob.id})
        await waitForNotifications(bob.id, "friend_request")

        const reply = await (await as(bob)).post("/api/friendships", {recipientID: alice.id})
        expect(reply.status).toBe(201)
        expect(reply.body).toMatchObject({id: first.body.id, status: "accepted"})

        await waitForNotifications(alice.id, "friend_accepted")
        await vi.waitFor(async () => expect(await friendRequestNotifications(bob.id)).toHaveLength(0))

        const again = await (await as(alice)).post("/api/friendships", {recipientID: bob.id})
        expect(again.status).toBe(409)
        expect(again.body.message).toBe("You are already friends")
    })

    test("needs a logged-in user", async () => {
        expect((await request(server.app).get("/api/friendships")).status).toBe(401)
        expect((await request(server.app).post("/api/friendships").send({recipientID: 1})).status).toBe(401)
    })
})

describe("accepting a friend request", () => {
    test("makes them friends, notifies the sender and removes the request notification", async () => {
        const alice = await createUser()
        const bob = await createUser({blitz: 1234})
        const sent = await (await as(alice)).post("/api/friendships", {recipientID: bob.id})
        await waitForNotifications(bob.id, "friend_request")

        const accepted = await (await as(bob)).post(`/api/friendships/${sent.body.id}/accept`)
        expect(accepted.status).toBe(204)

        const aliceView = (await (await as(alice)).get("/api/friendships")).body
        expect(aliceView.outgoing).toHaveLength(0)
        expect(aliceView.friends[0]).toMatchObject({friendshipID: sent.body.id, user: {id: bob.id, blitz: 1234}})

        const [notification] = await waitForNotifications(alice.id, "friend_accepted")
        expect(notification.data).toMatchObject({fromUserID: bob.id, friendshipID: sent.body.id})
        await vi.waitFor(async () => expect(await friendRequestNotifications(bob.id)).toHaveLength(0))
    })

    test("only the recipient can accept, and only once", async () => {
        const alice = await createUser()
        const bob = await createUser()
        const carol = await createUser()
        const sent = await (await as(alice)).post("/api/friendships", {recipientID: bob.id})

        expect((await (await as(alice)).post(`/api/friendships/${sent.body.id}/accept`)).status).toBe(404)
        expect((await (await as(carol)).post(`/api/friendships/${sent.body.id}/accept`)).status).toBe(404)
        expect((await (await as(bob)).post(`/api/friendships/${sent.body.id}/accept`)).status).toBe(204)
        expect((await (await as(bob)).post(`/api/friendships/${sent.body.id}/accept`)).status).toBe(404)
        expect((await (await as(bob)).post(`/api/friendships/abc/accept`)).status).toBe(400)
    })
})

describe("removing a friendship", () => {
    test("the recipient declines a request, and its notification goes with it", async () => {
        const alice = await createUser()
        const bob = await createUser()
        const sent = await (await as(alice)).post("/api/friendships", {recipientID: bob.id})
        await waitForNotifications(bob.id, "friend_request")

        expect((await (await as(bob)).delete(`/api/friendships/${sent.body.id}`)).status).toBe(204)

        expect((await (await as(alice)).get("/api/friendships")).body.outgoing).toHaveLength(0)
        await vi.waitFor(async () => expect(await friendRequestNotifications(bob.id)).toHaveLength(0))
        // declining doesn't block a new request later
        expect((await (await as(alice)).post("/api/friendships", {recipientID: bob.id})).status).toBe(201)
    })

    test("the sender cancels their own request", async () => {
        const alice = await createUser()
        const bob = await createUser()
        const sent = await (await as(alice)).post("/api/friendships", {recipientID: bob.id})
        await waitForNotifications(bob.id, "friend_request")

        expect((await (await as(alice)).delete(`/api/friendships/${sent.body.id}`)).status).toBe(204)

        expect((await (await as(bob)).get("/api/friendships")).body.incoming).toHaveLength(0)
        await vi.waitFor(async () => expect(await friendRequestNotifications(bob.id)).toHaveLength(0))
    })

    test("either friend can unfriend the other", async () => {
        const alice = await createUser()
        const bob = await createUser()
        const sent = await (await as(alice)).post("/api/friendships", {recipientID: bob.id})
        await (await as(bob)).post(`/api/friendships/${sent.body.id}/accept`)

        expect((await (await as(alice)).delete(`/api/friendships/${sent.body.id}`)).status).toBe(204)

        expect((await (await as(alice)).get("/api/friendships")).body.friends).toHaveLength(0)
        expect((await (await as(bob)).get("/api/friendships")).body.friends).toHaveLength(0)
    })

    test("someone outside the friendship can't remove it", async () => {
        const alice = await createUser()
        const bob = await createUser()
        const carol = await createUser()
        const sent = await (await as(alice)).post("/api/friendships", {recipientID: bob.id})

        expect((await (await as(carol)).delete(`/api/friendships/${sent.body.id}`)).status).toBe(404)
        expect((await (await as(carol)).delete(`/api/friendships/abc`)).status).toBe(400)
        expect((await (await as(bob)).get("/api/friendships")).body.incoming).toHaveLength(1)
    })
})

describe("friendship status in search and profiles", () => {
    test("search results say how the searcher relates to each player", async () => {
        const me = await createUser()
        const friend = await createUser()
        const asked = await createUser()
        const asker = await createUser()
        const stranger = await createUser()

        const toFriend = await (await as(me)).post("/api/friendships", {recipientID: friend.id})
        await (await as(friend)).post(`/api/friendships/${toFriend.body.id}/accept`)
        const toAsked = await (await as(me)).post("/api/friendships", {recipientID: asked.id})
        const fromAsker = await (await as(asker)).post("/api/friendships", {recipientID: me.id})

        const res = await (await as(me)).get("/api/users?username=player")
        expect(res.status).toBe(200)
        const byID = Object.fromEntries(res.body.users.map((u) => [u.id, u.friendship]))

        expect(byID[friend.id]).toEqual({id: toFriend.body.id, status: "friends"})
        expect(byID[asked.id]).toEqual({id: toAsked.body.id, status: "outgoing"})
        expect(byID[asker.id]).toEqual({id: fromAsker.body.id, status: "incoming"})
        expect(byID[stranger.id]).toBeNull()
        expect(byID[me.id]).toBeNull()
    })

    test("a profile shows the viewer's friendship with that player, and none on your own", async () => {
        const me = await createUser()
        const other = await createUser()
        const sent = await (await as(me)).post("/api/friendships", {recipientID: other.id})

        expect((await (await as(me)).get(`/api/user/${other.id}`)).body.friendship).toEqual({id: sent.body.id, status: "outgoing"})
        expect((await (await as(other)).get(`/api/user/${me.id}`)).body.friendship).toEqual({id: sent.body.id, status: "incoming"})
        expect((await (await as(me)).get(`/api/user/${me.id}`)).body.friendship).toBeNull()
    })
})

describe("live updates", () => {
    test("both users get friendship:changed, and the recipient gets the notification then its removal", async () => {
        const alice = await createUser()
        const bob = await createUser()
        const aliceSocket = await connectAs(server.url, alice)
        const bobSocket = await connectAs(server.url, bob)

        try {
            const aliceChanged = nextEvent(aliceSocket, "friendship:changed")
            const bobChanged = nextEvent(bobSocket, "friendship:changed")
            const bobNotified = nextEvent(bobSocket, "notification:new")

            const sent = await (await as(alice)).post("/api/friendships", {recipientID: bob.id})

            expect(await aliceChanged).toEqual({friendshipID: sent.body.id})
            expect(await bobChanged).toEqual({friendshipID: sent.body.id})
            const notification = await bobNotified
            expect(notification.type).toBe("friend_request")

            const bobRemoved = nextEvent(bobSocket, "notification:removed")
            const aliceChangedAgain = nextEvent(aliceSocket, "friendship:changed")

            await (await as(bob)).delete(`/api/friendships/${sent.body.id}`)

            expect(await bobRemoved).toEqual({id: notification.id})
            expect(await aliceChangedAgain).toEqual({friendshipID: sent.body.id})
        } finally {
            aliceSocket.close()
            bobSocket.close()
        }
    })
})

describe("a player's friends on their profile", () => {
    test("anyone logged in sees a player's accepted friends, sorted by name, without pending requests", async () => {
        const player = await createUser()
        const friendB = await db.one(`UPDATE users SET username = 'bravo', elo_blitz = 1300 WHERE id = $1 RETURNING *`, [(await createUser()).id])
        const friendA = await db.one(`UPDATE users SET username = 'Alpha' WHERE id = $1 RETURNING *`, [(await createUser()).id])
        const pending = await createUser()
        const viewer = await createUser()

        for (const friend of [friendB, friendA]) {
            const sent = await (await as(friend)).post("/api/friendships", {recipientID: player.id})
            await (await as(player)).post(`/api/friendships/${sent.body.id}/accept`)
        }
        await (await as(player)).post("/api/friendships", {recipientID: pending.id})

        const res = await (await as(viewer)).get(`/api/user/${player.id}/friends`)

        expect(res.status).toBe(200)
        expect(res.body.friends).toEqual([
            {id: friendA.id, username: "Alpha", blitz: 800},
            {id: friendB.id, username: "bravo", blitz: 1300},
        ])
    })

    test("an empty list, 404 for an unknown player, 400 for a bad id, and 401 when logged out", async () => {
        const player = await createUser()
        const client = await as(player)

        expect((await client.get(`/api/user/${player.id}/friends`)).body).toEqual({friends: []})
        expect((await client.get("/api/user/9999/friends")).status).toBe(404)
        expect((await client.get("/api/user/abc/friends")).status).toBe(400)
        expect((await request(server.app).get(`/api/user/${player.id}/friends`)).status).toBe(401)
    })
})
