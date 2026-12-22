// card shell shared by the columns of the Friends page, styled like Recent Matches;
// the rows come in as children, so each column keeps its own kind of row
export default function FriendsColumn({title, count, emptyMessage, children}) {

    return (
        <section className="bg-ui-surface border-2 border-ui-border rounded-lg shadow-md overflow-hidden">
            <h2 className="text-lg font-bold text-ui-primary px-4 sm:px-6 py-4 border-b border-ui-border">
                {title}
                <span className="ml-1.5 font-semibold text-ui-secondary">({count})</span>
            </h2>

            {count > 0 ? (
                <ul>{children}</ul>
            ) : (
                <p className="text-ui-secondary text-sm text-center py-6 px-4">{emptyMessage}</p>
            )}
        </section>
    )
}
