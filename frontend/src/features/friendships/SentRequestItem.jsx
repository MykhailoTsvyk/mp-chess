import FriendshipRow from "./FriendshipRow"
import {formatTime} from "../../utils/formatTime.js"

// a request the user sent that hasn't been answered yet
export default function SentRequestItem({request}) {

    return (
        <FriendshipRow user={request.user} subtitle={formatTime(request.createdAt)}>
            <span className="px-3 py-1 rounded-md bg-ui-interactive text-ui-secondary text-xs font-semibold">Pending</span>
        </FriendshipRow>
    )
}
