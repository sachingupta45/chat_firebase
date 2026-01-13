import React, { useEffect, useState, useRef } from 'react'
import { ArrowLeft, Phone, Mic, Video, MoreVertical, Paperclip, Send, Smile, Check, CheckCheck } from 'lucide-react'
import { useParams, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import firedb from '../service/firebaseService'
import { onAuthStateChange } from '../service/supabaseService'
import { ref, push, get, onValue, set, update } from 'firebase/database'
import { getUserWithPresence, updateUserPresence, listenToUserPresence } from '../service/userService'

const ChatArea = () => {
    const { id: targetUserId } = useParams();
    const navigate = useNavigate();
    const currentUser = useSelector((state) => state.auth.user);

    // State
    const [myId, setMyId] = useState("");
    const [myName, setMyName] = useState("");
    const [selectedUser, setSelectedUser] = useState(null);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState("");
    const [isTyping, setIsTyping] = useState(false);

    // Refs
    const messagesEndRef = useRef(null);
    const lastActivityRef = useRef(0);

    // --- EFFECT 1: GET MY IDENTITY FROM SUPABASE AUTH ---
    useEffect(() => {
        const subscription = onAuthStateChange((event, session) => {
            if (session?.user) {
                const user = session.user;
                setMyId(user.id);
                setMyName(user.user_metadata?.full_name || user.email.split('@')[0]);

                // Update presence
                updateUserPresence(user.id, 'online');
            } else {
                navigate('/login');
            }
        });

        return () => {
            subscription.unsubscribe();
        };
    }, [navigate]);

    // --- EFFECT 2: UPDATE ONLINE STATUS ON INTERACTION (THROTTLED) ---
    useEffect(() => {
        if (!myId) return;

        const updateOnlineStatus = () => {
            const now = Date.now();
            if (now - lastActivityRef.current > 5000) {
                updateUserPresence(myId, 'online');
                lastActivityRef.current = now;
            }
        };

        window.addEventListener("mousemove", updateOnlineStatus);
        window.addEventListener("keydown", updateOnlineStatus);
        window.addEventListener("click", updateOnlineStatus);

        return () => {
            window.removeEventListener("mousemove", updateOnlineStatus);
            window.removeEventListener("keydown", updateOnlineStatus);
            window.removeEventListener("click", updateOnlineStatus);
        };
    }, [myId]);

    // --- EFFECT 3: FETCH TARGET USER PROFILE FROM SUPABASE + PRESENCE FROM FIREBASE ---
    useEffect(() => {
        if (!targetUserId) return;

        const fetchUser = async () => {
            const result = await getUserWithPresence(targetUserId);
            if (result.success) {
                setSelectedUser(result.data);
            }
        };

        fetchUser();

        // Listen to presence changes
        const unsubscribe = listenToUserPresence(targetUserId, (presence) => {
            setSelectedUser(prev => prev ? { ...prev, ...presence } : null);
        });

        return () => unsubscribe();
    }, [targetUserId]);

    // --- EFFECT 4: LISTEN TO REAL-TIME MESSAGES ---

    // ... inside your component

    useEffect(() => {
        if (!myId || !targetUserId) return;

        const roomId = [myId, targetUserId].sort().join("_");
        const messagesRef = ref(firedb, `chats/${roomId}`);

        const unsubscribe = onValue(messagesRef, (snapshot) => {
            const data = snapshot.val();

            if (data) {
                const loadedMessages = Object.values(data);
                setMessages(loadedMessages);

                // --- MARK MESSAGES AS READ LOGIC ---
                const updates = {};

                // Loop through all messages in this snapshot
                Object.keys(data).forEach((messageKey) => {
                    const message = data[messageKey];
                    console.log("here", message.senderId);

                    // 1. Only mark messages sent by the OTHER person
                    // 2. Only mark if they aren't already 'read'
                    if (message.senderId === targetUserId && message.status !== "read") {
                        // Prepare the update for this specific message
                        updates[`chats/${roomId}/${messageKey}/status`] = "read";
                    }
                });

                // If there are messages to update, send them all at once
                if (Object.keys(updates).length > 0) {
                    update(ref(firedb), updates);
                }
                // -----------------------------------

            } else {
                setMessages([]);
            }
        });

        return () => unsubscribe();
    }, [myId, targetUserId]);

    // Auto-scroll
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    // --- SEND MESSAGE ---
    const sendMessage = () => {
        if (newMessage.trim() === "" || !myId || !targetUserId) return;

        const roomId = [myId, targetUserId].sort().join("_");
        const messagesRef = ref(firedb, `chats/${roomId}`);

        push(messagesRef, {
            text: newMessage,
            senderId: myId,
            senderName: myName,
            timestamp: Date.now(),
            status: 'sent'
        });

        setNewMessage("");
    };

    const formatTime = (timestamp) => {
        return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const getStatusIcon = (status) => {
        if (status === 'sent') return <Check className="w-3 h-3" />;
        if (status === 'read') return <CheckCheck className="w-3 h-3 text-blue-300" />;
        return <Check className="w-3 h-3" />;
    };

    // --- RENDER ---
    return (
        <div className="w-full flex flex-col bg-white h-screen">

            {/* Header */}
            <div className="bg-white shadow-sm p-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                        <ArrowLeft
                            onClick={() => navigate('/')}
                            className="w-6 h-6 text-gray-600 cursor-pointer hover:text-gray-900 transition-colors"
                        />

                        <div className="relative">
                            {selectedUser?.photoURL ? (
                                <img
                                    src={selectedUser.photoURL}
                                    alt={selectedUser.displayName}
                                    className="w-11 h-11 rounded-full shadow-md"
                                />
                            ) : (
                                <div className="w-11 h-11 bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-md uppercase">
                                    {selectedUser ? (selectedUser.displayName?.charAt(0) || selectedUser.email?.charAt(0) || "?") : "?"}
                                </div>
                            )}
                            <div className={`absolute bottom-0 right-0 w-3.5 h-3.5 border-2 border-white rounded-full ${selectedUser?.status === 'online' ? 'bg-emerald-500' : 'bg-gray-400'}`}></div>
                        </div>

                        <div>
                            <h2 className="font-semibold text-gray-900 text-lg">
                                {selectedUser ? (selectedUser.displayName || selectedUser.email) : "Loading..."}
                            </h2>
                            <p className="text-xs text-emerald-600 font-medium">
                                {selectedUser?.status === 'online' ? 'Active now' : 'Offline'}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 bg-[#efeae2]">
                <div className="max-w-4xl mx-auto space-y-3">
                    {messages.length === 0 && (
                        <div className="text-center text-gray-400 mt-10">No messages yet. Say hello! 👋</div>
                    )}

                    {messages.map((msg, index) => {
                        const isMe = msg.senderId === myId;
                        return (
                            <div key={index} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-md px-4 py-2.5 rounded-2xl shadow-sm ${isMe ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-tr-none' : 'bg-white text-gray-900 rounded-tl-none'}`}>
                                    <p className="text-sm leading-relaxed">{msg.text}</p>
                                    <div className={`flex items-center justify-end space-x-1 mt-1 ${isMe ? 'text-emerald-100' : 'text-gray-400'}`}>
                                        <span className="text-[10px] font-medium">{formatTime(msg.timestamp)}</span>
                                        {isMe && getStatusIcon(msg.status)}
                                    </div>
                                </div>
                            </div>
                        );
                    })}

                    {isTyping && (
                        <div className="flex justify-start">
                            <div className="bg-white px-5 py-3.5 rounded-2xl rounded-tl-md shadow-md">
                                <div className="flex space-x-1.5">
                                    <div className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                                    <div className="w-2 h-2 bg-teal-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                                    <div className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                                </div>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>
            </div>

            {/* Input */}
            <div className="bg-white shadow-lg p-4 border-t border-gray-200">
                <div className="flex items-center space-x-3">
                    <button className="p-2.5 text-gray-600 hover:text-emerald-600 rounded-full hover:bg-emerald-50 transition-colors"><Smile className="w-6 h-6" /></button>
                    <button className="p-2.5 text-gray-600 hover:text-emerald-600 rounded-full hover:bg-emerald-50 transition-colors"><Paperclip className="w-6 h-6" /></button>
                    <input
                        type="text"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                        placeholder="Type your message..."
                        className="flex-1 px-5 py-3 bg-gray-100 text-gray-900 placeholder-gray-500 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:bg-white transition-all"
                    />
                    {newMessage.trim() ? (
                        <button onClick={sendMessage} className="p-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-full hover:from-emerald-600 hover:to-teal-700 transition-all shadow-lg hover:shadow-xl"><Send className="w-5 h-5" /></button>
                    ) : (
                        <button className="p-2.5 text-gray-600 hover:text-emerald-600 rounded-full hover:bg-emerald-50 transition-colors"><Mic className="w-6 h-6" /></button>
                    )}
                </div>
            </div>
        </div>
    )
}

export default ChatArea