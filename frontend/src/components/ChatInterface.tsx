import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { RootState } from '../store/store';
import { addChatMessage, setAIParsedData, updateFormData } from '../store/interactionSlice';
import { Send, Bot, User, Sparkles, Mic, MicOff, Volume2, VolumeX, ArrowDownToLine, Check } from 'lucide-react';
import axios from 'axios';
import AICharacter, { type CharacterDef } from './AICharacter';

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

const CHARACTERS: CharacterDef[] = [
  { id: 'sarah', name: 'Dr. Sarah', type: 'video', url: 'https://assets.mixkit.co/videos/preview/mixkit-young-woman-talking-on-video-call-42352-large.mp4', poster: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=300&q=80', ringColor: 'border-sky-400', voicePref: 'female' },
  { id: 'marcus', name: 'Dr. Marcus', type: 'video', url: 'https://assets.mixkit.co/videos/preview/mixkit-man-in-front-of-a-white-board-talking-to-camera-42517-large.mp4', poster: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=300&q=80', ringColor: 'border-emerald-400', voicePref: 'male' },
  { id: 'nova', name: 'Nova AI', type: 'svg', ringColor: 'border-indigo-500', voicePref: 'robotic' }
];

const FIELD_LABELS: Record<string, string> = {
  interaction_type: 'Type', products: 'Products', notes: 'Notes',
  sentiment: 'Sentiment', follow_up: 'Follow-Up', next_action_date: 'Next Action Date'
};

const ParsedDataCard: React.FC<{ data: Record<string, any> }> = ({ data }) => {
  const dispatch = useDispatch();
  const [insertedFields, setInsertedFields] = useState<Set<string>>(new Set());
  const handleInsertField = (key: string, value: any) => { dispatch(updateFormData({ [key]: value })); setInsertedFields(prev => new Set(prev).add(key)); };
  const handleInsertAll = () => { dispatch(updateFormData(data)); setInsertedFields(new Set(Object.keys(data))); };
  const allInserted = Object.keys(data).every(k => insertedFields.has(k));

  return (
    <div className="mt-3 bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Extracted Data</span>
        <button onClick={handleInsertAll} disabled={allInserted} className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg flex items-center transition-colors ${allInserted ? 'bg-emerald-50 text-emerald-500 cursor-default' : 'bg-primary/10 text-primary hover:bg-primary/20'}`}>
          {allInserted ? <><Check size={10} className="mr-1" /> All Inserted</> : <><ArrowDownToLine size={10} className="mr-1" /> Insert All</>}
        </button>
      </div>
      {Object.entries(data).map(([key, value]) => {
        if (value === null || value === undefined) return null;
        const isInserted = insertedFields.has(key);
        const displayValue = Array.isArray(value) ? value.join(', ') : typeof value === 'boolean' ? (value ? 'Yes' : 'No') : String(value);
        return (
          <div key={key} className="flex items-center justify-between bg-white rounded-lg px-3 py-2 border border-slate-100">
            <div className="flex-1 min-w-0">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{FIELD_LABELS[key] || key}</span>
              <span className="text-sm font-medium text-slate-800 truncate block">{displayValue}</span>
            </div>
            <button onClick={() => handleInsertField(key, value)} disabled={isInserted} className={`ml-3 shrink-0 p-1.5 rounded-lg transition-all ${isInserted ? 'bg-emerald-50 text-emerald-500' : 'bg-primary/10 text-primary hover:bg-primary/20'}`} title={isInserted ? 'Inserted' : 'Insert into form'}>
              {isInserted ? <Check size={14} /> : <ArrowDownToLine size={14} />}
            </button>
          </div>
        );
      })}
    </div>
  );
};

const ChatInterface = () => {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [charIndex, setCharIndex] = useState(0);
  const [parsedDataMap, setParsedDataMap] = useState<Record<number, Record<string, any>>>({});
  const currentChar = CHARACTERS[charIndex];
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const dispatch = useDispatch();
  const { chatMessages, formData } = useSelector((state: RootState) => state.interaction);

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  useEffect(() => { scrollToBottom(); }, [chatMessages]);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.onresult = (event: any) => {
        let ft = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) { if (event.results[i].isFinal) ft += event.results[i][0].transcript; }
        if (ft) setInput(prev => prev + (prev ? ' ' : '') + ft);
      };
      recognition.onerror = () => setIsRecording(false);
      recognition.onend = () => setIsRecording(false);
      recognitionRef.current = recognition;
    }
    return () => { recognitionRef.current?.stop(); window.speechSynthesis.cancel(); };
  }, []);

  const toggleRecording = () => {
    if (isRecording) { recognitionRef.current?.stop(); setIsRecording(false); }
    else { setInput(''); recognitionRef.current?.start(); setIsRecording(true); }
  };

  const speakText = useCallback((text: string) => {
    if (!voiceEnabled || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    if (currentChar.voicePref === 'female') { u.voice = voices.find(v => v.name.toLowerCase().includes('zira') || v.name.toLowerCase().includes('female')) || voices[0]; u.rate = 1.0; u.pitch = 1.2; }
    else if (currentChar.voicePref === 'robotic') { u.voice = voices.find(v => v.name.toLowerCase().includes('david') || v.name.toLowerCase().includes('male')) || voices[0]; u.rate = 0.8; u.pitch = 0.4; }
    else { u.voice = voices.find(v => v.name.toLowerCase().includes('david') || v.name.toLowerCase().includes('male')) || voices[0]; u.rate = 1.0; u.pitch = 0.9; }
    u.onstart = () => setIsSpeaking(true); u.onend = () => setIsSpeaking(false); u.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(u);
  }, [voiceEnabled, currentChar]);

  useEffect(() => { if ('speechSynthesis' in window) { window.speechSynthesis.onvoiceschanged = () => {}; } }, []);
  const toggleVoice = () => { if (voiceEnabled) { window.speechSynthesis.cancel(); setIsSpeaking(false); } setVoiceEnabled(!voiceEnabled); };
  const handleSwapChar = () => setCharIndex(prev => (prev + 1) % CHARACTERS.length);

  const handleSend = async () => {
    if (!input.trim()) return;
    if (isRecording) { recognitionRef.current?.stop(); setIsRecording(false); }
    const userMessage = input;
    dispatch(addChatMessage({ role: 'user', content: userMessage }));
    setInput(''); setIsLoading(true);
    try {
      const response = await axios.post('http://localhost:8000/ai/chat', { hcp_id: formData.hcp_id, message: userMessage, current_form_data: formData });
      if (response.data.messages?.length > 0) {
        const aiMsg = response.data.messages[response.data.messages.length - 1];
        dispatch(addChatMessage({ role: 'ai', content: aiMsg.content }));
        speakText(aiMsg.content);
        if (response.data.parsed_data && Object.keys(response.data.parsed_data).length > 0) {
          const newIdx = chatMessages.length + 1;
          setParsedDataMap(prev => ({ ...prev, [newIdx]: response.data.parsed_data }));
          dispatch(setAIParsedData(response.data.parsed_data));
        }
      }
    } catch (error) {
      console.error("Chat error:", error);
      dispatch(addChatMessage({ role: 'ai', content: 'Sorry, I encountered an error.' }));
    } finally { setIsLoading(false); }
  };

  return (
    <div className="flex flex-col h-full bg-white relative">
      {/* Header */}
      <div className="bg-slate-50 border-b border-slate-200 p-4 flex items-center justify-between shrink-0">
        <h2 className="text-sm font-bold flex items-center text-slate-800 tracking-wide uppercase"><Bot className="mr-2 text-primary" size={18} /> AI Assistant</h2>
        <div className="flex items-center space-x-3">
          <button onClick={toggleVoice} className={`p-1.5 rounded-full transition-colors ${voiceEnabled ? 'text-primary bg-primary/10 hover:bg-primary/20' : 'text-slate-400 bg-slate-100 hover:bg-slate-200'}`}>{voiceEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}</button>
          <span className="bg-white text-primary text-[10px] px-2.5 py-1 rounded-full flex items-center font-bold uppercase tracking-wider border border-slate-200 shadow-sm"><Sparkles size={10} className="mr-1 text-amber-500" /> LangGraph</span>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto flex flex-col bg-slate-50/50 custom-scrollbar relative">
        <div className="w-full flex justify-center py-6 shrink-0 border-b border-slate-100/50 bg-white/30 backdrop-blur-sm sticky top-0 z-10">
          <AICharacter isSpeaking={isSpeaking} currentChar={currentChar} onSwap={handleSwapChar} />
        </div>
        <div className="p-5 space-y-6 flex-1">
          {chatMessages.length === 0 && <div className="text-center text-slate-400 text-sm mt-8">Hello! I'm your AI Assistant. Type or speak to log, edit, or delete interaction details.</div>}
          {chatMessages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`flex max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className={`flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center ${msg.role === 'user' ? 'bg-primary text-white ml-3 shadow-sm' : 'bg-white border border-slate-200 text-slate-500 mr-3 shadow-sm'}`}>
                  {msg.role === 'user' ? <User size={14} /> : <Bot size={14} />}
                </div>
                <div className={`rounded-2xl text-sm leading-relaxed shadow-sm ${msg.role === 'user' ? 'bg-primary text-white rounded-tr-sm p-3.5' : 'bg-white border border-slate-200 text-slate-700 rounded-tl-sm p-3.5'}`}>
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                  {msg.role === 'ai' && parsedDataMap[idx] && <ParsedDataCard data={parsedDataMap[idx]} />}
                </div>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="flex max-w-[80%] flex-row">
                <div className="flex-shrink-0 h-8 w-8 rounded-full bg-white border border-slate-200 text-slate-500 mr-3 flex items-center justify-center shadow-sm"><Bot size={14} /></div>
                <div className="p-4 rounded-2xl bg-white border border-slate-200 rounded-tl-sm flex items-center space-x-1.5 shadow-sm">
                  <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input */}
      <div className="p-4 bg-white border-t border-slate-200 shrink-0">
        <div className="flex items-end space-x-3">
          <div className="flex-1 relative">
            <textarea value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }} placeholder="Type or speak to log, edit, or delete data..." className="w-full bg-white border border-slate-300 rounded-xl pl-4 pr-12 py-3 focus:outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary text-sm text-slate-800 placeholder-slate-400 transition-all shadow-sm resize-none" rows={Math.min(4, Math.max(1, input.split('\n').length))} style={{ minHeight: '48px', maxHeight: '120px' }} />
            <button onClick={toggleRecording} className={`absolute right-3 bottom-3 p-1.5 rounded-full transition-all ${isRecording ? 'bg-red-100 text-red-500 animate-pulse shadow-sm' : 'text-slate-400 hover:bg-slate-100 hover:text-primary'}`}>{isRecording ? <MicOff size={18} /> : <Mic size={18} />}</button>
          </div>
          <button onClick={handleSend} disabled={isLoading || !input.trim()} className="bg-primary hover:bg-primaryHover disabled:bg-slate-300 disabled:cursor-not-allowed text-white p-3 h-12 w-12 rounded-xl transition-colors flex items-center justify-center shadow-sm focus:ring-4 focus:ring-primary/20 focus:outline-none shrink-0"><Send size={20} /></button>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;
