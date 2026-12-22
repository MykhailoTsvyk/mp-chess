import LegalPage, {ContactLink, LegalSection} from "../features/legal/LegalPage.jsx"

export default function PrivacyPolicyPage() {

    return (
        <LegalPage
            title="Privacy Policy"
            updated="December 22, 2026"
            intro="ChessMP is a free online chess site run by an individual developer. This page explains what data it collects, why, and who can see it."
        >
            <LegalSection title="What we collect">
                <ul>
                    <li><b>Account details:</b> your username, email address, password and the date you joined. The password is stored only as a bcrypt hash, so we can't read it.</li>
                    <li><b>Games:</b> your opponents, moves, results, time controls, dates and ratings.</li>
                    <li><b>Friends and notifications:</b> your friends, pending friend requests and the notifications you receive.</li>
                    <li><b>Game chat:</b> messages are kept in the server's memory while the game is in progress. They are not saved to the database.</li>
                    <li><b>Technical data:</b> our hosting provider may process your IP address and request details to deliver the site and keep it secure.</li>
                </ul>
            </LegalSection>

            <LegalSection title="How we use it">
                <p>
                    We use this data to run the site: to log you in, verify your email, match you with opponents,
                    calculate ratings, and show match history, friends and notifications. We don't show ads, use
                    analytics or sell your data.
                </p>
            </LegalSection>

            <LegalSection title="What other people can see">
                <ul>
                    <li>Logged-in users can find you by username and see your profile: username, join date, ratings, statistics, friends and finished games.</li>
                    <li>Games aren't private. Other users can watch them live, and the players' usernames, ratings and moves are available to anyone who has the game's ID.</li>
                    <li>Chat messages are visible to both players and all spectators of the game.</li>
                    <li>Your email address is never shown to other users.</li>
                </ul>
            </LegalSection>

            <LegalSection title="Cookies and browser storage">
                <p>We only use what the site needs to work:</p>
                <ul>
                    <li><b>A login cookie</b> (<code>refreshToken</code>) that keeps you logged in. It expires after 14 days.</li>
                    <li><b>Local storage</b> for your access token, basic account details and light or dark theme. Logging out removes the token and account details.</li>
                </ul>
                <p>Logging out doesn't delete the login cookie. To remove it before it expires, clear this site's cookies in your browser.</p>
            </LegalSection>

            <LegalSection title="Services we rely on">
                <p>These companies process data for us so the site can run:</p>
                <ul>
                    <li><b>Render</b> hosts the site.</li>
                    <li><b>Neon</b> hosts the database.</li>
                    <li><b>Brevo</b> sends verification emails and receives your email address and username to do so.</li>
                </ul>
                <p>They may process data in countries other than yours.</p>
            </LegalSection>

            <LegalSection title="How long we keep it">
                <p>
                    We keep your account data for as long as your account exists. When an account is deleted, its
                    friends and notifications are deleted too. Finished games stay in the opponents' history,
                    without a link to the deleted account. Email verification links expire after one hour.
                </p>
            </LegalSection>

            <LegalSection title="Your choices">
                <p>
                    You can ask for a copy of your data, or ask us to correct or delete it. There is no delete button
                    in the app yet, so <ContactLink>open an issue on GitHub</ContactLink> with your username. Issues
                    are public, so don't include your email address, password or other private details. We may ask you
                    to confirm that the account is yours. Depending on where you live, you may also have the right to
                    complain to your data protection authority.
                </p>
            </LegalSection>

            <LegalSection title="Changes to this policy">
                <p>If this policy changes, we'll update this page and the date at the top.</p>
            </LegalSection>
        </LegalPage>
    )
}
