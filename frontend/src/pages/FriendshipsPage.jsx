import SearchPlayerByUsername from "../components/playerSearch/SearchPlayerByUsername";
import FriendsList from "../features/friendships/FriendsList";
import MainLayout from "../layout/MainLayout";

const hoursAgo = (hours) => new Date(Date.now() - hours * 60 * 60 * 1000).toISOString()

// TODO: replace with state loaded from GET /api/friendships; the page owns it because accepting
// a request moves the player from one column to the other
const PLACEHOLDER = {
    incoming: [
        {friendshipID: 11, user: {id: 2, username: "povarTaras"}, createdAt: hoursAgo(2)},
        {friendshipID: 12, user: {id: 4, username: "ChessMaster99"}, createdAt: hoursAgo(26)},
    ],
    outgoing: [
        {friendshipID: 13, user: {id: 7, username: "knightRider"}, createdAt: hoursAgo(5)},
    ],
    friends: [
        {friendshipID: 1, user: {id: 5, username: "TacticalPro", blitz: 1302}},
        {friendshipID: 2, user: {id: 8, username: "demo2", blitz: 1181}},
        {friendshipID: 3, user: {id: 9, username: "magnus", blitz: 1240}},
    ],
}

export default function FriendshipsPage() {

    return (
        <MainLayout>
            <div className="w-full max-w-4xl mx-auto space-y-6">
                <div className="w-full max-w-xl mx-auto">
                    <SearchPlayerByUsername/>
                </div>
                <FriendsList incoming={PLACEHOLDER.incoming} outgoing={PLACEHOLDER.outgoing} friends={PLACEHOLDER.friends}/>
            </div>
        </MainLayout>
    )
}
