import React, { useState, useEffect } from "react";
import { signInWithPopup, signOut } from "firebase/auth";
import { auth, googleProvider } from "../utils/firebase";
import api from "../utils/axios";
import { FcGoogle } from "react-icons/fc";
import { RiRobot2Line } from "react-icons/ri";
import { AiOutlineLoading3Quarters } from "react-icons/ai";
import { useDispatch, useSelector } from "react-redux";
import { setUserData } from "../redux/userSlice";
import { setconversations, addconversation } from "../redux/conversationSlice";
import { createConversation } from "../features/createConversation";
import { getConversations } from "../features/getConversation";
import SideBar from "../components/SideBar";
import ChatArea from "../components/ChatArea";
import Artifact from "../components/Artifact";

// Dashboard Component
const Dashboard = ({ userData }) => {
    const dispatch = useDispatch();
    const { conversations } = useSelector((state) => state.conversation);
    const [activeConversationId, setActiveConversationId] = useState(null);
    const [messages, setMessages] = useState([]);
    const [artifact, setArtifact] = useState(null);
    const [isLoading, setIsLoading] = useState(false);

  
    useEffect(() => {
        const loadConversations = async () => {
            const data = await getConversations();
            dispatch(setconversations(data));
        };
        loadConversations();
    }, [dispatch]);

    // Create new conversation
    const handleNewChat = async () => {
        try {
            const newConversation = await createConversation();
            dispatch(addconversation(newConversation));
            setActiveConversationId(newConversation._id);
            setMessages([]);
            setArtifact(null);
        } catch (error) {
            console.error('Error creating conversation:', error);
        }
    };

    // Select existing conversation
    const handleSelectConversation = async (id) => {
        setActiveConversationId(id);
        setMessages([]);
        setArtifact(null);
        
       
        try {
            const response = await api.get(`/api/chat/get-messages/${id}`);
            const loadedMessages = response.data.map(msg => ({
                role: msg.role,
                content: msg.content
            }));
            setMessages(loadedMessages.reverse());
        } catch (error) {
            console.error('Error loading messages:', error);
        }
    };

    // Send message
    const handleSendMessage = async (message) => {
       
        if (!activeConversationId) {
            await handleNewChat();
            return; 
        }

        const newUserMessage = { role: 'user', content: message };
        setMessages(prev => [...prev, newUserMessage]);
        setIsLoading(true);

        try {
            
            await api.post('/api/chat/save-message', {
                conversationId: activeConversationId,
                role: 'user',
                content: message
            });

          
            const response = await api.post('/api/agent', { 
                prompt: message,
                conversationId: activeConversationId 
            });

            
            const assistantMessage = { 
                role: 'assistant', 
                content: response.data.aiResponse 
            };
            setMessages(prev => [...prev, assistantMessage]);

   
            await api.post('/api/chat/save-message', {
                conversationId: activeConversationId,
                role: 'assistant',
                content: response.data.aiResponse
            });

           
            const currentConv = conversations.find(c => c._id === activeConversationId);
            if (currentConv && currentConv.title === "New Chat") {
                const title = message.substring(0, 50); // Use first 50 chars as title
                await api.post('/api/chat/update-conversation', {
                    id: activeConversationId,
                    title
                });
                // Refresh conversations
                const updatedConvs = await getConversations();
                dispatch(setconversations(updatedConvs));
            }

            // If response includes an artifact
            if (response.data.artifact) {
                setArtifact(response.data.artifact);
            }
        } catch (error) {
            console.error('Error sending message:', error);
            setMessages(prev => [...prev, { 
                role: 'assistant', 
                content: 'Sorry, I encountered an error. Please try again.' 
            }]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleLogout = async () => {
        try {
            await signOut(auth);
            dispatch(setUserData(null));
            dispatch(setconversations([]));
        } catch (error) {
            console.error('Logout error:', error);
        }
    };

    return (
        <div className="flex h-screen bg-[#07080D] text-white">
            {/* Sidebar */}
            <SideBar
                conversations={conversations}
                activeConversationId={activeConversationId}
                onNewChat={handleNewChat}
                onSelectConversation={handleSelectConversation}
                onLogout={handleLogout}
            />

            {/* Chat Area */}
            <div className="flex-1">
                <ChatArea
                    messages={messages}
                    onSendMessage={handleSendMessage}
                    isLoading={isLoading}
                />
            </div>

            {/* Artifact Panel - Conditionally rendered */}
            {artifact && (
                <Artifact
                    artifact={artifact}
                    onClose={() => setArtifact(null)}
                />
            )}
        </div>
    );
};

const Home = () => {
    const { userData } = useSelector((state) => state.user);
    const dispatch = useDispatch();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [signedIn, setSignedIn] = useState(false);

    const handleLogin = async (token) => {
        const { data } = await api.post("/api/auth/login", { token });
        dispatch(setUserData(data));
        return data;
    };

    const handleGoogleLogin = async () => {
        try {
            setLoading(true);
            setError("");

            const data = await signInWithPopup(auth, googleProvider);
            const token = await data.user.getIdToken();

            await handleLogin(token);

            setSignedIn(true);

        } catch (error) {
            if (error.code === "auth/popup-closed-by-user") {
                setError("Sign-in cancelled. Please try again.");
            } else {
                setError("Unable to sign in. Please try again.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            {!userData && (
                <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#07080D] px-5 py-10 text-white">

                    {/* Background Glow */}
                    <div className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-purple-600/20 blur-[130px]" />

                    <div className="pointer-events-none absolute -right-32 -bottom-32 h-96 w-96 rounded-full bg-blue-600/20 blur-[130px]" />

                    <div className="pointer-events-none absolute h-80 w-80 rounded-full bg-indigo-500/10 blur-[120px]" />

                    {/* Background Grid */}
                    <div
                        className="pointer-events-none absolute inset-0 opacity-[0.035]"
                        style={{
                            backgroundImage: `
                                linear-gradient(#fff 1px, transparent 1px),
                                linear-gradient(90deg, #fff 1px, transparent 1px)
                            `,
                            backgroundSize: "50px 50px",
                        }}
                    />

                    {/* Login Card */}
                    <div className="relative z-10 w-full max-w-md rounded-3xl border border-white/10 bg-white/[0.04] px-7 py-12 shadow-2xl backdrop-blur-xl sm:px-10">

                        {/* AgentX Logo */}
                        <div className="mb-7 flex justify-center">
                            <div className="relative">

                                <div className="absolute inset-0 rounded-2xl bg-purple-500/40 blur-xl" />

                                <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl border border-white/20 bg-gradient-to-br from-violet-500 via-purple-600 to-blue-600 shadow-lg">
                                    <RiRobot2Line size={42} />
                                </div>

                            </div>
                        </div>

                        {/* Heading */}
                        <div className="text-center">
                            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                                Welcome to{" "}
                                <span className="bg-gradient-to-r from-violet-400 via-purple-400 to-blue-400 bg-clip-text text-transparent">
                                    AgentX
                                </span>
                            </h1>

                            <p className="mt-4 text-sm leading-relaxed text-gray-400">
                                Your intelligent AI workspace.
                                <br />
                                Multiple agents. Endless possibilities.
                            </p>
                        </div>

                        {/* Divider */}
                        <div className="my-8 flex items-center gap-4">
                            <div className="h-px flex-1 bg-white/10" />

                            <span className="text-xs font-medium uppercase tracking-widest text-gray-500">
                                Sign in
                            </span>

                            <div className="h-px flex-1 bg-white/10" />
                        </div>

                        {/* Google Login Button */}
                        <button
                            type="button"
                            onClick={handleGoogleLogin}
                            disabled={loading || signedIn}
                            className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-xl bg-white px-5 py-3.5 text-sm font-semibold text-gray-900 shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:bg-gray-100 hover:shadow-white/10 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70 sm:text-base"
                        >
                            {loading ? (
                                <>
                                    <AiOutlineLoading3Quarters
                                        size={20}
                                        className="animate-spin"
                                    />
                                    Signing in...
                                </>
                            ) : (
                                <>
                                    <FcGoogle size={24} />
                                    {signedIn
                                        ? "Signed in successfully"
                                        : "Continue with Google"}
                                </>
                            )}
                        </button>

                        {/* Error Message */}
                        {error && (
                            <p
                                role="alert"
                                className="mt-4 text-center text-sm text-red-400"
                            >
                                {error}
                            </p>
                        )}

                        {/* Footer */}
                        <p className="mt-8 text-center text-xs leading-relaxed text-gray-500">
                            Sign in with your Google account to access
                            <br />
                            your personal AI workspace.
                        </p>

                    </div>

                    {/* Bottom Branding */}
                    <div className="absolute bottom-5 text-center text-xs tracking-wide text-gray-500">
                        © {new Date().getFullYear()} AgentX. All rights reserved.
                    </div>

                </div>
            )}

            {/* After Login - Main Dashboard */}
            {userData && (
                <Dashboard userData={userData} />
            )}
        </>
    );
};

export default Home;