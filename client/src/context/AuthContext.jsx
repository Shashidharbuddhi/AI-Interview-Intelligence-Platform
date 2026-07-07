import { createContext, useContext, useReducer, useEffect } from 'react';
import { authService } from '../services/api';

const AuthContext = createContext(null);

const initialState = {
    user: JSON.parse(localStorage.getItem('user') || 'null'),
    token: localStorage.getItem('token') || null,
    loading: false,
    error: null,
};

function authReducer(state, action) {
    switch (action.type) {
        case 'AUTH_START':
            return { ...state, loading: true, error: null };
        case 'AUTH_SUCCESS':
            return { ...state, loading: false, user: action.payload.user, token: action.payload.token, error: null };
        case 'AUTH_ERROR':
            return { ...state, loading: false, error: action.payload };
        case 'LOGOUT':
            return { ...state, user: null, token: null, error: null };
        case 'CLEAR_ERROR':
            return { ...state, error: null };
        default:
            return state;
    }
}

export function AuthProvider({ children }) {
    const [state, dispatch] = useReducer(authReducer, initialState);

    useEffect(() => {
        if (state.token && !state.user) {
            authService.getMe()
                .then(res => dispatch({ type: 'AUTH_SUCCESS', payload: { user: res.data.user, token: state.token } }))
                .catch(() => dispatch({ type: 'LOGOUT' }));
        }
    }, []);

    const login = async (email, password) => {
        dispatch({ type: 'AUTH_START' });
        try {
            const res = await authService.login({ email, password });
            const { token, refreshToken, user } = res.data;
            localStorage.setItem('token', token);
            localStorage.setItem('refreshToken', refreshToken);
            localStorage.setItem('user', JSON.stringify(user));
            dispatch({ type: 'AUTH_SUCCESS', payload: { user, token } });
            return true;
        } catch (err) {
            dispatch({ type: 'AUTH_ERROR', payload: err.response?.data?.message || 'Login failed' });
            return false;
        }
    };

    const register = async (name, email, password, targetRole) => {
        dispatch({ type: 'AUTH_START' });
        try {
            const res = await authService.register({ name, email, password, targetRole });
            const { token, refreshToken, user } = res.data;
            localStorage.setItem('token', token);
            localStorage.setItem('refreshToken', refreshToken);
            localStorage.setItem('user', JSON.stringify(user));
            dispatch({ type: 'AUTH_SUCCESS', payload: { user, token } });
            return true;
        } catch (err) {
            dispatch({ type: 'AUTH_ERROR', payload: err.response?.data?.message || 'Registration failed' });
            return false;
        }
    };

    const logout = () => {
        authService.logout().catch(() => null);
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        dispatch({ type: 'LOGOUT' });
    };

    const clearError = () => dispatch({ type: 'CLEAR_ERROR' });

    return (
        <AuthContext.Provider value={{ ...state, login, register, logout, clearError }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used within AuthProvider');
    return context;
};

export default AuthContext;
