import {describe, expect, test, vi} from "vitest"
import {fireEvent, render, screen} from "@testing-library/react"
import MovesHistory from "./MovesHistory.jsx"
import {liveGame} from "../../test/gameData.js"

const mocks = vi.hoisted(() => ({chess: {}}))
vi.mock("../../context/ChessContext.jsx", () => ({useChess: () => mocks.chess}))

function renderMoves(moves, viewedMove = null) {
    mocks.chess = {gameData: liveGame({game: {moves}}), viewedMove, viewMove: vi.fn()}
    return render(<MovesHistory/>)
}

describe("moves history", () => {
    test("pairs white's and black's moves under one move number", () => {
        renderMoves(["e4", "e5", "Nf3", "Nc6", "Bb5"])

        expect(screen.getByText("1.")).toBeInTheDocument()
        expect(screen.getByText("2.")).toBeInTheDocument()
        expect(screen.getByText("3.")).toBeInTheDocument()
        expect(screen.queryByText("4.")).not.toBeInTheDocument()
        expect(screen.getByText("Bb5")).toBeInTheDocument()
    })

    test("a move number appears with white's move, before black replies", () => {
        renderMoves(["d4"])

        expect(screen.getByText("1.")).toBeInTheDocument()
        expect(screen.getByText("d4")).toBeInTheDocument()
    })

    test("clicking a move shows it, and the shown move is marked", () => {
        renderMoves(["e4", "e5", "Nf3"], 1)

        expect(screen.getByText("e5")).toHaveAttribute("aria-current", "step")
        expect(screen.getByText("Nf3")).not.toHaveAttribute("aria-current")

        fireEvent.click(screen.getByText("e4"))
        expect(mocks.chess.viewMove).toHaveBeenLastCalledWith(0)
        fireEvent.click(screen.getByText("Back to latest"))
        expect(mocks.chess.viewMove).toHaveBeenLastCalledWith(null)
    })

    test("the latest move is marked by default", () => {
        renderMoves(["e4", "e5"])

        expect(screen.getByText("e5")).toHaveAttribute("aria-current", "step")
        expect(screen.queryByText("Back to latest")).not.toBeInTheDocument()
    })

    test("an empty game shows no moves", () => {
        renderMoves([])
        expect(screen.queryByText("1.")).not.toBeInTheDocument()
    })
})
