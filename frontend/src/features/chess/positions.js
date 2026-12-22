import {Chess} from "chess.js"

// the position right after moves[moveIndex] was played
export function getFenAfterMove(moves, moveIndex) {
    const chess = new Chess()
    for (const move of moves.slice(0, moveIndex + 1)) {
        chess.move(move)
    }
    return chess.fen()
}
