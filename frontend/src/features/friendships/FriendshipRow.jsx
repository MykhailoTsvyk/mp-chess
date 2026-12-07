import {Link} from "react-router"

// shared row of the Friends page: avatar, username linking to the profile, a small line under it,
// and whatever the section needs on the right (buttons, a badge) as children
export default function FriendshipRow({user, subtitle, children}) {

    return (
        <li className="flex items-center gap-3 px-3 sm:px-4 py-3 border-b border-ui-border last:border-b-0 even:bg-ui-main">
            <span className="w-9 h-9 shrink-0 rounded-full bg-ui-accent text-ui-contrast flex items-center justify-center font-bold uppercase text-sm">
                {user.username[0]}
            </span>

            <div className="flex-1 min-w-0">
                <Link to={`/profile/${user.id}`} className="block truncate font-semibold text-ui-primary hover:text-ui-accent">
                    {user.username}
                </Link>
                <p className="text-xs text-ui-secondary">{subtitle}</p>
            </div>

            {children && <div className="flex items-center gap-2 shrink-0">{children}</div>}
        </li>
    )
}
