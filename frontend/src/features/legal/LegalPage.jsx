import {useEffect} from "react"
import MainLayout from "../../layout/MainLayout.jsx"

const CONTACT_URL = "https://github.com/MykhailoTsvyk/mp-chess/issues"

// shared layout of the Privacy Policy and Terms of Service pages
export default function LegalPage({title, updated, intro, children}) {

    // the footer links are at the bottom, so start the new page from the top
    useEffect(() => {
        window.scrollTo(0, 0)
    }, [])

    return (
        <MainLayout>
            <article className="max-w-3xl mx-auto bg-ui-surface border border-ui-border rounded-xl p-5 sm:p-8 shadow-md">
                <h1 className="text-2xl sm:text-3xl font-bold">{title}</h1>
                <p className="mt-1 text-sm text-ui-secondary">Last updated: {updated}</p>
                <p className="mt-6 leading-relaxed">{intro}</p>
                {children}
            </article>
        </MainLayout>
    )
}

export function LegalSection({title, children}) {
    return (
        <section className="mt-8 space-y-3 leading-relaxed [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-2">
            <h2 className="text-lg font-semibold">{title}</h2>
            {children}
        </section>
    )
}

export function ContactLink({children}) {
    return (
        <a href={CONTACT_URL} target="_blank" rel="noreferrer" className="text-ui-accent underline">
            {children}
        </a>
    )
}
