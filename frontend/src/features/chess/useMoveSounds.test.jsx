import {afterEach, beforeEach, describe, expect, test, vi} from "vitest"
import {renderHook} from "@testing-library/react"
import useMoveSounds, {soundForMove} from "./useMoveSounds.js"
import {liveGame} from "../../test/gameData.js"

// the file names Vite gives the imported mp3 files contain the sound's name
const played = () => vi.mocked(HTMLMediaElement.prototype.play).mock.contexts.map(audio => audio.src.match(/(capture|castle|notify|move)/)[1])

function renderSounds(moves, {status = "active", id = "game_1"} = {}) {
    const props = (moves, status, id) => ({gameData: liveGame({game: {id, moves, status}}), isGameOver: status !== "active"})
    const hook = renderHook(({gameData, isGameOver}) => useMoveSounds(gameData, isGameOver), {initialProps: props(moves, status, id)})
    return (moves, {status = "active", id = "game_1"} = {}) => hook.rerender(props(moves, status, id))
}

beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue()
})

afterEach(() => vi.restoreAllMocks())

describe("move sounds", () => {
    test("each kind of move has its own sound", () => {
        expect(soundForMove("e4")).toBe("move")
        expect(soundForMove("Nf3+")).toBe("move")
        expect(soundForMove("exd5")).toBe("capture")
        expect(soundForMove("exd8=Q+")).toBe("capture")
        expect(soundForMove("O-O")).toBe("castle")
        expect(soundForMove("O-O-O")).toBe("castle")
    })

    test("plays the sound of each new move", () => {
        const update = renderSounds(["e4"])

        update(["e4", "d5"])
        update(["e4", "d5", "exd5"])

        expect(played()).toEqual(["move", "capture"])
    })

    test("opening a game, or a reconnect catching up several moves, is silent", () => {
        const update = renderSounds(["e4", "e5", "Nf3"])

        update(["e4", "e5", "Nf3", "Nc6", "Bb5"])
        update(["d4"], {id: "game_2"})

        expect(played()).toEqual([])
    })

    test("updates without a new move, like chat messages, are silent", () => {
        const update = renderSounds(["e4"])

        update(["e4"])

        expect(played()).toEqual([])
    })

    test("the end of a game plays the notification, also when it ends with a move", () => {
        const update = renderSounds(["f3", "e5", "g4"])
        update(["f3", "e5", "g4", "Qh4#"], {status: "finished"})
        expect(played()).toEqual(["notify"])

        const resignGame = renderSounds(["e4"], {id: "game_3"})
        resignGame(["e4"], {id: "game_3", status: "finished"})
        expect(played()).toEqual(["notify", "notify"])
    })

    test("opening a finished game is silent", () => {
        renderSounds(["e4", "e5"], {status: "draw"})
        expect(played()).toEqual([])
    })
})
