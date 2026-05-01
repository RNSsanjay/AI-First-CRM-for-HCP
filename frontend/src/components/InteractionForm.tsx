import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { RootState } from '../store/store';
import { updateFormData } from '../store/interactionSlice';
import { Calendar, Tag, FileText, Smile } from 'lucide-react';

const InteractionForm = () => {
  const dispatch = useDispatch();
  const formData = useSelector((state: RootState) => state.interaction.formData);

  const handleChange = (field: string, value: any) => {
    dispatch(updateFormData({ [field]: value }));
  };

  const floatingLabelClasses = "absolute text-sm text-slate-400 duration-300 transform -translate-y-4 scale-75 top-2 z-10 origin-[0] bg-white px-2 peer-focus:px-2 peer-focus:text-primary peer-placeholder-shown:scale-100 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:top-1/2 peer-focus:top-2 peer-focus:scale-75 peer-focus:-translate-y-4 left-1 flex items-center";
  const inputClasses = "block px-3.5 pb-2.5 pt-4 w-full text-sm text-slate-900 bg-transparent rounded-lg border-2 border-slate-200 appearance-none focus:outline-none focus:ring-0 focus:border-primary peer transition-colors";

  return (
    <div className="bg-white rounded-2xl p-6 h-full flex flex-col shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100">
      <h2 className="text-xl font-bold mb-8 flex items-center text-slate-800 tracking-tight">
        <FileText size={20} className="mr-2 text-primary" /> 
        Interaction Details
      </h2>
      
      <div className="space-y-7 flex-grow overflow-y-auto pr-2 custom-scrollbar">
        
        {/* Interaction Type Floating Select */}
        <div className="relative">
          <select 
            id="interaction_type"
            value={formData.interaction_type}
            onChange={(e) => handleChange('interaction_type', e.target.value)}
            className={`${inputClasses} cursor-pointer`}
          >
            <option value="Visit">In-Person Visit</option>
            <option value="Call">Phone Call</option>
            <option value="Email">Email</option>
          </select>
          <label htmlFor="interaction_type" className={`${floatingLabelClasses} -translate-y-4 scale-75 top-2`}>
            Interaction Type
          </label>
        </div>

        {/* Products Floating Input */}
        <div className="relative">
          <input 
            type="text" 
            id="products"
            placeholder=" "
            value={formData.products.join(', ')}
            onChange={(e) => handleChange('products', e.target.value.split(',').map(s => s.trim()))}
            className={inputClasses}
          />
          <label htmlFor="products" className={floatingLabelClasses}>
            <Tag size={14} className="mr-1.5" /> Products Discussed
          </label>
        </div>

        {/* Sentiment Floating Select */}
        <div className="relative">
          <select 
            id="sentiment"
            value={formData.sentiment || ''}
            onChange={(e) => handleChange('sentiment', e.target.value)}
            className={`${inputClasses} cursor-pointer`}
          >
            <option value="" disabled hidden></option>
            <option value="Positive">Positive</option>
            <option value="Neutral">Neutral</option>
            <option value="Negative">Negative</option>
          </select>
          <label htmlFor="sentiment" className={`${floatingLabelClasses} ${formData.sentiment ? '-translate-y-4 scale-75 top-2' : ''}`}>
            <Smile size={14} className="mr-1.5" /> Sentiment
          </label>
        </div>

        {/* Notes Floating Textarea */}
        <div className="relative">
          <textarea 
            id="notes"
            rows={4}
            placeholder=" "
            value={formData.notes}
            onChange={(e) => handleChange('notes', e.target.value)}
            className={`${inputClasses} resize-none`}
          ></textarea>
          <label htmlFor="notes" className={`${floatingLabelClasses} peer-placeholder-shown:top-6`}>
            Detailed Notes...
          </label>
        </div>

        {/* Modern Toggle Switch for Follow Up */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100 mt-2">
          <label className="flex items-center cursor-pointer group w-full justify-between">
            <span className="text-sm text-slate-700 font-semibold group-hover:text-slate-900 transition-colors">
              Requires Follow-up
            </span>
            <div className="relative">
              <input 
                type="checkbox" 
                checked={formData.follow_up}
                onChange={(e) => handleChange('follow_up', e.target.checked)}
                className="sr-only"
              />
              <div className={`block w-10 h-6 rounded-full transition-colors ${formData.follow_up ? 'bg-primary' : 'bg-slate-200'}`}></div>
              <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${formData.follow_up ? 'transform translate-x-4' : ''}`}></div>
            </div>
          </label>
        </div>

        {formData.follow_up && (
          <div className="relative mt-6 animate-fade-in-up">
            <input 
              type="date" 
              id="next_action"
              value={formData.next_action_date || ''}
              onChange={(e) => handleChange('next_action_date', e.target.value)}
              className={inputClasses}
            />
            <label htmlFor="next_action" className={`${floatingLabelClasses} -translate-y-4 scale-75 top-2`}>
              <Calendar size={14} className="mr-1.5" /> Next Action Date
            </label>
          </div>
        )}
      </div>
      
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
      `}</style>
    </div>
  );
};

export default InteractionForm;
