import React from 'react';
import { MessageCircle, LogOut, UserIcon } from 'lucide-react';
import { GoogleAuthProvider } from "firebase/auth";
import { useDispatch, useSelector } from 'react-redux';
import { setToken } from '../../features/authenticate/auth';
import { signInWithGoogle } from '../../service/firebaseService';

const Navbar = () => {
    const dispatch = useDispatch();
    // 1. Read the token from Redux to update the UI
    // Note: Adjust 'state.auth.token' to match your actual reducer structure
    const token = useSelector((state) => state.auth.access_token); // Ensure this path matches your store

    const handleGoogleLogin = async () => {
        try {
            const result = await signInWithGoogle();
            const credential = GoogleAuthProvider.credentialFromResult(result);

            // 1. Get the raw token string correctly
            const accessToken = credential.accessToken;

            console.log("Token received:", accessToken);

            if (accessToken) {
                // 2. Dispatch ONLY the token data. 
                // Redux Toolkit will automatically put this into 'action.payload' in your reducer.
                dispatch(setToken(accessToken));
                console.log("Login Successful");
            }
        } catch (error) {
            console.error("Login Failed", error.message);
        }
    };

    const handleLogout = () => {
        dispatch(setToken(null));
        console.log("Logout clicked");
    };

    return (
        <header className="bg-white/80 backdrop-blur-sm shadow-sm border-b border-gray-200 sticky top-0 z-10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-600 rounded-full flex items-center justify-center">
                            <MessageCircle className="w-6 h-6 text-white" />
                        </div>
                        <h1 className="text-2xl font-bold text-gray-900">ChatApp</h1>
                    </div>

                    <div>
                        {!token ? (
                            <button
                                onClick={handleGoogleLogin}
                                className="px-6 py-2 bg-blue-600 text-white rounded-full font-semibold hover:bg-blue-700 transition-colors flex items-center gap-2"
                            >
                                <UserIcon size={18} />
                                Sign In
                            </button>
                        ) : (
                            <div className="flex items-center gap-4">
                                <span className="text-xs text-gray-500 hidden md:block">
                                    Token: {token.slice(0, 10)}...
                                </span>
                                <button
                                    onClick={handleLogout}
                                    className="px-6 py-2 bg-red-50 text-red-600 border border-red-200 rounded-full font-semibold hover:bg-red-100 transition-colors flex items-center gap-2"
                                >
                                    <LogOut size={18} />
                                    Sign Out
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </header>
    );
};

export default Navbar;