import {useEffect, useState} from "react"
import {Link} from "react-router"
import {getUserFriends} from "../../api/friendshipService.js"
import {useSocket} from "../../context/SocketContext.jsx"

// same row layout as Recent Matches
const FRIEND_ROW_GRID = "grid grid-cols-[1fr_4.5rem] sm:grid-cols-[1fr_7rem] items-center gap-x-2 sm:gap-x-4 px-3 sm:px-4"

function FriendCard({friend}) {
    return (
        <Link
            to={`/profile/${friend.id}`}
            className={`${FRIEND_ROW_GRID} py-3 border-b border-ui-border last:border-b-0 even:bg-ui-main transition-colors hover:bg-ui-interactive focus:outline-none focus-visible:bg-ui-interactive`}
        >
            <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 shrink-0 rounded-full bg-ui-accent text-ui-contrast flex items-center justify-center font-bold uppercase text-xs">
                    {friend.username[0]}
                </span>
                <span className="min-w-0 truncate text-sm sm:text-base text-ui-primary">{friend.username}</span>
            </div>

            <span className="text-sm text-ui-secondary text-center tabular-nums">Blitz {friend.blitz}</span>
        </Link>
    )
}

export default function ProfileFriends({userID, username, isOwnProfile}) {
    const {socket} = useSocket()
    const [friends, setFriends] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    useEffect(() => {
        let ignore = false

        async function load() {
            try {
                const result = await getUserFriends(userID)
                if (ignore) return
                setFriends(result)
                setError(null)
            } catch (e) {
                console.error(e)
                if (!ignore) setError("Failed to load friends")
            } finally {
                if (!ignore) setLoading(false)
            }
        }

        load()

        // sent when the viewer's own friendships change, which can include this player's
        socket.on("friendship:changed", load)
        return () => {
            ignore = true
            socket.off("friendship:changed", load)
        }
    }, [userID, socket])

    let content
    if (loading) {
        content = <p className="text-ui-secondary text-sm text-center py-6">Loading friends...</p>
    } else if (error) {
        content = <p className="text-rose-500 text-sm text-center py-6">{error}</p>
    } else if (friends.length === 0) {
        content = (
            <p className="text-ui-secondary text-sm text-center py-6">
                {isOwnProfile ? "No friends yet." : `${username} has no friends yet.`}
            </p>
        )
    } else {
        content = (
            <div className="max-h-96 overflow-y-auto">
                {friends.map((friend) => <FriendCard key={friend.id} friend={friend}/>)}
            </div>
        )
    }

    return (
        <section className="bg-ui-surface border-2 border-ui-border rounded-lg shadow-md overflow-hidden">
            <div className="flex items-center gap-2 px-4 sm:px-6 py-4 border-b border-ui-border">
                <h2 className="text-xl font-bold text-ui-primary">
                    Friends
                    {!loading && !error && <span className="ml-1.5 font-semibold text-ui-secondary">({friends.length})</span>}
                </h2>
                {isOwnProfile && (
                    <Link to="/friends" className="ml-auto text-sm font-semibold text-ui-accent hover:underline">Manage</Link>
                )}
            </div>

            {content}
        </section>
    )
}
