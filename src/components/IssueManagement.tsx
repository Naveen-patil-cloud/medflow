import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Issue, IssueHistoryEntry } from '../types';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, CheckCircle, Clock, MessageSquare, Plus, Search, Filter, X, ChevronRight, ArrowUpRight } from 'lucide-react';
import { toast } from 'react-hot-toast';

const getRelativeTime = (dateStr: string) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
};

const CATEGORIES = [
  { value: 'technical', label: 'Technical', color: 'bg-blue-100 text-blue-700' },
  { value: 'billing', label: 'Billing', color: 'bg-emerald-100 text-emerald-700' },
  { value: 'appointment', label: 'Appointment', color: 'bg-violet-100 text-violet-700' },
  { value: 'complaint', label: 'Complaint', color: 'bg-rose-100 text-rose-700' },
  { value: 'other', label: 'Other', color: 'bg-slate-100 text-slate-700' },
];

const PRIORITIES = [
  { value: 'low', label: 'Low', color: 'bg-slate-100 text-slate-600' },
  { value: 'medium', label: 'Medium', color: 'bg-amber-100 text-amber-700' },
  { value: 'high', label: 'High', color: 'bg-orange-100 text-orange-700' },
  { value: 'critical', label: 'Critical', color: 'bg-rose-100 text-rose-700' },
];

const STATUSES = [
  { value: 'open', label: 'Open', color: 'bg-blue-100 text-blue-700', icon: AlertTriangle },
  { value: 'in_progress', label: 'In Progress', color: 'bg-amber-100 text-amber-700', icon: Clock },
  { value: 'resolved', label: 'Resolved', color: 'bg-teal-100 text-teal-700', icon: CheckCircle },
  { value: 'closed', label: 'Closed', color: 'bg-slate-100 text-slate-600', icon: CheckCircle },
];

const IssueManagement = () => {
  const { profile } = useAuth();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [resolutionNote, setResolutionNote] = useState('');

  const [newIssue, setNewIssue] = useState({
    title: '',
    description: '',
    category: 'technical' as Issue['category'],
    priority: 'medium' as Issue['priority'],
  });

  useEffect(() => {
    const fetchIssues = async () => {
      const { data } = await supabase.from('issues').select('*').order('createdAt', { ascending: false });
      if (data) setIssues(data as Issue[]);
      setLoading(false);
    };
    fetchIssues();

    const channel = supabase.channel('issues-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'issues' }, () => {
        supabase.from('issues').select('*').order('createdAt', { ascending: false }).then(({ data }) => {
          if (data) setIssues(data as Issue[]);
        });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const handleCreateIssue = async () => {
    if (!newIssue.title.trim() || !newIssue.description.trim() || !profile) return;

    try {
      const issue: Omit<Issue, 'id'> = {
        ...newIssue,
        reportedBy: profile.uid,
        reporterName: profile.displayName,
        reporterRole: profile.role,
        status: 'open',
        history: [{
          action: 'Issue created',
          by: profile.displayName,
          timestamp: new Date().toISOString(),
        }],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await supabase.from('issues').insert(issue);
      toast.success('Issue created successfully!');
      setShowCreateForm(false);
      setNewIssue({ title: '', description: '', category: 'technical', priority: 'medium' });
    } catch (error) {
      console.error(error);
      toast.error('Failed to create issue');
    }
  };

  const updateIssueStatus = async (issue: Issue, newStatus: Issue['status'], note?: string) => {
    if (!issue.id || !profile) return;
    try {
      const historyEntry: IssueHistoryEntry = {
        action: `Status changed to ${newStatus.replace('_', ' ')}`,
        by: profile.displayName,
        timestamp: new Date().toISOString(),
        note: note || undefined,
      };

      await supabase.from('issues').update({
        status: newStatus,
        resolution: newStatus === 'resolved' ? (note || '') : (issue.resolution || ''),
        history: [...(issue.history || []), historyEntry],
        updatedAt: new Date().toISOString(),
      }).eq('id', issue.id);
      toast.success(`Issue ${newStatus.replace('_', ' ')}!`);
      setResolutionNote('');
      setSelectedIssue(null);
    } catch (error) {
      console.error(error);
      toast.error('Failed to update issue');
    }
  };

  const filteredIssues = issues.filter(issue => {
    if (filterStatus !== 'all' && issue.status !== filterStatus) return false;
    if (filterPriority !== 'all' && issue.priority !== filterPriority) return false;
    if (searchQuery && !issue.title.toLowerCase().includes(searchQuery.toLowerCase()) && !issue.description.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const getStatusConfig = (status: string) => STATUSES.find(s => s.value === status) || STATUSES[0];
  const getCategoryConfig = (category: string) => CATEGORIES.find(c => c.value === category) || CATEGORIES[4];
  const getPriorityConfig = (priority: string) => PRIORITIES.find(p => p.value === priority) || PRIORITIES[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h3 className="text-2xl font-bold text-slate-900">Issue Management</h3>
          <p className="text-slate-500">Track and resolve user issues and complaints.</p>
        </div>
        <button
          onClick={() => setShowCreateForm(true)}
          className="px-6 py-3 bg-teal-600 text-white rounded-2xl font-bold hover:bg-teal-700 transition-all flex items-center gap-2 shadow-lg shadow-teal-200"
        >
          <Plus className="w-5 h-5" />
          New Issue
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Open', count: issues.filter(i => i.status === 'open').length, color: 'bg-blue-50 text-blue-600 border-blue-100' },
          { label: 'In Progress', count: issues.filter(i => i.status === 'in_progress').length, color: 'bg-amber-50 text-amber-600 border-amber-100' },
          { label: 'Resolved', count: issues.filter(i => i.status === 'resolved').length, color: 'bg-teal-50 text-teal-600 border-teal-100' },
          { label: 'Critical', count: issues.filter(i => i.priority === 'critical' && i.status !== 'closed').length, color: 'bg-rose-50 text-rose-600 border-rose-100' },
        ].map((stat, i) => (
          <div key={i} className={`p-4 rounded-2xl border ${stat.color}`}>
            <p className="text-2xl font-black">{stat.count}</p>
            <p className="text-xs font-bold uppercase tracking-wider opacity-80">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search issues..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-2xl text-sm outline-none focus:border-teal-500 transition-all"
          />
        </div>
        <select
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value)}
          className="px-4 py-2.5 bg-white border border-slate-200 rounded-2xl text-sm font-bold text-slate-600 outline-none focus:border-teal-500"
        >
          <option value="all">All Status</option>
          {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select
          value={filterPriority}
          onChange={e => setFilterPriority(e.target.value)}
          className="px-4 py-2.5 bg-white border border-slate-200 rounded-2xl text-sm font-bold text-slate-600 outline-none focus:border-teal-500"
        >
          <option value="all">All Priority</option>
          {PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
        </select>
      </div>

      {/* Issues List */}
      <div className="space-y-3">
        {filteredIssues.length > 0 ? filteredIssues.map((issue) => {
          const statusConf = getStatusConfig(issue.status);
          const catConf = getCategoryConfig(issue.category);
          const priConf = getPriorityConfig(issue.priority);
          const StatusIcon = statusConf.icon;

          return (
            <motion.div
              key={issue.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-lg hover:border-teal-100 transition-all cursor-pointer group"
              onClick={() => setSelectedIssue(issue)}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${statusConf.color}`}>
                      {statusConf.label}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${priConf.color}`}>
                      {priConf.label}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${catConf.color}`}>
                      {catConf.label}
                    </span>
                  </div>
                  <h4 className="font-bold text-slate-900 text-lg truncate">{issue.title}</h4>
                  <p className="text-sm text-slate-500 mt-1 line-clamp-2">{issue.description}</p>
                  <div className="flex items-center gap-4 mt-3 text-xs text-slate-400">
                    <span>By: <strong className="text-slate-600">{issue.reporterName}</strong></span>
                    <span>{getRelativeTime(issue.createdAt)}</span>
                    <span className="flex items-center gap-1">
                      <MessageSquare className="w-3 h-3" />
                      {issue.history?.length || 0} updates
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-teal-500 transition-colors flex-shrink-0 mt-2" />
              </div>
            </motion.div>
          );
        }) : (
          <div className="p-16 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200 text-center">
            <AlertTriangle className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500 font-bold text-lg">No issues found</p>
            <p className="text-slate-400 text-sm mt-1">All clear! No issues match your filters.</p>
          </div>
        )}
      </div>

      {/* Create Issue Modal */}
      <AnimatePresence>
        {showCreateForm && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-[2rem] max-w-lg w-full p-8 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold text-slate-900">Create New Issue</h3>
                <button onClick={() => setShowCreateForm(false)} className="p-2 hover:bg-slate-100 rounded-xl">
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-500">Issue Title</label>
                  <input type="text" value={newIssue.title}
                    onChange={e => setNewIssue({ ...newIssue, title: e.target.value })}
                    placeholder="Brief description of the issue"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-500">Description</label>
                  <textarea value={newIssue.description}
                    onChange={e => setNewIssue({ ...newIssue, description: e.target.value })}
                    placeholder="Detailed description of the issue..."
                    rows={4}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 resize-none" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-500">Category</label>
                    <select value={newIssue.category}
                      onChange={e => setNewIssue({ ...newIssue, category: e.target.value as any })}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500">
                      {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-500">Priority</label>
                    <select value={newIssue.priority}
                      onChange={e => setNewIssue({ ...newIssue, priority: e.target.value as any })}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500">
                      {PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                    </select>
                  </div>
                </div>
                <button onClick={handleCreateIssue}
                  disabled={!newIssue.title.trim() || !newIssue.description.trim()}
                  className="w-full py-4 bg-teal-600 text-white rounded-2xl font-bold hover:bg-teal-700 transition-all shadow-lg shadow-teal-200 disabled:opacity-50 mt-2">
                  Submit Issue
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Issue Detail Modal */}
      <AnimatePresence>
        {selectedIssue && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setSelectedIssue(null)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-[2rem] max-w-2xl w-full max-h-[85vh] overflow-y-auto p-8 shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-start justify-between mb-6">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${getStatusConfig(selectedIssue.status).color}`}>
                      {getStatusConfig(selectedIssue.status).label}
                    </span>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${getPriorityConfig(selectedIssue.priority).color}`}>
                      {getPriorityConfig(selectedIssue.priority).label}
                    </span>
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900">{selectedIssue.title}</h3>
                </div>
                <button onClick={() => setSelectedIssue(null)} className="p-2 hover:bg-slate-100 rounded-xl">
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl mb-6">
                <p className="text-sm text-slate-700 leading-relaxed">{selectedIssue.description}</p>
                <div className="flex items-center gap-4 mt-4 text-xs text-slate-400">
                  <span>Reported by: <strong className="text-slate-600">{selectedIssue.reporterName}</strong> ({selectedIssue.reporterRole})</span>
                  <span>{getRelativeTime(selectedIssue.createdAt)}</span>
                </div>
              </div>

              {/* Resolution */}
              {selectedIssue.resolution && (
                <div className="p-4 bg-teal-50 rounded-2xl mb-6 border border-teal-100">
                  <p className="text-xs font-bold text-teal-600 uppercase tracking-wider mb-1">Resolution</p>
                  <p className="text-sm text-teal-900">{selectedIssue.resolution}</p>
                </div>
              )}

              {/* History Timeline */}
              <div className="mb-6">
                <h4 className="font-bold text-slate-900 mb-4">Activity History</h4>
                <div className="space-y-4 pl-4 border-l-2 border-slate-100">
                  {(selectedIssue.history || []).map((entry, i) => (
                    <div key={i} className="relative pl-6">
                      <div className="absolute -left-[1.3rem] top-1 w-3 h-3 bg-teal-500 rounded-full border-2 border-white" />
                      <p className="text-sm font-bold text-slate-900">{entry.action}</p>
                      <p className="text-xs text-slate-400 mt-1">By {entry.by} • {getRelativeTime(entry.timestamp)}</p>
                      {entry.note && <p className="text-sm text-slate-600 mt-1 italic">"{entry.note}"</p>}
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              {selectedIssue.status !== 'closed' && (
                <div className="space-y-4 pt-4 border-t border-slate-100">
                  {selectedIssue.status !== 'resolved' && (
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-500">Resolution Note</label>
                      <textarea
                        value={resolutionNote}
                        onChange={e => setResolutionNote(e.target.value)}
                        placeholder="Add notes about the resolution..."
                        rows={2}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 resize-none"
                      />
                    </div>
                  )}
                  <div className="flex gap-3 flex-wrap">
                    {selectedIssue.status === 'open' && (
                      <button onClick={() => updateIssueStatus(selectedIssue, 'in_progress', resolutionNote)}
                        className="flex-1 py-3 bg-amber-500 text-white rounded-2xl font-bold hover:bg-amber-600 transition-all">
                        Mark In Progress
                      </button>
                    )}
                    {(selectedIssue.status === 'open' || selectedIssue.status === 'in_progress') && (
                      <button onClick={() => updateIssueStatus(selectedIssue, 'resolved', resolutionNote)}
                        className="flex-1 py-3 bg-teal-600 text-white rounded-2xl font-bold hover:bg-teal-700 transition-all">
                        Resolve Issue
                      </button>
                    )}
                    {selectedIssue.status === 'resolved' && (
                      <button onClick={() => updateIssueStatus(selectedIssue, 'closed')}
                        className="flex-1 py-3 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all">
                        Close Issue
                      </button>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default IssueManagement;
