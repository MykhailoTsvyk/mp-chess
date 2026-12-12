import FriendshipRow from "./FriendshipRow"
import {secondaryButton} from "./buttonStyles.js"

export default function FriendItem({friend, busy, onRemove}) {

    function handleRemove() {
        if (window.confirm(`Remove ${friend.user.username} from your friends?`)) onRemove(friend.friendshipID)
    }

    return (
        <FriendshipRow user={friend.user} subtitle={`Blitz ${friend.user.blitz}`}>
            <button type="button" disabled={busy} onClick={handleRemove} className={secondaryButton}>
                Remove
            </button>
        </FriendshipRow>
    )
}
