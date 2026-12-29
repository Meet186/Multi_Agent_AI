import { useState, useEffect, useRef } from "react";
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
import ChatSettings from "../components/ChatSettings";

const themeOptions = ['dark', 'light'];
const accentOptions = ['green', 'blue', 'violet', 'rose', 'amber'];
const SELECTED_CONVERSATION_KEY = 'agentx-selected-conversation';

const getStoredConversationId = () => {
    try {
        return window.localStorage.getItem(SELECTED_CONVERSATION_KEY);
    } catch (error) {
        console.error('Unable to read the selected conversation:', error);
        return null;
    }
};

const storeSelectedConversationId = (conversationId) => {
    try {
        window.localStorage.setItem(SELECTED_CONVERSATION_KEY, conversationId);
    } catch (error) {
        console.error('Unable to save the selected conversation:', error);
    }
};

const clearStoredConversationId = () => {
    try {
        window.localStorage.removeItem(SELECTED_CONVERSATION_KEY);
    } catch (error) {
        console.error('Unable to clear the selected conversation:', error);
    }
};

const readAppearancePreference = (key, options, fallback) => {
    try {
        const value = window.localStorage.getItem(key);
        return options.includes(value) ? value : fallback;
    } catch (error) {
        console.error(`Unable to read ${key} from local storage:`, error);
        return fallback;
    }
};

const shouldAutoOpenArtifact = (artifact, prompt = '') => {
    const files = Array.isArray(artifact?.files) ? artifact.files : [];
    if (files.length < 2) return false;

    const normalizedPrompt = prompt.toLowerCase();
    const hasHtmlPreview = files.some(file => /\.html?$/i.test(file.name || ''));
    const isProjectRequest = /\b(project|app|application|website|web|dashboard|tool|game|calculator|converter|portfolio|landing page|login page|full[- ]stack|frontend|backend)\b/.test(normalizedPrompt);
    const isDsaExercise = /\b(dsa|leetcode|algorithm|data structures?|binary tree|linked list|dynamic programming)\b/.test(normalizedPrompt);
    const isStandaloneComponent = /\b(component|snippet)\b/.test(normalizedPrompt)
        && !/\b(app|application|website|web|dashboard|tool|game|project|portfolio|landing page|login page|full[- ]stack)\b/.test(normalizedPrompt);

    if (isDsaExercise || isStandaloneComponent) return false;
    return hasHtmlPreview || isProjectRequest;
};

const isImageGenerationRequest = (prompt, agent) => (
    agent === 'vision'
    || (agent === 'auto'
        && /\b(generate|create|make|draw|paint|illustrate)\b/i.test(prompt)
        && /\b(image|picture|photo|illustration|artwork|wallpaper|portrait|logo)\b/i.test(prompt))
);

// Dashboard Component
const Dashboard = ({ userData }) => {
    const dispatch = useDispatch();
    const { conversations, selectedConversation } = useSelector((state) => state.conversation);
    const { messages } = useSelector((state) => state.message);
    const [artifact, setArtifact] = useState(null);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
    const [theme, setTheme] = useState(() => readAppearancePreference('agentx-chat-theme', themeOptions, 'dark'));
    const [accent, setAccent] = useState(() => readAppearancePreference('agentx-chat-accent', accentOptions, 'green'));
    const [isLoading, setIsLoading] = useState(false);
    const [thinkingActivity, setThinkingActivity] = useState('');
    const [showImageGenerationSkeleton, setShowImageGenerationSkeleton] = useState(false);
    const hasSelectedConversationRef = useRef(false);

    useEffect(() => {
        try {
            window.localStorage.setItem('agentx-chat-theme', theme);
            window.localStorage.setItem('agentx-chat-accent', accent);
        } catch (error) {
            console.error('Unable to save chat appearance settings:', error);
        }
    }, [accent, theme]);

    // Load conversations on mount
    useEffect(() => {
        let cancelled = false;
        const getConv = async () => {
            const data = await getConversations();
            if (cancelled) return;
            dispatch(setconversations(data));
            if (hasSelectedConversationRef.current || data.length === 0) return;

            const storedId = getStoredConversationId();
            const restoredConversation = data.find((conversation) => conversation._id === storedId)
                || data[0];
            hasSelectedConversationRef.current = true;
            storeSelectedConversationId(restoredConversation._id);
            dispatch(setSelectedConversation(restoredConversation));
        }
        getConv();
        return () => {
            cancelled = true;
        };
    }, [dispatch])

    // Load messages when conversation changes
    useEffect(() => {
        let cancelled = false;
        const getMesg = async () => {
            if (selectedConversation) {
                const data = await getMessages(selectedConversation._id);
                const formattedMessages = data.map(msg => ({
                    _id: msg._id,
                    createdAt: msg.createdAt,
                    role: msg.role,
                    content: msg.content,
                    images: msg.images || [],
                    attachments: msg.attachments || [],
                    artifacts: Array.isArray(msg.artifacts) ? msg.artifacts : []
                })).reverse();
                if (cancelled) return;
                dispatch(setMessages(formattedMessages));
                let latestArtifact = null;
                for (let index = formattedMessages.length - 1; index >= 0 && !latestArtifact; index -= 1) {
                    const currentMessage = formattedMessages[index];
                    if (currentMessage.role !== 'assistant' || currentMessage.artifacts.length === 0) continue;

                    const userPrompt = [...formattedMessages.slice(0, index)]
                        .reverse()
                        .find(msg => msg.role === 'user')
                        ?.content || '';
                    latestArtifact = currentMessage.artifacts.find(item => shouldAutoOpenArtifact(item, userPrompt)) || null;
                }
                setArtifact(latestArtifact);
            } else {
                dispatch(setMessages([]));
                setArtifact(null);
            }
        }
        getMesg();
        return () => {
            cancelled = true;
        };
    }, [dispatch, selectedConversation]);

    // Create new conversation
    const handleNewChat = async () => {
        const data = await createConversation();
        hasSelectedConversationRef.current = true;
        storeSelectedConversationId(data._id);
        dispatch(addconversation(data));
        dispatch(setSelectedConversation(data));
        dispatch(setMessages([]));
        setArtifact(null);
    };

    // Select existing conversation
    const handleSelectConversation = async (id) => {
        const conversation = conversations.find(c => c._id === id);
        if (!conversation) return;
        hasSelectedConversationRef.current = true;
        storeSelectedConversationId(conversation._id);
        dispatch(setMessages([]));
        dispatch(setSelectedConversation(conversation));
        setArtifact(null);
    };

    // Send message
    const handleSendMessage = async (message, images = [], agent = 'auto', file = null) => {
        let conversation = selectedConversation;
        let visibleMessages = messages;
        setIsLoading(true);
        setThinkingActivity('Analyzing your request');
        setShowImageGenerationSkeleton(isImageGenerationRequest(message, agent));

        try {
            if (!conversation) {
                conversation = await createConversation();
                if (!conversation?._id) {
                    throw new Error("Unable to create a conversation.");
                }
                dispatch(addconversation(conversation));
                hasSelectedConversationRef.current = true;
                storeSelectedConversationId(conversation._id);
                dispatch(setSelectedConversation(conversation));
                visibleMessages = [];
            }

            // Create user message with images if present
            const newUserMessage = { 
                id: `local-${Date.now()}-${Math.random().toString(36).slice(2)}`,
                role: 'user', 
                content: message || (file
                    ? `${file.name.toLowerCase().endsWith('.pdf') ? 'Summarize PDF' : 'Uploaded PowerPoint'}: ${file.name}`
                    : 'Sent an image'),
                images: images.length > 0 ? images.map(img => URL.createObjectURL(img)) : undefined,
                attachments: file
                    ? [{ name: file.name, contentType: file.type, size: file.size }]
                    : []
            };
            visibleMessages = [...visibleMessages, newUserMessage];
            dispatch(setMessages(visibleMessages));

            const response = await sendMessage({
                prompt: message,
                conversationId: conversation._id,
                agent,
                images,
                file,
                onProgress: setThinkingActivity,
            });
            console.info('[AgentX] Routed to agent:', response.agent || 'unknown');

            const responseArtifacts = Array.isArray(response.artifacts) ? response.artifacts : [];
            const assistantMessage = { 
                id: `local-${Date.now()}-${Math.random().toString(36).slice(2)}`,
                role: 'assistant', 
                content: response.aiResponse,
                images: response.images || [],
                artifacts: responseArtifacts,
                animateTyping: true
            };
            visibleMessages = [...visibleMessages, assistantMessage];
            dispatch(setMessages(visibleMessages));

            if (conversation.title === "New Chat") {
                const title = message
                    ? message.substring(0, 50)
                    : file
                        ? `${file.name.toLowerCase().endsWith('.pdf') ? 'PDF' : 'PPT'}: ${file.name}`
                        : 'Image conversation';
                await api.post('/api/chat/update-conversation', {
                    id: conversation._id,
                    title
                });
                const updatedConvs = await getConversations();
                dispatch(setconversations(updatedConvs));
                const updatedSelected = updatedConvs.find(c => c._id === conversation._id);
                dispatch(setSelectedConversation(updatedSelected));
            }

            // Handle artifacts from coding agent or other agents
            if (responseArtifacts.length > 0) {
                console.log("Artifacts received:", responseArtifacts);
                const artifactToOpen = responseArtifacts.find(item => shouldAutoOpenArtifact(item, message));
                setArtifact(artifactToOpen || null);
            }
        } catch (error) {
            console.error(
                'Error sending message:',
                error.response?.data || error.message || error
            );
            const rateLimitError = error.response?.data;
            const errorMessage = {
                id: `local-${Date.now()}-${Math.random().toString(36).slice(2)}`,
                role: 'assistant',
                content: error.response?.data?.message || 'Sorry, I encountered an error. Please try again.'
            };
            dispatch(setMessages([...visibleMessages, errorMessage]));
        } finally {
            setIsLoading(false);
            setThinkingActivity('');
            setShowImageGenerationSkeleton(false);
        }
    };

    const handleLogout = async () => {
        await signOut(auth);
        hasSelectedConversationRef.current = false;
        clearStoredConversationId();
        dispatch(setUserData(null));
        dispatch(setconversations([]));
        dispatch(clearSelectedConversation());
        dispatch(setMessages([]));
    };

    return (
        <div className="agentx-app flex h-dvh min-w-0 overflow-hidden bg-[#212121] text-white" data-theme={theme} data-chat-accent={accent}>
            <SideBar
                conversations={conversations}
                activeConversationId={selectedConversation?._id}
                onNewChat={handleNewChat}
                onSelectConversation={handleSelectConversation}
                onLogout={handleLogout}
                isMobileOpen={isMobileSidebarOpen}
                onCloseMobile={() => setIsMobileSidebarOpen(false)}
                onOpenSettings={() => {
                    setIsSettingsOpen(true);
                    setIsMobileSidebarOpen(false);
                }}
                userData={userData}
            />
            <div className="min-w-0 flex-1 overflow-hidden">
                <ChatArea
                    theme={theme}
                    conversationTitle={selectedConversation?.title || 'AgentX'}
                    onOpenSidebar={() => setIsMobileSidebarOpen(true)}
                    onSendMessage={handleSendMessage}
                    isLoading={isLoading}
                    thinkingActivity={thinkingActivity}
                    showImageGenerationSkeleton={showImageGenerationSkeleton}
                    userData={userData}
                    onArtifactSelect={setArtifact}
                />
            </div>
            {artifact && (
                <Artifact
                    artifact={artifact}
                    onClose={() => setArtifact(null)}
                />
            )}
            {isSettingsOpen && (
                <ChatSettings
                    theme={theme}
                    accent={accent}
                    onThemeChange={setTheme}
                    onAccentChange={setAccent}
                    onClose={() => setIsSettingsOpen(false)}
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