import friendshipService from "../services/friendship.service.js"
import notificationService from "../services/notification.service.js"
import { NOTIFICATION_TYPES } from "../config/notificationTypes.js"
import { serverEventEmitter } from "../events/eventEmitter.js"

// ids from the URL or body arrive as strings (or anything), so they're converted and checked
const toValidID = (value) => {
    const id = Number(value)
    return Number.isInteger(id) && id > 0 ? id : null
}

// the friendship is already saved when these run, so a failure here is only logged
const announceChange = (friendshipID, userIDs) => serverEventEmitter.emit("friendship:changed", {friendshipID, userIDs})
const clearRequestNotification = (friendshipID) => notificationService.removeFriendRequest(friendshipID).catch(console.error)

class friendshipController {
    async getFriendships(req, res) {
        const userID = req.user.id

        if (typeof userID !== "number") return res.status(500).json({message: "Wrong data type of user id"})

        try {
            const fetchedFriendships = await friendshipService.getFriendships(userID)

            return res.status(200).json(fetchedFriendships)
        } catch (e) {
            console.error(e)
            return res.status(500).json({message: "Could not get friendships for user"})
        }
    }

    async getUserFriends(req, res) {
        const userID = toValidID(req.params.id)

        if (!userID) return res.status(400).json({message: "Invalid user id"})

        try {
            const friends = await friendshipService.getFriendsOf(userID)

            if (!friends) return res.status(404).json({message: "User not found"})

            return res.status(200).json({friends})
        } catch (e) {
            console.error(e)
            return res.status(500).json({message: "Could not get friends"})
        }
    }

    async sendFriendship(req, res) {
        const senderID = req.user.id
        const recipientID = toValidID(req.body?.recipientID)

        if (!recipientID) return res.status(400).json({message: "Invalid recipient id"})
        if (recipientID === senderID) return res.status(400).json({message: "You can't send a friend request to yourself"})

        try {
            const friendship = await friendshipService.sendFriendship(senderID, recipientID)

            // 'accepted' means the recipient had already sent a request, so this reply made them friends
            const isAccepted = friendship.status === "accepted"
            const type = isAccepted ? NOTIFICATION_TYPES.FRIEND_ACCEPTED : NOTIFICATION_TYPES.FRIEND_REQUEST
            const data = {fromUserID: senderID, fromUsername: req.user.username, friendshipID: friendship.id}
            notificationService.notify(recipientID, type, data).catch(console.error)
            if (isAccepted) clearRequestNotification(friendship.id)
            announceChange(friendship.id, [senderID, recipientID])

            return res.status(201).json(friendship)
        } catch (e) {
            if (e.status) return res.status(e.status).json({message: e.message})

            console.error(e)
            return res.status(500).json({message: "Could not send friend request"})
        }
    }

    async acceptFriendship(req, res) {
        const friendshipID = toValidID(req.params.friendshipID)

        if (!friendshipID) return res.status(400).json({message: "Invalid friendship id"})

        try {
            const accepted = await friendshipService.acceptFriendship(friendshipID, req.user.id)

            if (!accepted) return res.status(404).json({message: "Friend request not found"})

            const data = {fromUserID: req.user.id, fromUsername: req.user.username, friendshipID: accepted.id}
            notificationService.notify(accepted.sender_id, NOTIFICATION_TYPES.FRIEND_ACCEPTED, data).catch(console.error)
            clearRequestNotification(accepted.id)
            announceChange(accepted.id, [accepted.sender_id, req.user.id])

            return res.status(204).end()
        } catch (e) {
            console.error(e)
            return res.status(500).json({message: "Could not accept friend request"})
        }
    }

    // declines a received request, cancels a sent one, or unfriends, depending on the friendship
    async removeFriendship(req, res) {
        const friendshipID = toValidID(req.params.friendshipID)

        if (!friendshipID) return res.status(400).json({message: "Invalid friendship id"})

        try {
            const removed = await friendshipService.removeFriendship(friendshipID, req.user.id)

            if (!removed) return res.status(404).json({message: "Friendship not found"})

            if (removed.status === "pending") clearRequestNotification(removed.id)
            announceChange(removed.id, [removed.sender_id, removed.recipient_id])

            return res.status(204).end()
        } catch (e) {
            console.error(e)
            return res.status(500).json({message: "Could not remove friendship"})
        }
    }
}

export default new friendshipController()
