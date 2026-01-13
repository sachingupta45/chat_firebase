import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { BrowserRouter } from 'react-router-dom'
import Routes from './routes'
import { GoogleOAuthProvider } from '@react-oauth/google';
import { Provider } from 'react-redux';
import store from './app/store';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
    <GoogleOAuthProvider clientId="708537941750-7d1e9g70s5k4aqpm92hp32u4ce1irs6a.apps.googleusercontent.com">

      <BrowserRouter>
        <Routes />
      </BrowserRouter>
    </GoogleOAuthProvider>
</Provider>
  </StrictMode>,
)
