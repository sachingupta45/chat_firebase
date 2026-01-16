import React, { useEffect, useState, useRef, useCallback } from 'react'
import { ArrowLeft, Send, Smile, Paperclip, Mic, Check, CheckCheck, Loader2 } from 'lucide-react'
import { useParams, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { onAuthStateChange } from '../service/supabaseService'
import { updateUserPresence, getUserWithPresence, listenToUserPresence } from '../service/userService'
import { sendChatMessageAWS, getChatMessagesAWS, generateRoomId } from '../service/aws_dynamo_db'

/**
 * ChatAreaAWS - AWS Version
 * ------------------------
 * This component uses AWS API Gateway & Lambda for chat instead of Firebase.
 * It implements:
 * 1. Initial message loading.
 * 2. Cursor-based pagination (Load More).
 * 3. Polling for real-time updates (every 5 seconds).
 */
const ChatAreaAWS = () => {
    
    const { id: targetUserId } = useParams();
    const navigate = useNavigate();
    const currentUser = useSelector((state) => state.auth.user);

    // State
    const [myId, setMyId] = useState("");
    const [myName, setMyName] = useState("");
    const [selectedUser, setSelectedUser] = useState(null);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [nextCursor, setNextCursor] = useState(null);
    const [error, setError] = useState(null);

    // Refs
    const messagesEndRef = useRef(null);
    const pollingRef = useRef(null);

    // --- EFFECT: AUTHENTICATION ---
    useEffect(() => {
        const subscription = onAuthStateChange((event, session) => {
            if (session?.user) {
                const user = session.user;
                setMyId(user.id);
                setMyName(user.user_metadata?.full_name || user.email.split('@')[0]);
                updateUserPresence(user.id, 'online');
            } else {
                navigate('/login');
            }
        });
        return () => subscription.unsubscribe();
    }, [navigate]);

    // --- EFFECT: FETCH TARGET USER ---
    useEffect(() => {
        if (!targetUserId) return;
        const fetchUser = async () => {
            const result = await getUserWithPresence(targetUserId);
            if (result.success) setSelectedUser(result.data);
        };
        fetchUser();

        // Still using Firebase for presence as requested (only replacing chat)
        const unsubscribe = listenToUserPresence(targetUserId, (presence) => {
            setSelectedUser(prev => prev ? { ...prev, ...presence } : null);
        });
        return () => unsubscribe();
    }, [targetUserId]);

    // --- FUNCTION: FETCH MESSAGES (INITIAL & POLLING) ---
    const fetchMessages = useCallback(async (isInitial = false) => {
        console.log("hloooooo");
        if (!myId || !targetUserId) return;

        try {
            if (isInitial) setLoading(true);
            const roomId = generateRoomId(myId, targetUserId);

            // Note: We always fetch the latest page during normal polling.
            // Pagination handles older messages separately.
            const result = await getChatMessagesAWS(roomId);

            if (result && result.messages) {
                // Merge and sort by timestamp (DynamoDB might return them slightly differently)
                setMessages(prev => {
                    const existingIds = new Set(prev.map(m => m.timestamp + m.senderId));
                    const newOnes = result.messages.filter(m => !existingIds.has(m.timestamp + m.senderId));
                    return [...prev, ...newOnes].sort((a, b) => a.timestamp - b.timestamp);
                });

                if (isInitial) {
                    setNextCursor(result.nextCursor);
                }
            }
        } catch (err) {
            console.error("Fetch Error:", err);
            setError("Failed to load messages");
        } finally {
            if (isInitial) setLoading(false);
        }
    }, [myId, targetUserId]);

    // --- FUNCTION: LOAD PREVIOUS MESSAGES (PAGINATION) ---
    const loadMoreMessages = async () => {
        if (!nextCursor || loadingMore) return;

        try {
            setLoadingMore(true);
            const roomId = generateRoomId(myId, targetUserId);
            const result = await getChatMessagesAWS(roomId, nextCursor);

            if (result && result.messages) {
                setMessages(prev => {
                    const newMessages = [...result.messages, ...prev];
                    return newMessages.sort((a, b) => a.timestamp - b.timestamp);
                });
                setNextCursor(result.nextCursor);
            }
        } catch (err) {
            console.error("Load More Error:", err);
        } finally {
            setLoadingMore(false);
        }
    };

    // --- EFFECT: INITIAL LOAD & POLLING ---
    useEffect(() => {
        if (myId && targetUserId) {
            fetchMessages(true); // Initial load

            // Start polling every 5 seconds
            pollingRef.current = setInterval(() => {
                fetchMessages(false);
            }, 5000);
        }
        console.log("135");

        return () => {
            if (pollingRef.current) clearInterval(pollingRef.current);
        };
    }, [myId, targetUserId, fetchMessages]);

    // --- AUTO-SCROLL ---
    useEffect(() => {
        if (!loadingMore) {
            messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }
    }, [messages, loadingMore]);

    // --- FUNCTION: SEND MESSAGE ---
    const sendMessage = async () => {
        if (newMessage.trim() === "" || !myId || !targetUserId) return;

        const textToSend = newMessage;
        setNewMessage("");

        // Optimistic update
        const tempMsg = {
            text: textToSend,
            senderId: myId,
            senderName: myName,
            timestamp: Date.now(),
            status: 'sending'
        };
        setMessages(prev => [...prev, tempMsg]);

        try {
            await sendChatMessageAWS(myId, myName, targetUserId, textToSend);
            // Update status to 'sent'
            setMessages(prev => prev.map(m => m === tempMsg ? { ...m, status: 'sent' } : m));
        } catch (err) {
            console.error("Send failed:", err);
            setError("Failed to send message");
            // Remove the failed message or show error
        }
    };

    const formatTime = (timestamp) => {
        return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const getStatusIcon = (status) => {
        if (status === 'sending') return <Loader2 className="w-3 h-3 animate-spin" />;
        if (status === 'sent') return <Check className="w-3 h-3" />;
        if (status === 'read') return <CheckCheck className="w-3 h-3 text-blue-300" />;
        return <Check className="w-3 h-3" />;
    };

    return (
        <div className="w-full flex flex-col bg-white h-screen">
            {/* Header (Same as original but fixed refs) */}
            <div className="bg-white shadow-sm p-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                        <ArrowLeft onClick={() => navigate('/')} className="w-6 h-6 text-gray-600 cursor-pointer hover:text-gray-900" />
                        <div className="relative">
                            <div className="w-11 h-11 bg-gradient-to-br from-emerald-400 to-cyan-500 rounded-full flex items-center justify-center text-white font-bold uppercase">
                                {selectedUser ? (selectedUser.displayName?.charAt(0) || selectedUser.email?.charAt(0)) : "?"}
                            </div>
                            <div className={`absolute bottom-0 right-0 w-3.5 h-3.5 border-2 border-white rounded-full ${selectedUser?.status === 'online' ? 'bg-emerald-500' : 'bg-gray-400'}`}></div>
                        </div>
                        <div>
                            <h2 className="font-semibold text-gray-900">{selectedUser?.displayName || selectedUser?.email || "Loading..."}</h2>
                            <p className="text-xs text-emerald-600">{selectedUser?.status === 'online' ? 'Active now' : 'Offline'}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6 bg-[#efeae2]">
                <div className="max-w-4xl mx-auto space-y-3">

                    {/* Pagination - Load More */}
                    {nextCursor && (
                        <div className="flex justify-center mb-4">
                            <button
                                onClick={loadMoreMessages}
                                disabled={loadingMore}
                                className="bg-white/80 hover:bg-white text-emerald-700 text-xs font-semibold px-4 py-1.5 rounded-full shadow-sm transition-all border border-emerald-100 disabled:opacity-50"
                            >
                                {loadingMore ? "Loading..." : "Load older messages"}
                            </button>
                        </div>
                    )}

                    {loading ? (
                        <div className="text-center text-gray-500 mt-10">Loading chat history...</div>
                    ) : messages.length === 0 ? (
                        <div className="text-center text-gray-400 mt-10">No messages yet. Say hello! 👋</div>
                    ) : (
                        messages.map((msg, index) => {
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
                        })
                    )}
                    <div ref={messagesEndRef} />
                </div>
            </div>

            {/* Input Area */}
            <div className="bg-white shadow-lg p-4 border-t border-gray-200">
                <div className="flex items-center space-x-3">
                    <button className="p-2.5 text-gray-600 hover:text-emerald-600 rounded-full hover:bg-emerald-50"><Smile className="w-6 h-6" /></button>
                    <button className="p-2.5 text-gray-600 hover:text-emerald-600 rounded-full hover:bg-emerald-50"><Paperclip className="w-6 h-6" /></button>
                    <input
                        type="text"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                        placeholder="Type your message..."
                        className="flex-1 px-5 py-3 bg-gray-100 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 transition-all"
                    />
                    <button
                        onClick={sendMessage}
                        disabled={!newMessage.trim()}
                        className="p-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-full hover:from-emerald-600 hover:to-teal-700 transition-all shadow-lg disabled:opacity-50"
                    >
                        <Send className="w-5 h-5" />
                    </button>
                </div>
            </div>
        </div>
    )
}

export default ChatAreaAWS
