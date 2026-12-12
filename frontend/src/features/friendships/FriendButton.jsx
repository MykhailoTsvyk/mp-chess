import {useState} from "react"
import {acceptFriendship, removeFriendship, sendFriendRequest} from "../../api/friendshipService.js"
import {primaryButton, secondaryButton} from "./buttonStyles.js"

// the viewer's friendship with one player ({id, status} from the server, or null);
// compact leaves out Remove, for the search list
export default function FriendButton({userID, friendship: initial, compact = false}) {
    const [friendship, setFriendship] = useState(initial)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState(null)

    const run = async (action) => {
        setBusy(true)
        setError(null)
        try {
            setFriendship(await action())
        } catch (e) {
            console.error(e)
            setError(e.response?.data?.message ?? "Something went wrong")
        } finally {
            setBusy(false)
        }
    }

    const add = () => run(async () => {
        const created = await sendFriendRequest(userID)
        return {id: created.id, status: created.status === "accepted" ? "friends" : "outgoing"}
    })
    const accept = () => run(async () => {
        await acceptFriendship(friendship.id)
        return {...friendship, status: "friends"}
    })
    const remove = () => run(async () => {
        await removeFriendship(friendship.id)
        return null
    })

    let buttons
    if (!friendship) {
        buttons = <button type="button" disabled={busy} onClick={add} className={primaryButton}>Add friend</button>
    } else if (friendship.status === "outgoing") {
        buttons = <button type="button" disabled={busy} onClick={remove} className={secondaryButton}>Cancel request</button>
    } else if (friendship.status === "incoming") {
        buttons = (
            <>
                <button type="button" disabled={busy} onClick={accept} className={primaryButton}>Accept</button>
                <button type="button" disabled={busy} onClick={remove} className={secondaryButton}>Decline</button>
            </>
        )
    } else {
        buttons = (
            <>
                <span className="px-3 py-1 rounded-md bg-ui-interactive text-ui-secondary text-xs font-semibold">Friends</span>
                {!compact && (
                    <button type="button" disabled={busy} onClick={remove} className={secondaryButton}>Remove</button>
                )}
            </>
        )
    }

    return (
        <div className="flex flex-col items-end gap-1">
            <div className="flex items-center gap-2">{buttons}</div>
            {error && <p className="text-ui-danger text-xs" role="alert">{error}</p>}
        </div>
    )
}
