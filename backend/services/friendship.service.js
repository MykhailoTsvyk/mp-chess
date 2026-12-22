import db from "../db/db.js"

class friendshipService {
    async getFriendships(userID) {
        // the JOIN picks "the other user" of each row, whichever side the current user is on
        const rows = await db.any(
            `SELECT f.id, f.status, f.sender_id, f.created_at, u.id AS user_id, u.username, u.elo_blitz
             FROM friendships f
             JOIN users u ON u.id = CASE WHEN f.sender_id = $1 THEN f.recipient_id ELSE f.sender_id END
             WHERE f.sender_id = $1 OR f.recipient_id = $1
             ORDER BY f.created_at DESC`,
            [userID]
        )

        const result = {incoming: [], outgoing: [], friends: []}

        for (const row of rows) {
            const item = {
                friendshipID: row.id,
                user: {id: row.user_id, username: row.username, blitz: row.elo_blitz},
                createdAt: row.created_at
            }

            if (row.status === "accepted") result.friends.push(item)
            else if (row.sender_id === userID) result.outgoing.push(item)
            else result.incoming.push(item)
        }

        return result
    }

    // anyone's accepted friends, for their profile; null when the user doesn't exist
    async getFriendsOf(userID) {
        const user = await db.oneOrNone(`SELECT id FROM users WHERE id = $1`, [userID])
        if (!user) return null

        return await db.any(
            `SELECT u.id, u.username, u.elo_blitz AS blitz
             FROM friendships f
             JOIN users u ON u.id = CASE WHEN f.sender_id = $1 THEN f.recipient_id ELSE f.sender_id END
             WHERE (f.sender_id = $1 OR f.recipient_id = $1) AND f.status = 'accepted'
             ORDER BY lower(u.username)`,
            [userID]
        )
    }

    async sendFriendship(senderID, recipientID) {
        try {
            return await db.one(
                `INSERT INTO friendships (sender_id, recipient_id) VALUES ($1, $2) RETURNING id, status, created_at`,
                [senderID, recipientID]
            )
        } catch (e) {
            // 23505: unique_friendship_pair, a row for this pair already exists (either direction)
            if (e.code === "23505") return await this.handleExistingPair(senderID, recipientID)
            // 23503: foreign key, recipient doesn't exist
            if (e.code === "23503") {
                const error = new Error("User not found")
                error.status = 404
                throw error
            }
            throw e
        }
    }

    // the other user already sent a pending request: sending one back accepts it
    async handleExistingPair(senderID, recipientID) {
        const accepted = await db.oneOrNone(
            `UPDATE friendships SET status = 'accepted'
             WHERE sender_id = $2 AND recipient_id = $1 AND status = 'pending'
             RETURNING id, status, created_at`,
            [senderID, recipientID]
        )
        if (accepted) return accepted

        const existing = await db.oneOrNone(
            `SELECT status FROM friendships
             WHERE LEAST(sender_id, recipient_id) = LEAST($1, $2) AND GREATEST(sender_id, recipient_id) = GREATEST($1, $2)`,
            [senderID, recipientID]
        )
        const error = new Error(existing?.status === "accepted" ? "You are already friends" : "Friend request already sent")
        error.status = 409
        throw error
    }

    async acceptFriendship(friendshipID, userID) {
        // null when there's no pending request for this user; the controller turns that into 404
        return await db.oneOrNone(
            `UPDATE friendships SET status = 'accepted' WHERE id = $1 AND recipient_id = $2 AND status = 'pending'
             RETURNING id, sender_id`,
            [friendshipID, userID]
        )
    }

    // either user can delete their friendship, whatever its status: the recipient declines a request,
    // the sender cancels it, and either of two friends unfriends the other.
    // null when the friendship doesn't exist or the user isn't part of it; the controller turns that into 404
    async removeFriendship(friendshipID, userID) {
        return await db.oneOrNone(
            `DELETE FROM friendships WHERE id = $1 AND (sender_id = $2 OR recipient_id = $2)
             RETURNING id, status, sender_id, recipient_id`,
            [friendshipID, userID]
        )
    }

    // how the viewer relates to each of the given users, for search results and profiles:
    // a Map of userID -> {id, status}, where status is "friends", "incoming" (they sent the viewer a request)
    // or "outgoing" (the viewer sent them one); users with no friendship row aren't in the Map
    async getRelations(viewerID, userIDs) {
        const relations = new Map()
        if (userIDs.length === 0) return relations

        const rows = await db.any(
            `SELECT id, status, sender_id, recipient_id FROM friendships
             WHERE (sender_id = $1 AND recipient_id = ANY($2::int[]))
                OR (recipient_id = $1 AND sender_id = ANY($2::int[]))`,
            [viewerID, userIDs]
        )

        for (const row of rows) {
            const otherID = row.sender_id === viewerID ? row.recipient_id : row.sender_id
            const status = row.status === "accepted" ? "friends" : row.sender_id === viewerID ? "outgoing" : "incoming"
            relations.set(otherID, {id: row.id, status})
        }

        return relations
    }
}

export default new friendshipService()
