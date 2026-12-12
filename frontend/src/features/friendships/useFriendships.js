import {useEffect, useState} from "react"
import {useSocket} from "../../context/SocketContext.jsx"
import {acceptFriendship, getFriendships, removeFriendship} from "../../api/friendshipService.js"

const EMPTY = {incoming: [], outgoing: [], friends: []}

export default function useFriendships() {
    const {socket} = useSocket()
    const [lists, setLists] = useState(EMPTY)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    // friendship ids with a request in flight, to disable their buttons
    const [busyIDs, setBusyIDs] = useState(new Set())
    // bumped after each action, to reload even if the socket is down
    const [version, setVersion] = useState(0)

    useEffect(() => {
        async function load() {
            try {
                setLists(await getFriendships())
                setError(null)
            } catch (e) {
                console.error(e)
                setError("Could not load friends")
            } finally {
                setLoading(false)
            }
        }

        load()

        // the server sends this to both users on every change, from any tab
        socket.on("friendship:changed", load)
        return () => {
            socket.off("friendship:changed", load)
        }
    }, [socket, version])

    const run = async (friendshipID, action) => {
        setBusyIDs(prev => new Set(prev).add(friendshipID))
        try {
            await action(friendshipID)
        } catch (e) {
            console.error(e)
            setError("Something went wrong, please try again")
        } finally {
            setBusyIDs(prev => {
                const next = new Set(prev)
                next.delete(friendshipID)
                return next
            })
            setVersion(v => v + 1)
        }
    }

    return {
        ...lists,
        loading,
        error,
        isBusy: (friendshipID) => busyIDs.has(friendshipID),
        accept: (friendshipID) => run(friendshipID, acceptFriendship),
        remove: (friendshipID) => run(friendshipID, removeFriendship),
    }
}
