import React, { useEffect, useRef } from 'react';
import { Users } from 'lucide-react';

export interface CharacterDef {
  id: string;
  name: string;
  type: 'video' | 'svg';
  url?: string;
  poster?: string;
  ringColor: string;
  voicePref: 'female' | 'male' | 'robotic';
}

interface AICharacterProps {
  isSpeaking: boolean;
  currentChar: CharacterDef;
  onSwap: () => void;
}

const AICharacter: React.FC<AICharacterProps> = ({ isSpeaking, currentChar, onSwap }) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  // Sync Video Playback with isSpeaking state
  useEffect(() => {
    if (currentChar.type === 'video' && videoRef.current) {
      if (isSpeaking) {
        videoRef.current.play().catch(e => console.log('Video play error:', e));
      } else {
        videoRef.current.pause();
      }
    }
  }, [isSpeaking, currentChar]);

  return (
    <div className="flex flex-col items-center justify-center p-4 relative group">
      
      {/* Swap Button (Visible on hover) */}
      <button 
        onClick={onSwap}
        className="absolute -right-4 top-1/2 transform -translate-y-1/2 bg-white p-2 rounded-full shadow-lg border border-slate-200 text-slate-500 hover:text-primary transition-all opacity-0 group-hover:opacity-100 z-20"
        title="Swap Character"
      >
        <Users size={16} />
      </button>

      {/* Container for Avatar */}
      <div className={`relative w-28 h-28 rounded-full flex items-center justify-center transition-all duration-300 ${isSpeaking ? 'scale-105' : 'scale-100'}`}>
        
        {/* Innovative Voice Reactive Rings */}
        {isSpeaking && (
          <>
            <div className={`absolute inset-[-4px] rounded-full border-2 ${currentChar.ringColor} opacity-70 animate-[ping_1.5s_cubic-bezier(0,0,0.2,1)_infinite]`}></div>
            <div className={`absolute inset-[-12px] rounded-full border border-slate-300 opacity-40 animate-[ping_2s_cubic-bezier(0,0,0.2,1)_infinite_0.3s]`}></div>
            {/* Audio Waveform Effect */}
            <div className="absolute -inset-4 rounded-full border border-transparent blur-sm rotate-animation bg-[conic-gradient(from_0deg,transparent_0_340deg,rgba(14,165,233,0.4)_360deg)]"></div>
          </>
        )}

        {/* Character Visuals */}
        <div className="w-full h-full rounded-full overflow-hidden border-2 border-white shadow-lg relative z-10 bg-slate-100 flex items-center justify-center">
          {currentChar.type === 'video' ? (
            <video 
              ref={videoRef}
              src={currentChar.url} 
              poster={currentChar.poster}
              loop
              muted
              playsInline
              className={`w-full h-full object-cover transition-transform duration-700 ${isSpeaking ? 'scale-110' : 'scale-100'}`}
              style={{ objectPosition: 'center top' }}
            />
          ) : (
            /* SVG Robot */
            <svg viewBox="0 0 100 100" className={`w-full h-full bg-slate-800 text-sky-400 p-2 transition-transform duration-300 ${isSpeaking ? 'scale-110' : 'scale-100'}`}>
              {/* Head base */}
              <rect x="20" y="25" width="60" height="50" rx="15" fill="currentColor" opacity="0.15" />
              <rect x="25" y="30" width="50" height="40" rx="10" fill="currentColor" opacity="0.25" />
              
              {/* Antenna */}
              <line x1="50" y1="25" x2="50" y2="10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              <circle cx="50" cy="8" r="4" fill={isSpeaking ? '#ef4444' : 'currentColor'} className={isSpeaking ? 'animate-pulse' : ''} />
              
              {/* Ears */}
              <rect x="15" y="45" width="5" height="15" rx="2" fill="currentColor" />
              <rect x="80" y="45" width="5" height="15" rx="2" fill="currentColor" />

              {/* Eyes (Blink animation) */}
              <g className="animate-[blink_4s_infinite]">
                <circle cx="38" cy="45" r="4.5" fill="currentColor" />
                <circle cx="62" cy="45" r="4.5" fill="currentColor" />
              </g>

              {/* Mouth (Animates when speaking) */}
              {isSpeaking ? (
                <path d="M 40 60 Q 50 72 60 60" fill="transparent" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" className="animate-[speak_0.3s_infinite_alternate]" />
              ) : (
                <line x1="42" y1="60" x2="58" y2="60" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
              )}
            </svg>
          )}
        </div>
      </div>
      
      {/* Name Label */}
      <span className="mt-4 text-xs font-bold text-slate-400 tracking-widest uppercase flex items-center">
        {currentChar.name}
      </span>

      <style>{`
        @keyframes rotate-animation {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .rotate-animation {
          animation: rotate-animation 2s linear infinite;
        }
        @keyframes blink {
          0%, 96%, 98% { transform: scaleY(1); opacity: 1; transform-origin: 50% 45px; }
          97% { transform: scaleY(0.1); opacity: 0.5; transform-origin: 50% 45px; }
        }
        @keyframes speak {
          0% { d: path("M 40 60 Q 50 62 60 60"); }
          100% { d: path("M 40 60 Q 50 75 60 60"); }
        }
      `}</style>
    </div>
  );
};

export default AICharacter;
