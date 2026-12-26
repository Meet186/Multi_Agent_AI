import { createSlice } from "@reduxjs/toolkit";

const conversationSlice = createSlice({
    name : "conversation",
    initialState : {
        conversations : [],
    },
    reducers : {
       setconversations : (state,action)=>{
        state.conversations = action.payload
       },
       addconversation : (state,action)=>{
        state.conversations.unshift(action.payload);
       }

    }
})

export const {setconversations,addconversation} = conversationSlice.actions
export default conversationSlice.reducer