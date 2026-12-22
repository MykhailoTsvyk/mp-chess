import api from './axios.js'

// {incoming, outgoing, friends}
export const getFriendships = async () => {
    const response = await api.get("/friendships")
    return response.data
}

// a player's friends: [{id, username, blitz}]
export const getUserFriends = async (userID) => {
    const response = await api.get(`/user/${userID}/friends`)
    return response.data.friends
}

// {id, status}: "accepted" if they had already asked you
export const sendFriendRequest = async (recipientID) => {
    const response = await api.post("/friendships", {recipientID})
    return response.data
}

export const acceptFriendship = (friendshipID) => api.post(`/friendships/${friendshipID}/accept`)

// declines, cancels or unfriends
export const removeFriendship = (friendshipID) => api.delete(`/friendships/${friendshipID}`)
