import FriendsColumn from "./FriendsColumn"
import FriendRequestItem from "./FriendRequestItem"
import SentRequestItem from "./SentRequestItem"
import FriendItem from "./FriendItem"

// two columns on wider screens; on phones they stack, with requests first because they need an answer
export default function FriendsList({incoming, outgoing, friends, isBusy, onAccept, onRemove}) {

    return (
        <div className="grid gap-6 md:grid-cols-2 items-start">
            <div className="space-y-6">
                <FriendsColumn title="Friend requests" count={incoming.length} emptyMessage="No friend requests">
                    {incoming.map((request) => <FriendRequestItem key={request.friendshipID} request={request} busy={isBusy(request.friendshipID)} onAccept={onAccept} onDecline={onRemove}/>)}
                </FriendsColumn>

                {outgoing.length > 0 && (
                    <FriendsColumn title="Sent requests" count={outgoing.length}>
                        {outgoing.map((request) => <SentRequestItem key={request.friendshipID} request={request} busy={isBusy(request.friendshipID)} onCancel={onRemove}/>)}
                    </FriendsColumn>
                )}
            </div>

            <FriendsColumn title="Friends" count={friends.length} emptyMessage="No friends yet. Find players with the search above.">
                {friends.map((friend) => <FriendItem key={friend.friendshipID} friend={friend} busy={isBusy(friend.friendshipID)} onRemove={onRemove}/>)}
            </FriendsColumn>
        </div>
    )
}
