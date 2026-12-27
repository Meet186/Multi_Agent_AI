import { useState, useEffect } from "react";
import { signInWithPopup, signOut } from "firebase/auth";
import { auth, googleProvider } from "../utils/firebase";
import api from "../utils/axios";
import { FcGoogle } from "react-icons/fc";
import { RiRobot2Line } from "react-icons/ri";
import { AiOutlineLoading3Quarters } from "react-icons/ai";
import { useDispatch, useSelector } from "react-redux";
import { setUserData } from "../redux/userSlice";
import { setconversations, addconversation, setSelectedConversation, clearSelectedConversation } from "../redux/conversationSlice";
import { setMessages } from "../redux/messageSlice";
import { createConversation } from "../features/createConversation";
import { getConversations } from "../features/getConversation";
import getMessages from "../features/getMessages";
import sendMessage from "../features/sendMessage";
import SideBar from "../components/SideBar";
import ChatArea from "../components/ChatArea";
import Artifact from "../components/Artifact";

// Dashboard Component
const Dashboard = ({ userData }) => {
    const dispatch = useDispatch();
    const { conversations, selectedConversation } = useSelector((state) => state.conversation);
    const { messages } = useSelector((state) => state.message);
    const [artifact, setArtifact] = useState(null);
    const [isLoading, setIsLoading] = useState(false);

    // Load conversations on mount
    useEffect(() => {
        const getConv = async () => {
            const data = await getConversations();
            dispatch(setconversations(data));
        }
        getConv();
    }, [dispatch])

    // Load messages when conversation changes
    useEffect(() => {
        const getMesg = async () => {
            if (selectedConversation) {
                const data = await getMessages(selectedConversation._id);
                const formattedMessages = data.map(msg => ({
                    role: msg.role,
                    content: msg.content,
                    images: msg.images || []
                })).reverse();
                dispatch(setMessages(formattedMessages));
            } else {
                dispatch(setMessages([]));
            }
        }
        getMesg();
    }, [dispatch, selectedConversation]);

    // Create new conversation
    const handleNewChat = async () => {
        const data = await createConversation();
        dispatch(addconversation(data));
        dispatch(setSelectedConversation(data));
        dispatch(setMessages([]));
        setArtifact(null);
    };

    // Select existing conversation
    const handleSelectConversation = async (id) => {
        const conversation = conversations.find(c => c._id === id);
        dispatch(setSelectedConversation(conversation));
        setArtifact(null);
    };

    // Send message
    const handleSendMessage = async (message, images = [], agent = 'auto') => {
        let conversation = selectedConversation;
        let visibleMessages = messages;
        setIsLoading(true);

        try {
            if (!conversation) {
                conversation = await createConversation();
                if (!conversation?._id) {
                    throw new Error("Unable to create a conversation.");
                }
                dispatch(addconversation(conversation));
                dispatch(setSelectedConversation(conversation));
                visibleMessages = [];
            }

            // Create user message with images if present
            const newUserMessage = { 
                role: 'user', 
                content: message || 'Sent an image',
                images: images.length > 0 ? images.map(img => URL.createObjectURL(img)) : undefined
            };
            visibleMessages = [...visibleMessages, newUserMessage];
            dispatch(setMessages(visibleMessages));

            const response = await sendMessage({
                prompt: message,
                conversationId: conversation._id,
                agent,
                images: images
            });

            const assistantMessage = { 
                role: 'assistant', 
                content: response.aiResponse,
                images: response.images || []
            };
            visibleMessages = [...visibleMessages, assistantMessage];
            dispatch(setMessages(visibleMessages));

            if (conversation.title === "New Chat") {
                const title = message ? message.substring(0, 50) : 'Image conversation';
                await api.post('/api/chat/update-conversation', {
                    id: conversation._id,
                    title
                });
                const updatedConvs = await getConversations();
                dispatch(setconversations(updatedConvs));
                const updatedSelected = updatedConvs.find(c => c._id === conversation._id);
                dispatch(setSelectedConversation(updatedSelected));
            }

            if (response.artifact) {
                setArtifact(response.artifact);
            }
        } catch (error) {
            console.error(
                'Error sending message:',
                error.response?.data || error.message || error
            );
            const errorMessage = {
                role: 'assistant',
                content: 'Sorry, I encountered an error. Please try again.'
            };
            dispatch(setMessages([...visibleMessages, errorMessage]));
        } finally {
            setIsLoading(false);
        }
    };

    const handleLogout = async () => {
        await signOut(auth);
        dispatch(setUserData(null));
        dispatch(setconversations([]));
        dispatch(clearSelectedConversation());
        dispatch(setMessages([]));
    };

    return (
        <div className="flex h-screen bg-[#212121] text-white">
            <SideBar
                conversations={conversations}
                activeConversationId={selectedConversation?._id}
                onNewChat={handleNewChat}
                onSelectConversation={handleSelectConversation}
                onLogout={handleLogout}
                userData={userData}
            />
            <div className="flex-1">
                <ChatArea
                    onSendMessage={handleSendMessage}
                    isLoading={isLoading}
                    userData={userData}
                />
            </div>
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
                <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#0f0f0f] px-5 py-10 text-white">
                    <div className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-violet-600/10 blur-[130px]" />
                    <div className="pointer-events-none absolute -right-32 -bottom-32 h-96 w-96 rounded-full bg-indigo-600/10 blur-[130px]" />
                    <div className="pointer-events-none absolute h-80 w-80 rounded-full bg-violet-500/5 blur-[120px]" />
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
                    <div className="relative z-10 w-full max-w-md rounded-3xl border border-[#3f3f3f] bg-[#171717]/95 px-7 py-12 shadow-2xl shadow-black/40 backdrop-blur-xl sm:px-10">
                        <div className="mb-7 flex justify-center">
                            <div className="relative">
                                <div className="absolute inset-0 rounded-2xl bg-violet-500/20 blur-xl" />
                                <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl border border-[#565869] bg-gradient-to-br from-violet-600 to-indigo-700 shadow-lg">
                                    <RiRobot2Line size={42} />
                                </div>
                            </div>
                        </div>
                        <div className="text-center">
                            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                                Welcome to{" "}
                                <span className="bg-gradient-to-r from-violet-300 to-indigo-300 bg-clip-text text-transparent">
                                    AgentX
                                </span>
                            </h1>
                            <p className="mt-4 text-sm leading-relaxed text-gray-400">
                                Your intelligent AI workspace.
                                <br />
                                Multiple agents. Endless possibilities.
                            </p>
                        </div>
                        <div className="my-8 flex items-center gap-4">
                            <div className="h-px flex-1 bg-[#3f3f3f]" />
                            <span className="text-xs font-medium uppercase tracking-widest text-gray-500">
                                Sign in
                            </span>
                            <div className="h-px flex-1 bg-[#3f3f3f]" />
                        </div>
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
                        {error && (
                            <p
                                role="alert"
                                className="mt-4 text-center text-sm text-red-400"
                            >
                                {error}
                            </p>
                        )}
                        <p className="mt-8 text-center text-xs leading-relaxed text-gray-500">
                            Sign in with your Google account to access
                            <br />
                            your personal AI workspace.
                        </p>
                    </div>
                    <div className="absolute bottom-5 text-center text-xs tracking-wide text-gray-500">
                        © {new Date().getFullYear()} AgentX. All rights reserved.
                    </div>
                </div>
            )}
            {userData && (
                <Dashboard userData={userData} />
            )}
        </>
    );
};

export default Home;
