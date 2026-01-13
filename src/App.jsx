
import './App.css'
import MainLayout from './layout/MainLayout'
import { GoogleOAuthProvider } from '@react-oauth/google';
import { createClient } from "@supabase/supabase-js";
const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);

function App() {


  return (
    <>
      {/* <GoogleOAuthProvider clientId="708537941750-7d1e9g70s5k4aqpm92hp32u4ce1irs6a.apps.googleusercontent.com"> */}
      <MainLayout />
      {/* </GoogleOAuthProvider>  */}
    </>
  )
}

export default App
