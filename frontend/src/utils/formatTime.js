const relativeTime = new Intl.RelativeTimeFormat("en", {numeric: "auto"})

// "5 minutes ago", "yesterday", "just now"
export function formatTime(createdAt) {
    const seconds = Math.round((new Date(createdAt) - Date.now()) / 1000)
    const units = [["day", 86400], ["hour", 3600], ["minute", 60]]

    for (const [unit, size] of units) {
        if (Math.abs(seconds) >= size) {
            return relativeTime.format(Math.round(seconds / size), unit)
        }
    }
    return "just now"
}
