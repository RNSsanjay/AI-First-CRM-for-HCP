import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface InteractionState {
  mode: 'form' | 'chat';
  formData: {
    hcp_id: number;
    interaction_type: string;
    products: string[];
    notes: string;
    sentiment: string | null;
    follow_up: boolean;
    next_action_date: string | null;
  };
  chatMessages: { role: 'user' | 'ai'; content: string }[];
  aiParsedData: any;
}

const initialState: InteractionState = {
  mode: 'form',
  formData: {
    hcp_id: 1, // Default mock HCP
    interaction_type: 'Visit',
    products: [],
    notes: '',
    sentiment: null,
    follow_up: false,
    next_action_date: null,
  },
  chatMessages: [
    { role: 'ai', content: 'Hi! I am your AI assistant. How can I help you log your interaction today?' }
  ],
  aiParsedData: null,
};

const interactionSlice = createSlice({
  name: 'interaction',
  initialState,
  reducers: {
    setMode: (state, action: PayloadAction<'form' | 'chat'>) => {
      state.mode = action.payload;
    },
    updateFormData: (state, action: PayloadAction<Partial<InteractionState['formData']>>) => {
      state.formData = { ...state.formData, ...action.payload };
    },
    addChatMessage: (state, action: PayloadAction<{ role: 'user' | 'ai'; content: string }>) => {
      state.chatMessages.push(action.payload);
    },
    deleteChatMessage: (state, action: PayloadAction<number>) => {
      state.chatMessages.splice(action.payload, 1);
    },
    updateChatMessage: (state, action: PayloadAction<{ index: number; content: string }>) => {
      if (state.chatMessages[action.payload.index]) {
        state.chatMessages[action.payload.index].content = action.payload.content;
      }
    },
    setAIParsedData: (state, action: PayloadAction<any>) => {
      state.aiParsedData = action.payload;
      // Do NOT auto-update the form; user must click "Insert" in the chat block
    },
  },
});

export const { setMode, updateFormData, addChatMessage, deleteChatMessage, updateChatMessage, setAIParsedData } = interactionSlice.actions;
export default interactionSlice.reducer;
