import { configureStore } from '@reduxjs/toolkit'
import authReducer from '../features/authenticate/auth'

const store = configureStore({
    reducer: {
        auth: authReducer,
    },
})
export default store;