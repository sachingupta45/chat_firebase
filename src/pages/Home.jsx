import { MessageCircle, Users, Zap, Lock, ArrowRight, LogOut } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import firedb from '../service/firebaseService';
import { onAuthStateChange, logoutUser } from '../service/supabaseService';
import { ref, set, onDisconnect } from 'firebase/database';
import { listenToUsers, updateUserPresence } from '../service/userService';
import { setUser, logout } from '../features/authenticate/auth';
import Navbar from '../layout/components/Navbar';
import UserListing from '../components/UserListing';

const Home = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const currentUser = useSelector((state) => state.auth.user);

    const [usersList, setUsersList] = useState([]);
    const [myId, setMyId] = useState('');
    const [myName, setMyName] = useState('');

    // EFFECT 1: SETUP SUPABASE AUTHENTICATION LISTENER
    useEffect(() => {
        const subscription = onAuthStateChange(async (event, session) => {
            if (session?.user) {
                const user = session.user;
                // User is signed in
                setMyId(user.id);
                setMyName(user.user_metadata?.full_name || user.email.split('@')[0]);

                // Update Redux if not already set
                if (!currentUser) {
                    dispatch(setUser({
                        uid: user.id,
                        email: user.email,
                        displayName: user.user_metadata?.full_name || user.email.split('@')[0],
                        photoURL: user.user_metadata?.avatar_url || null
                    }));
                }

                // Set user presence to online in Firebase
                const presenceRef = ref(firedb, `presence/${user.id}`);
                await set(presenceRef, {
                    status: 'online',
                    lastSeen: Date.now()
                });

                // Setup disconnect handler
                onDisconnect(presenceRef).update({
                    status: 'offline',
                    lastSeen: Date.now()
                });
            } else {
                // User is signed out, redirect to login
                navigate('/login');
            }
        });

        return () => {
            subscription.unsubscribe();
        };
    }, [dispatch, navigate, currentUser]);

    // EFFECT 2: LISTEN FOR OTHER USERS
    useEffect(() => {
        if (!myId) return;

        const unsubscribe = listenToUsers((users) => {
            // Filter out current user
            const otherUsers = users.filter(u => u.uid !== myId);
            setUsersList(otherUsers);
        });

        return () => unsubscribe();
    }, [myId]);

    // Handle Logout
    const handleLogout = async () => {
        try {
            // Update presence to offline before logging out
            if (myId) {
                await updateUserPresence(myId, 'offline');
            }

            // Sign out from Firebase
            await logoutUser();

            // Clear Redux state
            dispatch(logout());

            // Navigate to login
            navigate('/login');
        } catch (error) {
            console.error('Logout error:', error);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-green-50 relative">

            {/* FLOATING ONLINE USERS LIST */}
            <div className="fixed bottom-4 right-4 z-50 w-80 bg-white rounded-2xl shadow-2xl border border-green-100 overflow-hidden flex flex-col max-h-[500px]">
                <div className="bg-[#008069] p-4 text-white flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <Users className="w-5 h-5" />
                        <span className="font-bold">Live Lobby</span>
                    </div>
                    <span className="bg-white/20 text-xs px-2 py-1 rounded-full">
                        {usersList.length} Online
                    </span>
                </div>

                <div className="p-2 bg-gray-50 text-xs border-b text-gray-600 flex justify-between items-center">
                    <span>You are: <span className="font-bold text-green-700">{myName}</span></span>
                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-1 text-red-600 hover:text-red-700 font-semibold transition-colors"
                        title="Logout"
                    >
                        <LogOut className="w-3 h-3" />
                        Logout
                    </button>
                </div>

                <div className="overflow-y-auto p-2 space-y-2 flex-1">
                    {usersList.length === 0 ? (
                        <div className="text-center py-8 text-gray-400">
                            <p>No one else is here.</p>
                            <p className="text-xs mt-1">Waiting for others to join!</p>
                        </div>
                    ) : (
                        usersList.map((user) => (
                            <div key={user.uid} onClick={() => navigate(`/chat/${user.uid}`)} className="flex items-center gap-3 p-3 bg-white border border-gray-100 rounded-xl hover:shadow-md transition-shadow cursor-pointer group ">
                                <div className="relative">
                                    {user.photoURL ? (
                                        <img src={user.photoURL} alt={user.displayName} className="w-10 h-10 rounded-full" />
                                    ) : (
                                        <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center text-green-700 font-bold">
                                            {user.displayName?.charAt(0) || user.email?.charAt(0)}
                                        </div>
                                    )}
                                    <div className={`absolute bottom-0 right-0 w-3 h-3 ${user.status === 'online' ? 'bg-green-500' : 'bg-gray-400'} border-2 border-white rounded-full`}></div>
                                </div>
                                <div className="flex-1">
                                    <h4 className="font-semibold text-gray-800 text-sm group-hover:text-green-700 transition-colors">
                                        {user.displayName || user.email}
                                    </h4>
                                    <p className="text-xs text-gray-400">
                                        {user.status === 'online' ? 'Online now' : 'Offline'}
                                    </p>
                                </div>
                                <MessageCircle className="w-4 h-4 text-gray-300 group-hover:text-green-500" />
                            </div>
                        ))
                    )}
                </div>
            </div>

            <Navbar />

            {/* Hero Section - (Visuals) */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="py-20 text-center">
                    <div className="mb-8">
                        <div className="inline-flex items-center space-x-2 bg-green-100 text-green-700 px-4 py-2 rounded-full text-sm font-medium mb-6">
                            <Zap className="w-4 h-4" />
                            <span>Real-time messaging made simple</span>
                        </div>
                    </div>

                    <h2 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6 leading-tight">
                        Connect, Chat,<br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-600 to-emerald-600">
                            Stay in Touch
                        </span>
                    </h2>

                    <p className="text-xl text-gray-600 mb-12 max-w-2xl mx-auto">
                        Experience seamless communication with instant messaging, real-time notifications, and a familiar interface you'll love.
                    </p>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        <button className="group px-8 py-4 bg-green-600 text-white rounded-full font-semibold text-lg hover:bg-green-700 transition-all shadow-lg hover:shadow-xl flex items-center space-x-2">
                            <span>Start Chatting Now</span>
                            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                        </button>
                        <button className="px-8 py-4 bg-white text-gray-700 rounded-full font-semibold text-lg hover:bg-gray-50 transition-colors shadow-md border border-gray-200">
                            Learn More
                        </button>
                    </div>
                </div>

                {/* Features - (Visuals) */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-20">
                    <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100 hover:shadow-xl transition-shadow">
                        <div className="w-14 h-14 bg-green-100 rounded-2xl flex items-center justify-center mb-4">
                            <MessageCircle className="w-7 h-7 text-green-600" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 mb-3">Instant Messaging</h3>
                        <p className="text-gray-600">Send and receive messages in real-time with typing indicators and read receipts.</p>
                    </div>

                    <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100 hover:shadow-xl transition-shadow">
                        <div className="w-14 h-14 bg-emerald-100 rounded-2xl flex items-center justify-center mb-4">
                            <Users className="w-7 h-7 text-emerald-600" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 mb-3">Group Chats</h3>
                        <p className="text-gray-600">Create groups, share moments, and stay connected with everyone that matters.</p>
                    </div>

                    <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100 hover:shadow-xl transition-shadow">
                        <div className="w-14 h-14 bg-teal-100 rounded-2xl flex items-center justify-center mb-4">
                            <Lock className="w-7 h-7 text-teal-600" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 mb-3">Secure & Private</h3>
                        <p className="text-gray-600">Your conversations are protected with end-to-end encryption and privacy controls.</p>
                    </div>
                </div>
                <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100 hover:shadow-xl transition-shadow">
                    <div className="w-14 h-14 bg-green-100 rounded-2xl flex items-center justify-center mb-4">
                        <MessageCircle className="w-7 h-7 text-green-600" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-3">Instant Messaging</h3>
                    <p className="text-gray-600">Send and receive messages in real-time with typing indicators and read receipts.</p>
                    <UserListing />
                </div>
            </main>
        </div>
    );
}
export default Home;