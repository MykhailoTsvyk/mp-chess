import {useState} from "react";
import {useLocation, useNavigate} from "react-router";
import {loginUser} from "../../api/authService.js";
import {getErrorMessage} from "../../api/errors.js";
import {useAuth} from "../../context/AuthContext.jsx";

// the public demo accounts listed in the README
const DEMO_ACCOUNTS = [
    {label: "demo1", email: "demo1@example.com"},
    {label: "demo2", email: "demo2@example.com"},
]
const DEMO_PASSWORD = "12345678"

export default function DemoLogin() {
    const [pending, setPending] = useState(null)
    const [error, setError] = useState('')

    const navigate = useNavigate()
    const location = useLocation()
    const {login} = useAuth()

    const redirectTo = location.state?.from?.pathname || "/"

    async function loginAs(account) {
        setError('')
        setPending(account.label)

        try {
            const data = await loginUser({email: account.email, password: DEMO_PASSWORD})
            login(data)
            navigate(redirectTo, {replace: true})
        } catch (err) {
            setError(getErrorMessage(err, 'Demo login failed'))
            setPending(null)
        }
    }

    return (
        <div className="w-full bg-ui-surface shadow-md rounded-md p-4 mb-4 text-center">
            <p className="text-sm text-ui-secondary mb-3">Just looking around? Log in with a demo account</p>

            <div className="flex gap-3 justify-center">
                {DEMO_ACCOUNTS.map((account) => (
                    <button key={account.label}
                            type="button"
                            disabled={pending !== null}
                            onClick={() => loginAs(account)}
                            className="flex-1 max-w-40 px-4 py-2 rounded-lg border-2 border-ui-accent text-ui-accent font-semibold hover:bg-ui-accent hover:text-ui-contrast transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait">
                        {pending === account.label ? "Logging in..." : account.label}
                    </button>
                ))}
            </div>

            {error && <p className="text-red-500 font-semibold text-sm mt-2">{error}</p>}
        </div>
    )
}
