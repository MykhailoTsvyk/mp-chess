import FriendshipRow from "./FriendshipRow"

export default function FriendItem({friend}) {

    return <FriendshipRow user={friend.user} subtitle={`Blitz ${friend.user.blitz}`}/>
}
