import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { getCurrentSession } from '../service/supabaseService';
import { setUser, setToken } from '../features/authenticate/auth';

/**
 * AuthMiddleware - Protected Route Component
 * Redirects unauthenticated users to login page
 */
const AuthMiddleware = ({ children }) => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { isAuthenticated, user } = useSelector((state) => state.auth);
    const [loading, setLoading] = useState(true);
    const [hasSession, setHasSession] = useState(false);

    useEffect(() => {
        const checkAuth = async () => {
            try {
                const session = await getCurrentSession();

                if (session?.user) {
                    // Session exists, restore Redux state if needed
                    setHasSession(true);

                    if (!isAuthenticated || !user) {
                        // Restore user to Redux from session
                        dispatch(setToken(session.access_token));
                        dispatch(setUser({
                            uid: session.user.id,
                            email: session.user.email,
                            displayName: session.user.user_metadata?.full_name || session.user.email.split('@')[0],
                            photoURL: session.user.user_metadata?.avatar_url || null
                        }));
                    }
                } else {
                    // No session, redirect to login
                    setHasSession(false);
                    navigate('/login', { replace: true });
                }
            } catch (error) {
                console.error('Auth check error:', error);
                setHasSession(false);
                navigate('/login', { replace: true });
            } finally {
                setLoading(false);
            }
        };

        checkAuth();
    }, [navigate, dispatch, isAuthenticated, user]);

    // Show loading while checking auth
    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-50">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading...</p>
                </div>
            </div>
        );
    }

    // Only render children if authenticated
    if (hasSession || isAuthenticated || user) {
        return children;
    }

    // Return null while redirecting
    return null;
};

export default AuthMiddleware;
