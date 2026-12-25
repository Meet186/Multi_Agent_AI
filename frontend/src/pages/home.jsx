import React, { useState } from "react";
import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "../utils/firebase";
import api from "../utils/axios";
import { FcGoogle } from "react-icons/fc";
import { RiRobot2Line } from "react-icons/ri";
import { AiOutlineLoading3Quarters } from "react-icons/ai";
import { useDispatch, useSelector } from "react-redux";
import { setUserData } from "../redux/userSlice";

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

            {/* After Login */}
            {userData && (
                <div className="min-h-screen bg-[#07080D] text-white">
                    Dashboard
                </div>
            )}
        </>
    );
};

export default Home;