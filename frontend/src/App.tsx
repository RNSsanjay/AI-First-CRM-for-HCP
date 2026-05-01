import React, { useState, useEffect, useRef } from 'react';
import HCPProfilePanel from './components/HCPProfilePanel';
import InteractionForm from './components/InteractionForm';
import ChatInterface from './components/ChatInterface';
import { Save, FileCheck, Stethoscope } from 'lucide-react';
import { useSelector } from 'react-redux';
import type { RootState } from './store/store';
import axios from 'axios';

function App() {
  const formData = useSelector((state: RootState) => state.interaction.formData);
  const [sidebarWidth, setSidebarWidth] = useState(450);
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const isDragging = useRef(false);

  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
      if (window.innerWidth >= 480) {
        setIsMobileSidebarOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging.current) return;
      const newWidth = Math.min(Math.max(e.clientX, 300), 800);
      setSidebarWidth(newWidth);
    };

    const handleMouseUp = () => {
      isDragging.current = false;
      document.body.style.cursor = 'default';
      document.body.style.userSelect = 'auto';
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  const handleMouseDown = () => {
    isDragging.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  };

  const handleSubmit = async () => {
    try {
      await axios.post('http://localhost:8000/interaction/log', formData);
      alert('Interaction logged successfully!');
    } catch (error) {
      console.error(error);
      alert('Failed to log interaction. Make sure the backend is running.');
    }
  };

  const isMobile = windowWidth < 480;

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col font-sans bg-slate-50 text-slate-900">
      
      {/* Top Navigation Bar */}
      <nav className="bg-white border-b border-slate-200 z-40 px-4 shadow-sm shrink-0">
        <div className="h-14 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-primary text-white p-1.5 rounded-md shadow-sm">
              <Stethoscope size={18} />
            </div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900">
              Veeva <span className="font-normal text-slate-500">Workspace</span>
            </h1>
          </div>
          <div className="flex items-center space-x-4">
            {isMobile && (
              <button 
                onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
                className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-bold text-xs uppercase tracking-wider border border-slate-200 hover:bg-slate-200 transition-all shadow-sm"
              >
                {isMobileSidebarOpen ? 'Close Profile' : 'View Profile'}
                <ChevronDown className={`ml-1.5 transition-transform duration-300 ${isMobileSidebarOpen ? 'rotate-180' : ''}`} size={14} />
              </button>
            )}
            <span className="text-xs font-medium text-slate-600 bg-slate-100 px-3 py-1 rounded-full border border-slate-200 hidden sm:block">
              Field Representative
            </span>
          </div>
        </div>
      </nav>

      {/* Main Full-Screen Area */}
      <div className="flex-1 flex overflow-hidden relative">
        
        {/* Left Sidebar - Scrollable (Profile + Form + Actions) */}
        <div 
          style={{ 
            width: isMobile ? '100%' : `${sidebarWidth}px`,
            transform: isMobile && !isMobileSidebarOpen ? 'translateY(-100%)' : 'translateY(0)',
            opacity: isMobile && !isMobileSidebarOpen ? 0 : 1,
            position: isMobile ? 'absolute' : 'relative',
            height: isMobile ? 'calc(100% - 10px)' : '100%',
            top: 0,
            left: 0
          }}
          className={`flex flex-col bg-white shrink-0 border-r border-slate-200 z-30 shadow-lg transition-all duration-500 ease-in-out overflow-hidden`}
        >
          <div className="flex-1 overflow-y-auto overflow-x-hidden px-6 py-4 space-y-6 custom-scrollbar">
            <HCPProfilePanel sidebarWidth={isMobile ? windowWidth : sidebarWidth} />
            <div className="pb-8">
              <InteractionForm />
            </div>
          </div>
          
          {/* Bottom Action Bar for Sidebar */}
          <div className="bg-slate-50 border-t border-slate-200 p-4 shrink-0 flex items-center justify-end space-x-3">
            <button className="px-4 py-2 rounded-md text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 focus:ring-2 focus:ring-slate-200 focus:outline-none transition-colors flex items-center shadow-sm">
              <Save size={16} className="mr-2 text-slate-400" /> Draft
            </button>
            <button 
              onClick={handleSubmit}
              className="px-4 py-2 rounded-md text-sm font-semibold text-white bg-primary hover:bg-primaryHover focus:ring-4 focus:ring-primary/20 focus:outline-none transition-colors flex items-center shadow-sm"
            >
              <FileCheck size={16} className="mr-2" /> Log Interaction
            </button>
          </div>
        </div>

        {/* Drag Handle Divider - Hidden on Mobile */}
        {!isMobile && (
          <div 
            onMouseDown={handleMouseDown}
            className="w-1.5 bg-slate-200 hover:bg-primary cursor-col-resize flex flex-col justify-center items-center transition-colors z-20 shrink-0 shadow-[inset_1px_0_2px_rgba(0,0,0,0.05)]"
          >
            <div className="flex flex-col space-y-1">
              <div className="w-0.5 h-1 bg-slate-400 rounded-full"></div>
              <div className="w-0.5 h-1 bg-slate-400 rounded-full"></div>
              <div className="w-0.5 h-1 bg-slate-400 rounded-full"></div>
            </div>
          </div>
        )}

        {/* Right Panel - Chat Interface */}
        <div className={`flex-1 flex flex-col bg-slate-50 overflow-hidden ${isMobile ? 'w-full' : 'min-w-[300px]'}`}>
          <ChatInterface />
        </div>

      </div>
    </div>
  );
}

export default App;
