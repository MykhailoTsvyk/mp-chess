import {Link} from "react-router"
import FriendButton from "../../features/friendships/FriendButton.jsx"

export default function PlayerSearchResult({player, isSelf}) {

    return (
        <li className="flex items-center border-b border-ui-border last:border-b-0 even:bg-ui-main">
            <Link
                to={`/profile/${player.id}`}
                className="flex flex-1 min-w-0 items-center gap-3 px-3 sm:px-4 py-3 transition-colors hover:bg-ui-interactive focus:outline-none focus-visible:bg-ui-interactive"
            >
                <span className="w-8 h-8 shrink-0 rounded-full bg-ui-accent text-ui-contrast flex items-center justify-center font-bold uppercase text-sm">
                    {player.username[0]}
                </span>

                <span className="flex-1 min-w-0 truncate text-ui-primary font-semibold">{player.username}</span>
            </Link>

            {!isSelf && (
                <div className="shrink-0 px-3">
                    <FriendButton key={player.friendship?.status ?? "none"} userID={player.id} friendship={player.friendship} compact/>
                </div>
            )}
        </li>
    )
}
