import FriendshipRow from "./FriendshipRow"
import {formatTime} from "../../utils/formatTime.js"
import {secondaryButton} from "./buttonStyles.js"

// a request the user sent that hasn't been answered yet
export default function SentRequestItem({request, busy, onCancel}) {

    return (
        <FriendshipRow user={request.user} subtitle={`Sent ${formatTime(request.createdAt)}`}>
            <button type="button" disabled={busy} onClick={() => onCancel(request.friendshipID)} className={secondaryButton}>
                Cancel
            </button>
        </FriendshipRow>
    )
}
