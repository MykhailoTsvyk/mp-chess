import friendshipService from "../services/friendship.service.js"
import notificationService from "../services/notification.service.js"
import { NOTIFICATION_TYPES } from "../config/notificationTypes.js"

// ids from the URL or body arrive as strings (or anything), so they're converted and checked
const toValidID = (value) => {
    const id = Number(value)
    return Number.isInteger(id) && id > 0 ? id : null
}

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

    async sendFriendship(req, res) {
        const senderID = req.user.id
        const recipientID = toValidID(req.body?.recipientID)

        if (!recipientID) return res.status(400).json({message: "Invalid recipient id"})
        if (recipientID === senderID) return res.status(400).json({message: "You can't send a friend request to yourself"})

        try {
            const friendship = await friendshipService.sendFriendship(senderID, recipientID)

            // 'accepted' means the recipient had already sent a request, so this reply made them friends
            const type = friendship.status === "accepted" ? NOTIFICATION_TYPES.FRIEND_ACCEPTED : NOTIFICATION_TYPES.FRIEND_REQUEST
            const data = {fromUserID: senderID, fromUsername: req.user.username, friendshipID: friendship.id}
            // the friendship is already saved, so a failed notification is only logged
            notificationService.notify(recipientID, type, data).catch(console.error)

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

            return res.status(204).end()
        } catch (e) {
            console.error(e)
            return res.status(500).json({message: "Could not accept friend request"})
        }
    }

    async rejectFriendship(req, res) {
        const friendshipID = toValidID(req.params.friendshipID)

        if (!friendshipID) return res.status(400).json({message: "Invalid friendship id"})

        try {
            const isRejected = await friendshipService.rejectFriendship(friendshipID, req.user.id)

            if (isRejected) return res.status(204).end()

            return res.status(404).json({message: "Friend request not found"})
        } catch (e) {
            console.error(e)
            return res.status(500).json({message: "Could not reject friend request"})
        }
    }
}

export default new friendshipController()
