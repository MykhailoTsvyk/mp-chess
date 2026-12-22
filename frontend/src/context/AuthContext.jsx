import {createContext, useContext, useState} from "react";
import {logoutUser} from "../api/authService.js";

const AuthContext = createContext();

export default function AuthProvider({children}) {
    const [user, setUser] = useState(() => {
        const savedUser = localStorage.getItem('user')
        return savedUser ? JSON.parse(savedUser) : null
    })
    // lazy init to execute  that only once when component is loaded
    const [token, setToken] = useState(() => localStorage.getItem('token'))

    // Whenever token state is updated, this var is going to be updated as well
    const [isAuthenticated, setIsAuthenticated] = useState(Boolean(token))

    const login = ({access, user}) => {
        localStorage.setItem('token', access);
        localStorage.setItem('user', JSON.stringify(user));
        setUser(user)
        setToken(access);
        setIsAuthenticated(true)
    }

    const logout = () => {
        // the local logout below doesn't wait for, or depend on, the server
        logoutUser().catch(console.error)
        localStorage.removeItem('token');
        localStorage.removeItem('user')
        setToken(null);
        setUser(null);
        setIsAuthenticated(false)
    }

    return (
        <AuthContext value={{user, token, login, logout, isAuthenticated}}>
            {children}
        </AuthContext>
    )
}

export const useAuth = () => useContext(AuthContext)