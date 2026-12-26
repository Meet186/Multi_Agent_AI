import { createSlice } from "@reduxjs/toolkit";

const conversationSlice = createSlice({
    name : "conversation",
    initialState : {
        conversations : [],
    },
    reducers : {
       setconversation : (state,action)=>{
        state.conversations = action.payload
       },
       addconversation : (state,action)=>{
        state.conversations.unshift(action.payload);
       }

    }
})

export const {setconversation,addconversation} = conversationSlice.actions
export default conversationSlice.reducer