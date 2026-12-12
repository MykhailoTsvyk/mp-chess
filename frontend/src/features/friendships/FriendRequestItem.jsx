import FriendshipRow from "./FriendshipRow"
import {formatTime} from "../../utils/formatTime.js"
import {primaryButton, secondaryButton} from "./buttonStyles.js"

// an incoming request with the Accept / Decline buttons
export default function FriendRequestItem({request, busy, onAccept, onDecline}) {

    return (
        <FriendshipRow user={request.user} subtitle={formatTime(request.createdAt)}>
            <button type="button" disabled={busy} onClick={() => onAccept(request.friendshipID)} className={primaryButton}>
                Accept
            </button>
            <button type="button" disabled={busy} onClick={() => onDecline(request.friendshipID)} className={secondaryButton}>
                Decline
            </button>
        </FriendshipRow>
    )
}
