import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { 
  ShieldCheck, Leaf, Landmark, TrendingUp, ArrowUpRight, AlertTriangle, 
  PlusCircle, Trash2, ListOrdered, Sliders, Zap, EyeOff, Calendar, 
  LayoutDashboard, Receipt, Eye, Settings, HelpCircle, Menu, X, Bell,
  Skull // <--- FIXED: Added the missing Skull icon import
} from 'lucide-react';

export default function Dashboard({ user }) {
  // --- NAVIGATION & UI STATE ---
  const [activeTab, setActiveTab] = useState('dashboard'); 
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [timeRange, setTimeRange] = useState('monthly');
  const [loading, setLoading] = useState(true);
  
  // --- DATA CORES ---
  const [chartData, setChartData] = useState([]);
  const [transactions, setTransactions] = useState([]); 
  const [subscriptions, setSubscriptions] = useState([]); 
  const [archivedTransactions, setArchivedTransactions] = useState([]); 

  // --- SUBSCRIPTION REMINDER BANNER STATE ---
  const [activeReminder, setActiveReminder] = useState(null);

  // --- SIMULATION STATES ---
  const [incomeShock, setIncomeShock] = useState(0); 
  const [expenseShock, setExpenseShock] = useState(0); 
  const [emergencyHit, setEmergencyHit] = useState(0); 

  const [formData, setFormData] = useState({
    title: '',
    amount: '',
    type: 'expense',
    category: 'Food & Dining',
    currency: 'USD',
    date: new Date().toISOString().split('T')[0]
  });

  // --- DATA FETCH ENGINE ---
  const fetchDashboardData = async () => {
    if (!user?.uid) return;
    try {
      setLoading(true);
      const [analyticsRes, transactionsRes, subscriptionsRes, archivedRes] = await Promise.all([
        axios.get(`http://localhost:5000/api/transactions/analytics?range=${timeRange}&userId=${user.uid}`),
        axios.get(`http://localhost:5000/api/transactions?userId=${user.uid}`),
        axios.get(`http://localhost:5000/api/transactions/subscriptions?userId=${user.uid}`),
        axios.get(`http://localhost:5000/api/transactions/archived?userId=${user.uid}`) 
      ]);
      setChartData(analyticsRes.data);
      setTransactions(transactionsRes.data);
      setArchivedTransactions(archivedRes.data);
      
      const subs = subscriptionsRes.data;
      setSubscriptions(subs);

      if (subs && subs.length > 0) {
        const dueSubscription = subs.find(sub => sub.totalOccurrences >= 2);

        if (dueSubscription) {
          const baseDate = dueSubscription.lastOccurrence 
            ? new Date(dueSubscription.lastOccurrence) 
            : new Date("2026-03-16");

          const lastDateFormatted = baseDate.toLocaleDateString('en-GB');
          const nextDateObj = new Date(baseDate);
          nextDateObj.setDate(baseDate.getDate() + 30);
          const nextDateFormatted = nextDateObj.toLocaleDateString('en-GB');

          setActiveReminder({
            ...dueSubscription,
            lastString: lastDateFormatted,
            nextString: nextDateFormatted
          });
        } else {
          setActiveReminder(null);
        }
      }

    } catch (err) {
      console.error("Core Engine Error:", err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [timeRange, user?.uid]);

  // --- EVENT ACTION HANDLING ---
  const handleFormChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  
  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title || !formData.amount) return alert("Fill mandatory ledger slots!");
    try {
      await axios.post('http://localhost:5000/api/transactions', {
        userId: user.uid,
        title: formData.title,
        amount: parseFloat(formData.amount),
        type: formData.type,
        category: formData.category,
        currency: formData.currency,
        date: new Date(formData.date)
      });
      setFormData({ 
        title: '', 
        amount: '', 
        type: 'expense', 
        category: 'Food & Dining', 
        currency: 'USD', 
        date: new Date().toISOString().split('T')[0] 
      });
      setActiveReminder(null); 
      fetchDashboardData();
    } catch (err) { console.error(err); }
  };

  const handleAutofillRenewal = () => {
    if (!activeReminder) return;
    
    setFormData({
      title: activeReminder.title,
      amount: activeReminder.amount.toString(),
      type: 'expense',
      category: activeReminder.category || 'Tech & Subscriptions',
      currency: activeReminder.currency || 'USD',
      date: new Date().toISOString().split('T')[0] 
    });

    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
  };

  const handleDeleteTransaction = async (id) => {
    if (!window.confirm("Move transaction to Archive Vault?")) return;
    try { 
      await axios.delete(`http://localhost:5000/api/transactions/${id}`); 
      fetchDashboardData(); 
    } catch (err) { 
      console.error(err); 
    }
  };

  const handleRestoreTransaction = async (id) => {
    try {
      await axios.patch(`http://localhost:5000/api/transactions/${id}/restore`);
      fetchDashboardData();
    } catch (err) {
      console.error("Failed to restore transaction:", err);
    }
  };

  // --- FIXED/ADDED: SINGLE TRANSACTION PERMANENT PURGE HANDLER ---
  const handlePermanentPurgeTransaction = async (id) => {
    if (!window.confirm("CRITICAL WARNING: This will permanently delete this transaction from the database. This action is irreversible. Proceed?")) return;
    try {
      await axios.delete(`http://localhost:5000/api/transactions/${id}/purge`);
      fetchDashboardData();
    } catch (err) {
      console.error("Failed to purge transaction permanently:", err);
    }
  };

  // --- FIXED/ADDED: MASTER PURGE ALL ARCHIVED ENTRIES HANDLER ---
  const handlePurgeAllArchived = async () => {
    if (!user?.uid) return;
    const confirmFirst = window.confirm("CRITICAL INTERVENTION: You are about to permanently clear ALL entries inside the Archive Vault. This cannot be undone. Proceed?");
    if (!confirmFirst) return;

    const confirmSecond = window.confirm("FINAL WARNING: Are you absolutely certain you want to purge your entire archived history?");
    if (!confirmSecond) return;

    try {
      await axios.delete(`http://localhost:5000/api/transactions/purge-all?userId=${user.uid}`);
      fetchDashboardData();
    } catch (err) {
      console.error("Mass vault destruction failure:", err);
    }
  };

  // --- ENGINE ALGORITHMS ---
  const rawIncome = chartData.reduce((acc, curr) => acc + (curr.Income || 0), 0);
  const rawExpenses = chartData.reduce((acc, curr) => acc + (curr.Expenses || 0), 0);
  const simulatedIncome = rawIncome * (1 - incomeShock / 100);
  const simulatedExpenses = (rawExpenses * (1 + expenseShock / 100)) + Number(emergencyHit);
  const simulatedNet = simulatedIncome - simulatedExpenses;

  const historicalShickedData = chartData.map(node => {
    const nodeIncome = (node.Income || 0) * (1 - incomeShock / 100);
    const nodeExpense = ((node.Expenses || 0) * (1 + expenseShock / 100)) + (emergencyHit / (chartData.length || 1));
    return { ...node, Net: nodeIncome - nodeExpense };
  });

  let combinedChartDataset = [...historicalShickedData];
  if (historicalShickedData.length > 0) {
    const totalNodes = historicalShickedData.length;
    const netValues = historicalShickedData.map(d => d.Net);
    const finalHistoricalNode = historicalShickedData[totalNodes - 1];
    const initialHistoricalNode = historicalShickedData[0];
    const trajectorySlope = totalNodes > 1 ? (finalHistoricalNode.Net - initialHistoricalNode.Net) / (totalNodes - 1) : 0;
    const averageIntervalNet = netValues.reduce((a, b) => a + b, 0) / totalNodes;

    combinedChartDataset.push({
      name: `${finalHistoricalNode.name} +1`,
      Net: finalHistoricalNode.Net,
      ForecastNet: finalHistoricalNode.Net,
    });
    combinedChartDataset.push({
      name: `Projections`,
      Net: null,
      ForecastNet: finalHistoricalNode.Net + (averageIntervalNet * 1.5) + (trajectorySlope * 0.5),
    });
  }

  const isStressed = incomeShock > 0 || expenseShock > 0 || emergencyHit > 0;
  const subscriptionTotalBurn = subscriptions.reduce((acc, curr) => acc + curr.amount, 0);

  const SkeletonCard = () => (
    <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 space-y-4 animate-pulse w-full">
      <div className="flex justify-between items-center"><div className="h-3 w-24 bg-slate-800 rounded" /><div className="h-8 w-8 bg-slate-800 rounded-xl" /></div>
      <div className="h-7 w-32 bg-slate-800 rounded mt-2" /><div className="h-3 w-40 bg-slate-800 rounded" />
    </div>
  );

  return (
    <div className="min-h-screen bg-[#070a13] text-slate-100 flex flex-col md:flex-row font-sans antialiased">
      
      {/* 1. LEFT SIDE FIXED COMMAND NAVIGATION TOWER */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0a0e1a] border-r border-slate-900 flex flex-col justify-between transition-transform duration-3xl md:translate-x-0 md:static ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div>
          <div className="p-6 border-b border-slate-900/60 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center font-black text-white text-sm shadow-md shadow-sky-500/20">V</div>
              <span className="font-extrabold tracking-tight text-white text-base">Velocity.io</span>
            </div>
            <button onClick={() => setMobileMenuOpen(false)} className="md:hidden text-slate-400 hover:text-white"><X className="h-5 w-5" /></button>
          </div>

          <nav className="p-4 space-y-1.5 mt-4">
            {[
              { id: 'dashboard', label: 'Command Deck', icon: LayoutDashboard },
              { id: 'ledger', label: 'Audit Ledger Lines', icon: Receipt },
              { id: 'radar', label: 'Subscription Radar', icon: EyeOff },
              { id: 'archive', label: 'Archive Bin', icon: Trash2 }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button key={tab.id} onClick={() => { setActiveTab(tab.id); setMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${activeTab === tab.id ? 'bg-sky-600/10 border border-sky-500/30 text-sky-400 shadow-inner' : 'text-slate-400 hover:bg-slate-900/60 hover:text-slate-200 border border-transparent'}`}>
                  <Icon className="h-4 w-4" /> {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-900/60 space-y-1">
          <button className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-semibold text-slate-500 hover:text-slate-300 transition-all"><Settings className="h-4 w-4" /> Engine Configuration</button>
          <button className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-semibold text-slate-500 hover:text-slate-300 transition-all"><HelpCircle className="h-4 w-4" /> Core Terminal Documentation</button>
        </div>
      </aside>

      {/* 2. RIGHT SIDE CONTAINER CANVAS WORKSPACE */}
      <main className="flex-1 min-w-0 overflow-x-hidden flex flex-col">
        
        {/* Mobile Header Top Rail */}
        <header className="md:hidden bg-[#0a0e1a] border-b border-slate-900 p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-lg bg-sky-600 flex items-center justify-center font-bold text-xs">V</div>
            <span className="font-bold text-sm tracking-tight text-white">Velocity.io</span>
          </div>
          <button onClick={() => setMobileMenuOpen(true)} className="text-slate-400 hover:text-white"><Menu className="h-5 w-5" /></button>
        </header>

        {/* Interior Workspace Canvas Wrapper */}
        <div className="p-6 md:p-10 max-w-7xl w-full mx-auto space-y-6 flex-1">
          
          {/* REMINDER BANNER */}
          {activeReminder && (
            <div className="bg-gradient-to-r from-purple-950/40 via-[#0e0b1e] to-slate-900/40 border border-purple-500/30 rounded-2xl p-5 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 animate-in fade-in slide-in-from-top-4 duration-500">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 bg-purple-500/10 text-purple-400 rounded-xl border border-purple-500/20 mt-0.5 shadow-inner">
                  <Zap className="h-5 w-5 animate-bounce" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-xs font-extrabold tracking-wider text-purple-300 uppercase">Subscription Renewal Alert</h4>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Your <span className="text-white font-bold">{activeReminder.title}</span> subscription ({activeReminder.currency || 'USD'} {activeReminder.amount}/mo) was last recorded on <span className="text-purple-400 font-semibold">{activeReminder.lastString}</span>. It is scheduled to renew on <span className="text-purple-400 font-semibold">{activeReminder.nextString}</span>. Would you like to log this cycle?
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 self-end md:self-auto pl-12 md:pl-0">
                <button onClick={handleAutofillRenewal} className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-purple-600/10 hover:shadow-purple-500/20 uppercase tracking-wider">
                  Yes, continue
                </button>
                <button onClick={() => setActiveReminder(null)} className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-xl text-xs font-bold transition-all border border-slate-800/80 uppercase tracking-wider">
                  Not now
                </button>
              </div>
            </div>
          )}

          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-900 pb-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-sky-400 uppercase tracking-widest"><span className="h-1.5 w-1.5 rounded-full bg-sky-400 animate-pulse" /> Live Cluster Terminal Active</div>
              <h2 className="text-2xl font-black text-white mt-1 uppercase tracking-tight">
                {activeTab === 'dashboard' ? 'Command Deck' : activeTab === 'ledger' ? 'Audit Ledger Lines' : activeTab === 'archive' ? 'Archive Bin' : 'Subscription Radar'}
              </h2>
            </div>
            
            {activeTab === 'dashboard' && (
              <div className="flex items-center bg-slate-900 border border-slate-800/60 p-1 rounded-xl w-fit self-start sm:self-auto">
                {['daily', 'weekly', 'monthly', 'yearly'].map((range) => (
                  <button key={range} onClick={() => setTimeRange(range)} className={`px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${timeRange === range ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}>{range}</button>
                ))}
              </div>
            )}
          </div>

          {/* SCREEN ROUTER */}
          {activeTab === 'dashboard' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
              <div className="lg:col-span-2 space-y-8">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  {loading ? (
                    <><SkeletonCard /><SkeletonCard /><SkeletonCard /></>
                  ) : (
                    <>
                      <div className={`border rounded-2xl p-5 shadow-xl transition-all duration-3xl ${isStressed ? 'bg-amber-950/20 border-amber-500/30 animate-pulse' : 'bg-slate-900/40 border-slate-900'}`}>
                        <div className="flex justify-between items-center text-slate-400"><span className="text-[10px] font-bold uppercase tracking-wider">{isStressed ? 'Stressed Net' : 'Safe To Spend'}</span><div className={`p-2 rounded-xl ${isStressed ? 'bg-amber-500/10 text-amber-400' : 'bg-rose-500/10 text-rose-400'}`}><ShieldCheck className="h-4 w-4" /></div></div>
                        <div className="mt-4"><div className={`text-2xl font-black tracking-tight ${simulatedNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>${simulatedNet.toLocaleString(undefined, {maximumFractionDigits:0})}</div><div className="mt-1 text-[10px] text-slate-500 font-medium">{isStressed ? 'Shock Modifiers Applied' : 'Liquidity Safe Range'}</div></div>
                      </div>
                      <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-5 shadow-xl">
                        <div className="flex justify-between items-center text-slate-400"><span className="text-[10px] font-bold uppercase tracking-wider">Projected Cost</span><div className="p-2 bg-teal-500/10 rounded-xl text-teal-400"><Leaf className="h-4 w-4" /></div></div>
                        <div className="mt-4"><div className="text-2xl font-black tracking-tight text-white">${simulatedExpenses.toLocaleString(undefined, {maximumFractionDigits:0})}</div><div className="mt-1 text-[10px] text-slate-500 font-medium">Overhead scale boundary</div></div>
                      </div>
                      <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-5 shadow-xl">
                        <div className="flex justify-between items-center text-slate-400"><span className="text-[10px] font-bold uppercase tracking-wider">Predictive Runway</span><div className="p-2 bg-amber-500/10 rounded-xl text-amber-400"><Landmark className="h-4 w-4" /></div></div>
                        <div className="mt-4"><div className="text-2xl font-black tracking-tight text-amber-400">{simulatedExpenses <= 0 ? '∞' : Math.max(0, Math.round((simulatedNet / simulatedExpenses) * 12))} <span className="text-xs font-normal text-slate-400">Months</span></div><div className="mt-1 text-[10px] text-slate-500 font-medium">Survival timeline cutoff</div></div>
                      </div>
                    </>
                  )}
                </div>

                <div className="bg-slate-900/20 border border-slate-900 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-900 pb-4 mb-6">
                    <div><h3 className="text-sm font-bold text-white tracking-tight uppercase">Cashflow Velocity Curve</h3></div>
                    <div className="flex items-center gap-2">
                      <div className="text-[10px] font-bold px-2 py-0.5 bg-slate-950 text-slate-400 border border-slate-900"><span className="h-1.5 w-1.5 bg-emerald-400 rounded-full inline-block mr-1.5" /> History</div>
                      <div className="text-[10px] font-bold px-2 py-0.5 bg-slate-950 text-sky-400 border border-slate-900"><span className="h-0.5 w-2 border-t-2 border-dashed border-sky-400 inline-block mr-1.5" /> Projection</div>
                    </div>
                  </div>
                  {loading ? (
                    <div className="w-full h-72 bg-slate-900/20 rounded-xl animate-pulse flex items-center justify-center text-xs text-slate-500">Recalculating canvas vector projections...</div>
                  ) : (
                    <div className="w-full h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={combinedChartDataset} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                          <defs><linearGradient id="velocityGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#10b981" stopOpacity={0.15} /><stop offset="100%" stopColor="#10b981" stopOpacity={0.0} /></linearGradient></defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#101726" vertical={false} />
                          <XAxis dataKey="name" stroke="#475569" fontSize={10} tickLine={false} axisLine={false} dy={10} />
                          <YAxis stroke="#475569" fontSize={10} tickLine={false} axisLine={false} dx={-5} />
                          <Tooltip contentStyle={{ backgroundColor: '#0a0e1a', borderColor: '#1e293b', borderRadius: '12px', fontSize: '11px', color: '#f8fafc' }} />
                          <Area type="monotone" dataKey="Net" stroke={simulatedNet >= 0 ? "#10b981" : "#f43f5e"} strokeWidth={2.5} dot={{ r: 2 }} fill="url(#velocityGradient)" />
                          <Area type="monotone" dataKey="ForecastNet" stroke="#38bdf8" strokeWidth={2} strokeDasharray="5 5" fillOpacity={0} dot={false} connectNulls={true} />
                          <ReferenceLine x={historicalShickedData[historicalShickedData.length - 1]?.name} stroke="#334155" strokeDasharray="3 3" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-6">
                <div className="bg-[#0a0e1a] border border-slate-900 rounded-2xl p-6 shadow-xl relative overflow-hidden">
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-400 border-b border-slate-900 pb-3 mb-5 flex items-center justify-between">
                    <span className="flex items-center gap-2"><Sliders className="h-4 w-4" /> Volatility Shocks</span>
                    {isStressed && <button onClick={() => { setIncomeShock(0); setExpenseShock(0); setEmergencyHit(0); }} className="text-[9px] px-2 py-0.5 bg-rose-500/10 text-rose-400 rounded border border-rose-500/20">Reset</button>}
                  </div>
                  <div className="space-y-5">
                    <div>
                      <div className="flex justify-between text-[11px] mb-1.5"><span className="text-slate-400 font-medium">Income Slump</span><span className="text-amber-400 font-bold">-{incomeShock}%</span></div>
                      <input type="range" min="0" max="50" value={incomeShock} onChange={(e) => setIncomeShock(Number(e.target.value))} className="w-full accent-amber-500 h-1 bg-slate-950 rounded appearance-none cursor-pointer" />
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] mb-1.5"><span className="text-slate-400 font-medium">Overhead Inflation</span><span className="text-amber-400 font-bold">+{expenseShock}%</span></div>
                      <input type="range" min="0" max="50" value={expenseShock} onChange={(e) => setExpenseShock(Number(e.target.value))} className="w-full accent-amber-500 h-1 bg-slate-950 rounded appearance-none cursor-pointer" />
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] mb-1.5"><span className="text-slate-400 font-medium">Immediate Crash Hit ($ USD)</span></div>
                      <input type="number" value={emergencyHit || ''} onChange={(e) => setEmergencyHit(Math.max(0, Number(e.target.value)))} placeholder="Flat emergency charge" className="w-full bg-slate-950 border border-slate-900 rounded-xl px-4 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500" />
                    </div>
                  </div>
                </div>

                <div className="bg-[#0a0e1a] border border-slate-900 rounded-2xl p-6 shadow-xl">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-200 border-b border-slate-900 pb-3 mb-4 flex items-center gap-2"><PlusCircle className="h-4 w-4 text-sky-400" /> Log Ledger Transaction</div>
                  <form onSubmit={handleFormSubmit} className="space-y-4 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-400 mb-1.5 uppercase">Label Details</label>
                      <input type="text" name="title" value={formData.title} onChange={handleFormChange} placeholder="e.g., Prime Member, Monthly Dividend" className="w-full bg-slate-950 border border-slate-900 rounded-xl px-4 py-2.5 text-slate-100 focus:outline-none focus:border-sky-500" />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-400 mb-1.5 uppercase">Amount</label>
                      <input type="number" name="amount" value={formData.amount} onChange={handleFormChange} placeholder="0.00" step="any" className="w-full bg-slate-950 border border-slate-900 rounded-xl px-4 py-2.5 text-slate-100 focus:outline-none focus:border-sky-500" />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-400 mb-1.5 uppercase">Transaction Currency</label>
                      <select name="currency" value={formData.currency} onChange={handleFormChange} className="w-full bg-slate-950 border border-slate-900 rounded-xl px-4 py-2.5 text-slate-300 focus:outline-none focus:border-sky-500">
                        <option value="USD">USD ($) - US Dollar</option>
                        <option value="EUR">EUR (€) - Euro</option>
                        <option value="GBP">GBP (£) - British Pound</option>
                        <option value="CAD">CAD ($) - Canadian Dollar</option>
                        <option value="JPY">JPY (¥) - Japanese Yen</option>
                        <option value="INR">INR (₹) - Indian Rupee</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <button type="button" onClick={() => setFormData({...formData, type: 'expense'})} className={`py-2 rounded-xl font-bold border transition-all ${formData.type === 'expense' ? 'bg-rose-500/10 border-rose-500 text-rose-400' : 'bg-slate-950 border-slate-900 text-slate-400'}`}>Expense (-)</button>
                      <button type="button" onClick={() => setFormData({...formData, type: 'income'})} className={`py-2 rounded-xl font-bold border transition-all ${formData.type === 'income' ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400' : 'bg-slate-950 border-slate-900 text-slate-400'}`}>Income (+)</button>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-400 mb-1.5 uppercase">Allocation Bucket</label>
                      <select name="category" value={formData.category} onChange={handleFormChange} className="w-full bg-slate-950 border border-slate-900 rounded-xl px-4 py-2.5 text-slate-300 focus:outline-none">
                        <option value="Tech & Subscriptions">Tech & Subscriptions</option>
                        <option value="Food & Dining">Food & Dining</option>
                        <option value="Salary & Wages">Salary Wages</option>
                        <option value="Housing & Utilities">Housing & Utilities</option>
                        <option value="Leisure & Travel">Leisure & Travel</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-400 mb-1.5 uppercase">Timestamp Date</label>
                      <input type="date" name="date" value={formData.date} onChange={handleFormChange} className="w-full bg-slate-950 border border-slate-900 rounded-xl px-4 py-2.5 text-slate-300" />
                    </div>
                    <button type="submit" className="w-full bg-sky-600 hover:bg-sky-500 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 uppercase tracking-wider transition-all">Commit Node <ArrowUpRight className="h-4 w-4" /></button>
                  </form>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'ledger' && (
            <div className="bg-[#0a0e1a] border border-slate-900 rounded-2xl p-6 shadow-2xl">
              <div className="border-b border-slate-900 pb-4 mb-5 flex items-center gap-2"><div className="p-2 bg-sky-500/10 rounded-xl text-sky-400"><ListOrdered className="h-4 w-4" /></div><div><h3 className="text-sm font-bold text-white uppercase tracking-tight">Granular Audit Records</h3><p className="text-xs text-slate-500">Complete cryptographically ordered raw multi-tenant historical stream logs.</p></div></div>
              {transactions.length === 0 ? (
                <div className="text-center py-12 text-xs text-slate-500 border border-dashed border-slate-900 rounded-xl">No structural accounts recorded. Please log transactions.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead><tr className="border-b border-slate-900 text-slate-500 uppercase tracking-wider font-bold opacity-80"><th className="pb-3 pl-2">Line Detail</th><th className="pb-3">Bucket Category</th><th className="pb-3">Posting Date</th><th className="pb-3 text-right">Flow Matrix</th><th className="pb-3 text-center">Flush</th></tr></thead>
                    <tbody className="divide-y divide-slate-900/50">
                      {transactions.map((t) => (
                        <tr key={t._id} className="hover:bg-slate-950/40 group transition-all">
                          <td className="py-4 pl-2 font-bold text-slate-200">{t.title}</td>
                          <td className="py-4"><span className="bg-slate-950 px-2.5 py-1 border border-slate-900 rounded-lg text-slate-400">{t.category}</span></td>
                          <td className="py-4 text-slate-500 font-medium">{new Date(t.date).toLocaleDateString()}</td>
                          <td className={`py-4 text-right font-black text-sm ${t.type === 'income' ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {t.type === 'income' ? '+' : '-'} {t.currency || 'USD'} {t.amount.toLocaleString()}
                          </td>
                          <td className="py-4 text-center"><button onClick={() => handleDeleteTransaction(t._id)} className="p-1.5 text-slate-600 hover:text-rose-400 opacity-40 group-hover:opacity-100 transition-all"><Trash2 className="h-3.5 w-3.5" /></button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* FIXED RENDERING MATRIX: ARCHIVE VAULT WITH ACTION ROUTING BUILT OUT */}
          {activeTab === 'archive' && (
            <div className="bg-[#0a0e1a] border border-slate-900 rounded-2xl p-6 shadow-2xl animate-in fade-in duration-3xl space-y-6">
              <div className="border-b border-slate-900 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-rose-500/10 rounded-xl text-rose-400">
                    <Trash2 className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white uppercase tracking-tight">System Trash Vault</h3>
                    <p className="text-xs text-slate-500">Soft-deleted transactional parameters cached here to avoid algorithmic historical skewing.</p>
                  </div>
                </div>

                {/* FIXED: MASTER PURGE ENTIRE VAULT UI BUTTON COMPONENT */}
                {archivedTransactions.length > 0 && (
                  <button 
                    onClick={handlePurgeAllArchived}
                    className="px-4 py-2 bg-rose-600/10 hover:bg-rose-600 text-rose-400 hover:text-white rounded-xl text-xs font-bold uppercase tracking-wider border border-rose-500/20 hover:border-transparent transition-all shadow-md flex items-center gap-2 self-start sm:self-auto"
                  >
                    <Skull className="h-4 w-4" /> Purge Entire Vault
                  </button>
                )}
              </div>
              
              {archivedTransactions.length === 0 ? (
                <div className="text-center py-12 text-xs text-slate-500 border border-dashed border-slate-900 rounded-xl">
                  Vault empty. No archived transactions detected.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-900 text-slate-500 uppercase tracking-wider font-bold opacity-80">
                        <th className="pb-3 pl-2">Line Detail</th>
                        <th className="pb-3">Bucket Category</th>
                        <th className="pb-3 text-right">Flow Matrix</th>
                        <th className="pb-3 text-center">Vault Action Routing</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900/50">
                      {archivedTransactions.map((t) => (
                        <tr key={t._id} className="hover:bg-slate-950/40 group transition-all">
                          <td className="py-4 pl-2 font-bold text-slate-400 line-through">{t.title}</td>
                          <td className="py-4">
                            <span className="bg-slate-950 px-2.5 py-1 border border-slate-900 rounded-lg text-slate-600">{t.category}</span>
                          </td>
                          <td className="py-4 text-right font-semibold text-slate-500 text-sm">
                            {t.type === 'income' ? '+' : '-'} {t.currency || 'USD'} {t.amount.toLocaleString()}
                          </td>
                          {/* FIXED: ADDED RESTORE AND PERMANENT SINGLE PURGE BUTTON SELECTIONS */}
                          <td className="py-4 flex items-center justify-center gap-2">
                            <button 
                              onClick={() => handleRestoreTransaction(t._id)} 
                              className="px-3 py-1.5 bg-sky-600/10 border border-sky-500/20 text-sky-400 font-bold rounded-lg text-[10px] uppercase tracking-wider hover:bg-sky-600 hover:text-white transition-all"
                            >
                              Restore
                            </button>
                            <button 
                              onClick={() => handlePermanentPurgeTransaction(t._id)} 
                              className="px-3 py-1.5 bg-rose-500/10 border border-rose-500/20 text-rose-400 font-bold rounded-lg text-[10px] uppercase tracking-wider hover:bg-rose-600 hover:text-white transition-all flex items-center gap-1"
                            >
                              <Skull className="h-3 w-3" /> Purge
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'radar' && (
            <div className="bg-[#0a0e1a] border border-slate-900 rounded-2xl p-6 shadow-2xl">
              <div className="border-b border-slate-900 pb-4 mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-2"><div className="p-2 bg-purple-500/10 rounded-xl text-purple-400"><EyeOff className="h-4 w-4" /></div><div><h3 className="text-sm font-bold text-white uppercase tracking-tight">Active Recurring Leaks</h3><p className="text-xs text-slate-500">Interval scanner evaluating database logs for hidden structural bills.</p></div></div>
                {subscriptions.length > 0 && <div className="text-xs font-black text-purple-400 bg-purple-500/10 border border-purple-500/20 px-3 py-1.5 rounded-xl">Total Burden Burn: ${subscriptionTotalBurn.toLocaleString()}/mo</div>}
              </div>
              {subscriptions.length === 0 ? (
                <div className="text-center py-12 text-xs text-slate-500 border border-dashed border-slate-900 rounded-xl px-4 max-w-md mx-auto">No recurring loops identified. To trigger the engine, commit multiple duplicate transaction titles spaced roughly 30 days apart.</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {subscriptions.map((sub, i) => (
                    <div key={i} className="bg-slate-950/60 border border-slate-900 rounded-xl p-5 flex items-center justify-between shadow-md">
                      <div className="space-y-1.5">
                        <div className="text-xs font-bold text-slate-200 uppercase tracking-tight">{sub.title}</div>
                        <div className="flex items-center gap-2 text-[10px] text-slate-500"><span className="bg-slate-900 text-slate-400 px-2 py-0.5 border border-slate-900 rounded">{sub.category}</span><span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {sub.frequency} Loop</span></div>
                      </div>
                      <div className="text-right">
                        <div className="text-base font-black text-purple-400">{sub.currency || 'USD'} {sub.amount}</div>
                        <div className="text-[9px] text-slate-600 font-bold">Captured x{sub.totalOccurrences} times</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>
      </main>
    </div>
  );
}