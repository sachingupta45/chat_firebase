import React, { useState, useEffect } from 'react'
import { Plus, Menu, Search, MessageCircle, Users, Lock } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { listenToUsers } from '../service/userService'
import ChatAreaAWS from './ChatAreaAWS'

/**
 * UserSidebarAWS
 * --------------
 * This is a copy of UserSidebar but it loads ChatAreaAWS.
 * It also uses /chat-aws/:id route for navigation.
 */
const UserSidebarAWS = () => {
    const navigate = useNavigate();
    const { id: selectedUserId } = useParams();
    const currentUser = useSelector((state) => state.auth.user);

    const [users, setUsers] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [filteredUsers, setFilteredUsers] = useState([]);

    // Listen to all users (still using Firebase for user list/presence)
    useEffect(() => {
        const unsubscribe = listenToUsers((allUsers) => {
            const otherUsers = allUsers.filter(u => u.uid !== currentUser?.uid);
            setUsers(otherUsers);
            setFilteredUsers(otherUsers);
        });

        return () => unsubscribe();
    }, [currentUser]);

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
        if (!timestamp) return '';
        const date = new Date(timestamp);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);

        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`;
        return date.toLocaleDateString();
    };

    return (
        <div className="flex h-screen w-full bg-gray-100">
            {/* Sidebar - User List */}
            <div className={`${selectedUserId ? 'hidden md:flex' : 'flex'} w-full md:w-[380px] bg-white border-r border-gray-200 flex-col`}>
                <div className="p-4 bg-[#6c5dd3] text-white"> {/* Slightly different color for AWS version */}
                    <div className="flex items-center justify-between mb-3">
                        <h1 className="text-lg font-semibold flex items-center gap-2">
                            <MessageCircle className="w-5 h-5" /> AWS Chat
                        </h1>
                        <div className="flex items-center space-x-2">
                            <button
                                onClick={() => navigate('/users')}
                                className="p-2 hover:bg-white/10 rounded-full transition-colors"
                            >
                                <Users className="w-5 h-5" />
                            </button>
                        </div>
                    </div>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
                        <input
                            type="text"
                            placeholder="Search AWS contacts..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-10 pr-3 py-2 bg-white rounded-lg text-sm text-gray-800 focus:outline-none"
                        />
                    </div>
                </div>

                {/* Chat List */}
                <div className="flex-1 overflow-y-auto bg-white">
                    {filteredUsers.map((user) => (
                        <div
                            key={user.uid}
                            onClick={() => navigate(`/chat-aws/${user.uid}`)}
                            className={`p-3 cursor-pointer border-b border-gray-100 hover:bg-gray-50 transition-colors ${selectedUserId === user.uid ? 'bg-gray-100' : ''}`}
                        >
                            <div className="flex items-center space-x-3">
                                <div className="w-12 h-12 bg-gray-300 rounded-full flex items-center justify-center text-white font-semibold">
                                    {user.displayName?.charAt(0)?.toUpperCase()}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between mb-1">
                                        <h3 className="font-semibold text-gray-900 truncate text-sm">{user.displayName || user.email}</h3>
                                        <span className="text-xs text-gray-500">{formatTime(user.lastSeen)}</span>
                                    </div>
                                    <p className="text-xs text-gray-500 truncate">{user.status === 'online' ? 'Online' : 'Offline'}</p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Chat Area */}
            <div className={`${selectedUserId ? 'flex' : 'hidden md:flex'} flex-1 flex-col bg-[#efeae2]`}>
                {selectedUserId ? (
                    <ChatAreaAWS />
                ) : (
                    <div className="flex-1 flex items-center justify-center">
                        <div className="text-center px-8 max-w-md">
                            <div className="w-64 h-64 mx-auto mb-8 relative">
                                <div className="absolute inset-0 bg-indigo-100 rounded-full opacity-50 animate-pulse"></div>
                                <div className="absolute inset-8 bg-white rounded-full flex items-center justify-center">
                                    <MessageCircle className="w-32 h-32 text-indigo-500" />
                                </div>
                            </div>
                            <h2 className="text-3xl font-light text-gray-700 mb-3">AWS Lambda Chat</h2>
                            <p className="text-gray-500 text-sm leading-relaxed">
                                This is the AWS-powered version of the chat. All messages are stored in DynamoDB and fetched via API Gateway.
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}

export default UserSidebarAWS
