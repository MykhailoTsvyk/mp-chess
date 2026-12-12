import SearchPlayerByUsername from "../components/playerSearch/SearchPlayerByUsername";
import FriendsList from "../features/friendships/FriendsList";
import useFriendships from "../features/friendships/useFriendships";
import MainLayout from "../layout/MainLayout";

export default function FriendshipsPage() {
    const {incoming, outgoing, friends, loading, error, isBusy, accept, remove} = useFriendships()

    return (
        <MainLayout>
            <div className="w-full max-w-4xl mx-auto space-y-6">
                <div className="w-full max-w-xl mx-auto">
                    <SearchPlayerByUsername/>
                </div>

                {error && <p className="text-ui-danger text-sm text-center" role="alert">{error}</p>}

                {loading ? (
                    <p className="text-ui-secondary text-center py-8">Loading friends...</p>
                ) : (
                    <FriendsList
                        incoming={incoming}
                        outgoing={outgoing}
                        friends={friends}
                        isBusy={isBusy}
                        onAccept={accept}
                        onRemove={remove}
                    />
                )}
            </div>
        </MainLayout>
    )
}
