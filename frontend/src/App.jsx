import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from './firebase';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import { LogOut, User } from 'lucide-react';

function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Synchronize state directly with the active live session loop
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setCheckingAuth(false);
    });
    return () => unsubscribe(); // Clean up subscription hook on unmount
  }, []);

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#0b0f19] flex items-center justify-center text-sm font-medium text-slate-400 tracking-wider">
        Initializing secure session...
      </div>
    );
  }

  // --- GATEWAY FORWARD DIRECTION GUARD ---
  if (!user) {
    return <Login />;
  }

  return (
    <div className="min-h-screen bg-[#0b0f19] text-slate-100 font-sans">
      
      {/* Minimal Top Header Utility Menu Bar */}
      <div className="bg-slate-950/40 border-b border-slate-900 px-6 py-3 flex items-center justify-end gap-4 max-w-7xl mx-auto mt-2 rounded-2xl">
        <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
          {user.photoURL ? (
            <img src={user.photoURL} alt="Profile" className="h-5 w-5 rounded-full ring-1 ring-slate-800" />
          ) : (
            <User className="h-3.5 w-3.5 text-slate-500" />
          )}
          {user.displayName || user.email}
        </div>
        <button
          onClick={() => signOut(auth)}
          className="text-xs font-semibold text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 px-3 py-1.5 rounded-xl border border-rose-500/10 transition-all flex items-center gap-1.5 active:scale-95"
        >
          <LogOut className="h-3 w-3" /> Sign Out
        </button>
      </div>

      {/* Render the core dashboard, passing down the dynamic user identity mapping context */}
      <Dashboard user={user} />
    </div>
  );
}

export default App;