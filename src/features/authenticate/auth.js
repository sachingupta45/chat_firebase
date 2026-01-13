// src/features/authSlice.js
import { createSlice } from '@reduxjs/toolkit';

// 1. CORRECTED INITIAL STATE
// Why: 'sdfasf' is hardcoded. You want it to start empty (null) so the app knows the user isn't logged in yet.
const initialState = {
    access_token: localStorage.getItem("token") || null,
    isAuthenticated: false,
    user: null,
};

// 2. CREATE THE SLICE
export const authSlice = createSlice({
    name: 'auth', // The name used in the Redux DevTools
    initialState,
    reducers: {
        // Set authentication token
        setToken: (state, action) => {
            state.access_token = action.payload;
            localStorage.setItem("token", action.payload);
            state.isAuthenticated = true;
        },

        // Set user profile data
        setUser: (state, action) => {
            state.user = action.payload;
            state.isAuthenticated = true;
        },

        // Clear all auth data on logout
        logout: (state) => {
            state.access_token = null;
            state.isAuthenticated = false;
            state.user = null;
            localStorage.removeItem("token");
        },

        // HOW: Example of using nanoid (since you imported it)
        // WHY: If you were adding items to a list (like a todo or notification),
        // nanoid generates a unique ID. It is rarely used for simple Auth.
        // addNotification: {
        //     reducer: (state, action) => {
        //         // Just an example of how you might use ID generation
        //         console.log("Generated ID:", action.payload.id); 
        //     },
        //     prepare: (text) => {
        //         return { payload: { id: nanoid(), text } }
        //     }
        // }
    }
});

// 3. EXPORT ACTIONS
// Why: So your UI components (like LoginButton) can trigger these changes.
export const { setToken, setUser, logout } = authSlice.actions;

// 4. EXPORT REDUCER
// Why: The Store needs this to know how to handle updates for this slice.
export default authSlice.reducer;