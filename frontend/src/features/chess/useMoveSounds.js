import {useEffect, useRef} from "react"
import captureSound from "../../assets/sounds/capture.mp3"
import castleSound from "../../assets/sounds/castle.mp3"
import notifySound from "../../assets/sounds/notify.mp3"
import moveSound from "../../assets/sounds/move-self.mp3"

const sounds = {
    capture: new Audio(captureSound),
    castle: new Audio(castleSound),
    move: new Audio(moveSound),
    notify: new Audio(notifySound),
}

// which sound a move in standard notation makes, e.g. "O-O", "exd5", "Nf3"
export function soundForMove(san) {
    if (san.startsWith("O-O")) return "castle"
    if (san.includes("x")) return "capture"
    return "move"
}

function play(name) {
    const sound = sounds[name]
    sound.currentTime = 0
    // browsers block audio until the user has interacted with the page
    sound.play().catch(() => {})
}

// plays a sound for each new move and when the game ends; loading or reloading a game is silent
export default function useMoveSounds(gameData, isGameOver) {
    const previous = useRef(null)
    const gameID = gameData?.game?.id
    const moves = gameData?.game?.moves ?? []
    const lastMove = moves.at(-1)

    useEffect(() => {
        const before = previous.current
        previous.current = {gameID, count: moves.length, isGameOver}

        if (!gameID || before?.gameID !== gameID) return

        if (isGameOver && !before.isGameOver) {
            play("notify")
        } else if (moves.length === before.count + 1) {
            // one move at a time: a bigger jump is a reconnect catching up, not a move
            play(soundForMove(lastMove))
        }
    }, [gameID, moves.length, lastMove, isGameOver])
}
