import FriendshipRow from "./FriendshipRow"
import {formatTime} from "../../utils/formatTime.js"

// an incoming request with the Accept / Decline buttons
export default function FriendRequestItem({request}) {

    return (
        <FriendshipRow user={request.user} subtitle={formatTime(request.createdAt)}>
            <button
                type="button"
                className="px-3 py-1 rounded-md bg-ui-accent text-ui-contrast text-xs font-semibold hover:opacity-90 cursor-pointer"
            >
                Accept
            </button>
            <button
                type="button"
                className="px-3 py-1 rounded-md border border-ui-border text-ui-secondary text-xs font-semibold hover:text-ui-primary hover:bg-ui-interactive cursor-pointer"
            >
                Decline
            </button>
        </FriendshipRow>
    )
}
