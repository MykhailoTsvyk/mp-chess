// card shell shared by the columns of the Friends page, styled like Recent Matches;
// the rows come in as children, so each column keeps its own kind of row
export default function FriendsColumn({title, count, emptyMessage, children}) {

    return (
        <section className="bg-ui-surface border-2 border-ui-border rounded-lg shadow-md overflow-hidden">
            <h2 className="flex items-center gap-2 text-lg font-bold text-ui-primary px-4 sm:px-6 py-4 border-b border-ui-border">
                {title}
                <span className="min-w-6 px-2 rounded-full bg-ui-interactive text-ui-secondary text-xs font-semibold leading-6 text-center">
                    {count}
                </span>
            </h2>

            {count > 0 ? (
                <ul>{children}</ul>
            ) : (
                <p className="text-ui-secondary text-sm text-center py-6 px-4">{emptyMessage}</p>
            )}
        </section>
    )
}
