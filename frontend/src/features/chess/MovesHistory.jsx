import {useChess} from "../../context/ChessContext.jsx";

export default function MovesHistory() {
    const {gameData, viewedMove, viewMove} = useChess()
    const moves = gameData?.game?.moves ?? []
    const shownMove = viewedMove ?? moves.length - 1

    const movePairs = []
    for (let i = 0; i < moves.length; i += 2) {
        movePairs.push([i, i + 1].filter(index => index < moves.length))
    }

    return (

        <div className="w-full lg:w-[320px] flex flex-col h-100 border border-ui-border bg-ui-surface rounded-md">
            <div className="flex items-center justify-between p-3 border-b border-ui-border font-bold text-ui-primary shrink-0">
                Moves History
                {viewedMove != null && (
                    <button type="button" onClick={() => viewMove(null)} className="text-xs font-semibold text-ui-accent hover:underline cursor-pointer">
                        Back to latest
                    </button>
                )}
            </div>

            <div className="overflow-y-auto">
                {movePairs.map((pair, pairIndex) => (
                    <div className="flex text-center items-center" key={pairIndex}>
                        <div className="text-sm text-ui-secondary px-1">{pairIndex + 1}.</div>
                        <div className="flex w-full justify-between px-2 py-1">
                            {pair.map((index) => (
                                <button
                                    key={index}
                                    type="button"
                                    onClick={() => viewMove(index)}
                                    aria-current={index === shownMove ? "step" : undefined}
                                    className={`px-1 border border-b-4 cursor-pointer ${
                                        index === shownMove
                                            ? "bg-ui-accent text-ui-contrast border-ui-accent"
                                            : "bg-ui-surface border-ui-border hover:bg-ui-interactive"
                                    }`}
                                >
                                    {moves[index]}
                                </button>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}
