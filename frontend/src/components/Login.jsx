import React from 'react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { Landmark, ArrowRight } from 'lucide-react';

export default function Login() {
  const handleGoogleSignIn = async () => {
    try {
      // Triggers the standard clean secure Google Popup screen
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Google Authentication Failed:", error.message);
      alert("Authentication aborted or interrupted. Try again!");
    }
  };

  return (
    <div className="min-h-screen bg-[#05070f] flex items-center justify-center p-6 selection:bg-sky-500/30">
      {/* Structural Glowing Ambient Backing Element */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-sky-500/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md bg-slate-900/40 border border-slate-800/80 rounded-3xl p-8 backdrop-blur-xl shadow-2xl text-center relative z-10 space-y-8">
        {/* Brand Identity Branding Header */}
        <div className="flex flex-col items-center gap-3">
          <div className="p-3.5 bg-gradient-to-br from-sky-500/20 to-sky-600/5 border border-sky-500/20 rounded-2xl text-sky-400 shadow-xl shadow-sky-500/5">
            <Landmark className="h-7 w-7" />
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight text-white mt-2">
            Welcome to Mega Finance
          </h2>
          <p className="text-xs text-slate-400 px-4">
            Access your multi-tenant household ledger and live resource acceleration metrics.
          </p>
        </div>

        {/* Primary Interactive Controls Wrapper */}
        <div className="space-y-4">
          <button
            onClick={handleGoogleSignIn}
            className="w-full bg-white hover:bg-slate-100 text-slate-900 font-bold text-sm py-3.5 px-4 rounded-xl shadow-lg transition-all active:scale-98 flex items-center justify-center gap-3 group"
          >
            {/* Native Google Branding Icon Vector */}
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
              <path fill="#EA4335" d="M12.24 10.285V14.4h6.887c-.275 1.565-1.88 4.604-6.887 4.604-4.33 0-7.866-3.577-7.866-8s3.536-8 7.866-8c2.46 0 4.105 1.025 5.047 1.926l3.227-3.227C18.416 1.438 15.624 0 12.24 0 5.58 0 0 5.58 0 12.24s5.58 12.24 12.24 12.24c6.96 0 11.57-4.894 11.57-11.79 0-.795-.085-1.4-.195-2.005H12.24z" />
            </svg>
            Continue with Google
            <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-slate-900 group-hover:translate-x-0.5 transition-all" />
          </button>
        </div>

        {/* Dynamic Legal Verification Note Footer */}
        <div className="text-[10px] text-slate-500 border-t border-slate-800/60 pt-4">
          Protected by enterprise-grade cryptographic key token processing.
        </div>
      </div>
    </div>
  );
}