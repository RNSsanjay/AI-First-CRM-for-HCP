import React, { useState, useEffect } from 'react';
import { User, Activity, Clock, Award, ChevronDown, ChevronUp, Pencil, Trash2, Check, X, UserPlus, AlertCircle } from 'lucide-react';
import axios from 'axios';

interface HCPProfilePanelProps {
  sidebarWidth?: number;
}

interface HCPData {
  id: number;
  name: string;
  specialty: string;
  engagement_score: number;
  last_visit: string | null;
}

const HCPProfilePanel: React.FC<HCPProfilePanelProps> = ({ sidebarWidth = 450 }) => {
  const [statsExpanded, setStatsExpanded] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [hcp, setHcp] = useState<HCPData | null>(null);
  const [loading, setLoading] = useState(true);
  const [editName, setEditName] = useState('');
  const [editSpecialty, setEditSpecialty] = useState('');
  const isNarrow = sidebarWidth < 480;

  const fetchHcp = async () => {
    setLoading(true);
    try {
      const res = await axios.get('http://localhost:8000/hcp/1');
      setHcp(res.data);
    } catch {
      setHcp(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchHcp(); }, []);

  const handleSave = async () => {
    if (!hcp) return;
    try {
      const res = await axios.put(`http://localhost:8000/hcp/${hcp.id}`, { name: editName, specialty: editSpecialty });
      setHcp(res.data);
      setIsEditing(false);
    } catch { alert('Failed to update.'); }
  };

  const handleDelete = async () => {
    if (!hcp || !window.confirm('Are you sure you want to delete this HCP profile?')) return;
    try {
      await axios.delete(`http://localhost:8000/hcp/${hcp.id}`);
      setHcp(null);
    } catch { alert('Failed to delete.'); }
  };

  const startEdit = () => { if (!hcp) return; setEditName(hcp.name); setEditSpecialty(hcp.specialty); setIsEditing(true); };

  const getLastVisitText = () => {
    if (!hcp?.last_visit) return { value: '—', unit: '' };
    const diff = Math.floor((Date.now() - new Date(hcp.last_visit).getTime()) / (1000 * 60 * 60 * 24 * 7));
    return { value: String(diff || '<1'), unit: 'wks' };
  };

  if (loading) {
    return (
      <div className="relative pt-6">
        <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100 flex items-center justify-center">
          <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
          <span className="ml-3 text-sm text-slate-400">Loading profile...</span>
        </div>
      </div>
    );
  }

  if (!hcp) {
    return (
      <div className="relative pt-6">
        <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100 text-center space-y-4">
          <div className="mx-auto w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center">
            <AlertCircle size={24} className="text-slate-400" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-700">No HCP Found</h2>
            <p className="text-sm text-slate-400 mt-1">There are no healthcare professionals in the system yet.</p>
          </div>
          <button
            onClick={async () => {
              try {
                await axios.post('http://localhost:8000/hcp', { name: 'New Doctor', specialty: 'General', engagement_score: 0 });
                fetchHcp();
              } catch { alert('Failed to create HCP.'); }
            }}
            className="inline-flex items-center px-4 py-2 bg-primary text-white text-sm font-semibold rounded-lg hover:bg-primaryHover transition-colors shadow-sm"
          >
            <UserPlus size={16} className="mr-2" /> Add HCP
          </button>
        </div>
      </div>
    );
  }

  const lastVisit = getLastVisitText();

  return (
    <div className="relative pt-6">
      <div className="absolute inset-0 top-10 bg-gradient-to-r from-primary/5 to-slate-100 rounded-2xl transform -skew-y-1 z-0 shadow-[inset_0_1px_4px_rgba(0,0,0,0.05)]"></div>
      <div className="relative z-10 bg-white rounded-2xl p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 backdrop-blur-xl transition-all duration-300">
        
        {/* Action Buttons */}
        <div className="absolute top-3 right-3 flex items-center space-x-1 z-20">
          {isEditing ? (
            <>
              <button onClick={handleSave} className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-colors" title="Save"><Check size={14} /></button>
              <button onClick={() => setIsEditing(false)} className="p-1.5 rounded-lg bg-slate-50 text-slate-400 hover:bg-slate-100 transition-colors" title="Cancel"><X size={14} /></button>
            </>
          ) : (
            <>
              <button onClick={startEdit} className="p-1.5 rounded-lg bg-slate-50 text-slate-400 hover:text-primary hover:bg-primary/10 transition-colors" title="Edit"><Pencil size={14} /></button>
              <button onClick={handleDelete} className="p-1.5 rounded-lg bg-slate-50 text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors" title="Delete"><Trash2 size={14} /></button>
            </>
          )}
        </div>

        <div className={`flex ${isNarrow ? 'flex-col' : 'flex-row items-center justify-between'} gap-4`}>
          <div className="flex items-center space-x-4 min-w-0">
            <div className="relative shrink-0">
              <div className="h-16 w-16 rounded-full bg-gradient-to-tr from-primary to-sky-300 p-0.5 shadow-md">
                <div className="h-full w-full bg-white rounded-full flex items-center justify-center text-slate-700"><User size={24} /></div>
              </div>
              <div className="absolute -bottom-1 -right-1 bg-emerald-100 text-emerald-600 p-1 rounded-full border-2 border-white shadow-sm"><Award size={12} /></div>
            </div>
            <div className="min-w-0 flex-1">
              {isEditing ? (
                <div className="space-y-2">
                  <input value={editName} onChange={e => setEditName(e.target.value)} className="text-lg font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-primary/20 w-full" />
                  <input value={editSpecialty} onChange={e => setEditSpecialty(e.target.value)} className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-primary/20 w-full" />
                </div>
              ) : (
                <>
                  <h1 className="text-xl font-bold text-slate-900 tracking-tight leading-tight truncate">{hcp.name}</h1>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-800 mt-1.5">
                    <Activity size={10} className="mr-1 text-primary" /> {hcp.specialty}
                  </span>
                </>
              )}
            </div>
          </div>

          {isNarrow ? (
            <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 mt-1 w-full">
              <div className="flex flex-col items-center justify-center p-2.5 bg-slate-50/50 rounded-xl border border-slate-100">
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1 flex items-center"><Clock size={10} className="mr-1" /> Last Visit</p>
                <div className="flex items-baseline space-x-1">
                  <span className="text-lg font-black text-slate-800 tracking-tighter">{lastVisit.value}</span>
                  <span className="text-[9px] font-bold text-slate-500 uppercase">{lastVisit.unit}</span>
                </div>
              </div>
              <div className="flex flex-col items-center justify-center p-2.5 bg-slate-50/50 rounded-xl border border-slate-100">
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">Engagement</p>
                <div className="flex items-center space-x-2">
                  <span className="text-lg font-black text-primary tracking-tighter">{Math.round(hcp.engagement_score)}%</span>
                  <div className="relative w-5 h-5 shrink-0">
                    <svg className="w-5 h-5 transform -rotate-90">
                      <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="2" fill="transparent" className="text-slate-200" />
                      <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="2" fill="transparent" strokeDasharray="50.24" strokeDashoffset={50.24 - (50.24 * hcp.engagement_score / 100)} className="text-primary" strokeLinecap="round" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-row items-center justify-between space-x-8">
              <div className="flex flex-col items-end">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5 flex items-center"><Clock size={10} className="mr-1" /> Last Visit</p>
                <div className="flex items-baseline space-x-1">
                  <span className="text-xl font-black text-slate-800 tracking-tighter">{lastVisit.value}</span>
                  <span className="text-xs font-medium text-slate-500">{lastVisit.unit}</span>
                </div>
              </div>
              <div className="h-8 w-px bg-slate-200 shrink-0"></div>
              <div className={`flex items-center space-x-3`}>
                <div className={`flex flex-col items-end`}>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Engagement</p>
                  <span className="text-xl font-black text-primary tracking-tighter">{Math.round(hcp.engagement_score)}%</span>
                </div>
                <div className="relative w-10 h-10 shrink-0">
                  <svg className="w-10 h-10 transform -rotate-90">
                    <circle cx="20" cy="20" r="16" stroke="currentColor" strokeWidth="3" fill="transparent" className="text-slate-100" />
                    <circle cx="20" cy="20" r="16" stroke="currentColor" strokeWidth="3" fill="transparent" strokeDasharray="100" strokeDashoffset={100 - hcp.engagement_score} className="text-primary drop-shadow-[0_2px_4px_rgba(14,165,233,0.3)]" strokeLinecap="round" />
                  </svg>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HCPProfilePanel;
