import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { Users, Search, ArrowLeft, MessageCircle, Mail } from 'lucide-react'
import { getAllUsersFromSupabase } from '../service/userService'

const AllUsersPage = () => {
    const navigate = useNavigate();
    const currentUser = useSelector((state) => state.auth.user);

    const [users, setUsers] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [filteredUsers, setFilteredUsers] = useState([]);

    // Fetch all users from Supabase
    useEffect(() => {
        const fetchUsers = async () => {
            console.log('AllUsersPage: Fetching all users from Supabase');
            const allUsers = await getAllUsersFromSupabase();
            console.log('AllUsersPage: Received', allUsers.length, 'users:', allUsers);

            // Show all users
            setUsers(allUsers);
            setFilteredUsers(allUsers);
        };

        fetchUsers();

        // Refresh every 10 seconds
        const interval = setInterval(fetchUsers, 10000);

        return () => {
            console.log('AllUsersPage: Cleaning up');
            clearInterval(interval);
        };
    }, []);

    // Handle search
    useEffect(() => {
        if (searchQuery.trim() === '') {
            setFilteredUsers(users);
        } else {
            const filtered = users.filter(user =>
                user.displayName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                user.email?.toLowerCase().includes(searchQuery.toLowerCase())
            );
            setFilteredUsers(filtered);
        }
    }, [searchQuery, users]);

    const formatTime = (timestamp) => {
        if (!timestamp) return 'Never';
        const date = new Date(timestamp);
        return date.toLocaleString();
    };

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16">
                        <div className="flex items-center gap-4">
                            <button
                                onClick={() => navigate('/')}
                                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                            >
                                <ArrowLeft className="w-5 h-5 text-gray-600" />
                            </button>
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-emerald-500 rounded-full flex items-center justify-center">
                                    <Users className="w-6 h-6 text-white" />
                                </div>
                                <div>
                                    <h1 className="text-xl font-semibold text-gray-900">All Users</h1>
                                    <p className="text-sm text-gray-500">{filteredUsers.length} users on platform</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Search Bar */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                <div className="relative max-w-md">
                    <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search users by name or email..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-12 pr-4 py-3 bg-white border border-gray-300 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                    />
                </div>
            </div>

            {/* Users Grid */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
                {filteredUsers.length === 0 ? (
                    <div className="text-center py-16">
                        <Users className="w-20 h-20 mx-auto mb-4 text-gray-300" />
                        <h3 className="text-lg font-semibold text-gray-600 mb-2">No users found</h3>
                        <p className="text-gray-500">
                            {searchQuery ? 'Try a different search term' : 'No other users have joined yet'}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {filteredUsers.map((user) => (
                            <div
                                key={user.uid}
                                className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-all cursor-pointer group"
                                onClick={() => navigate(`/chat/${user.uid}`)}
                            >
                                {/* User Avatar */}
                                <div className="flex flex-col items-center mb-4">
                                    <div className="relative mb-3">
                                        {user.photoURL ? (
                                            <img
                                                src={user.photoURL}
                                                alt={user.displayName}
                                                className="w-20 h-20 rounded-full border-4 border-gray-100"
                                            />
                                        ) : (
                                            <div className="w-20 h-20 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-full flex items-center justify-center border-4 border-gray-100">
                                                <span className="text-white font-bold text-2xl">
                                                    {user.displayName?.charAt(0)?.toUpperCase() || user.email?.charAt(0)?.toUpperCase()}
                                                </span>
                                            </div>
                                        )}
                                        <div className={`absolute bottom-1 right-1 w-5 h-5 ${user.status === 'online' ? 'bg-green-500' : 'bg-gray-400'} border-4 border-white rounded-full`}></div>
                                    </div>

                                    {/* User Info */}
                                    <h3 className="font-semibold text-gray-900 text-center text-lg mb-1 truncate w-full">
                                        {user.displayName || 'Anonymous'}
                                    </h3>
                                    <div className="flex items-center gap-1 text-sm text-gray-500 mb-2">
                                        <Mail className="w-3 h-3" />
                                        <span className="truncate">{user.email}</span>
                                    </div>

                                    {/* Status Badge */}
                                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${user.status === 'online'
                                        ? 'bg-green-100 text-green-800'
                                        : 'bg-gray-100 text-gray-600'
                                        }`}>
                                        {user.status === 'online' ? '● Online' : '○ Offline'}
                                    </span>
                                </div>

                                {/* Last Seen */}
                                <div className="text-xs text-gray-400 text-center mb-4">
                                    Last seen: {formatTime(user.lastSeen)}
                                </div>

                                {/* Action Button */}
                                <button className="w-full py-2 bg-emerald-500 text-white rounded-lg font-medium hover:bg-emerald-600 transition-colors flex items-center justify-center gap-2 group-hover:bg-emerald-600">
                                    <MessageCircle className="w-4 h-4" />
                                    Start Chat
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default AllUsersPage;
