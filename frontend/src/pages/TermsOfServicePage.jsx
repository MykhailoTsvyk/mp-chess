import {Link} from "react-router"
import LegalPage, {ContactLink, LegalSection} from "../features/legal/LegalPage.jsx"

export default function TermsOfServicePage() {

    return (
        <LegalPage
            title="Terms of Service"
            updated="December 21, 2026"
            intro="ChessMP is a free online chess site run by an individual developer. By using it, you agree to these terms. If you don't agree, please don't use the site."
        >
            <LegalSection title="Your account">
                <ul>
                    <li>You must be at least 13 years old, or older if your country requires it to use online services on your own.</li>
                    <li>Use an email address that belongs to you. You need to verify it before you can play.</li>
                    <li>Keep your password private. You are responsible for what happens on your account.</li>
                </ul>
            </LegalSection>

            <LegalSection title="Fair play">
                <ul>
                    <li>Don't use chess engines, bots or help from other people during a game.</li>
                    <li>Don't lose on purpose or arrange results to change ratings.</li>
                </ul>
            </LegalSection>

            <LegalSection title="Behaviour">
                <ul>
                    <li>Don't harass, threaten or insult others, or post hateful, illegal or spam content in chat or usernames.</li>
                    <li>Don't impersonate other people.</li>
                    <li>Don't try to break into accounts, disrupt the site or overload its servers.</li>
                </ul>
            </LegalSection>

            <LegalSection title="Games and ratings">
                <p>
                    Games are public and can be watched by other users. If you disconnect or leave the game page, you
                    have 60 seconds to return before you lose the game. Games in progress can be lost if the server
                    restarts. Ratings are for fun and have no monetary value.
                </p>
            </LegalSection>

            <LegalSection title="Suspension and ending your account">
                <p>
                    We may suspend or delete accounts that break these terms. You can stop using the site at any time
                    and ask for your account to be deleted, as described in
                    the <Link to="/privacy" className="text-ui-accent underline">Privacy Policy</Link>.
                </p>
            </LegalSection>

            <LegalSection title="Availability and liability">
                <p>
                    ChessMP is a work in progress and is provided "as is", without guarantees that it will always be
                    available, free of errors or keep your data. As far as the law allows, we aren't liable for losses
                    that come from using the site. Nothing in these terms limits rights you have by law.
                </p>
            </LegalSection>

            <LegalSection title="Changes and contact">
                <p>
                    If these terms change, we'll update this page and the date at the top. For questions or to report a
                    problem, <ContactLink>open an issue on GitHub</ContactLink>. Issues are public, so don't include
                    private details.
                </p>
            </LegalSection>
        </LegalPage>
    )
}
