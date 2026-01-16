import { Routes, Route } from 'react-router-dom'
import MainLayout from './layout/MainLayout'
import Login from './pages/Login'
import Signup from './pages/Signup'
import AuthMiddleware from './Middleware/AuthMiddleware'
import UserSidebar from './components/UserSidebar'
import UserSidebarAWS from './components/UserSidebarAWS'
import AllUsersPage from './pages/AllUsersPage'

const routes = () => {
  return (
    <Routes>
      <Route path="/" element={<MainLayout />}>
        {/* WhatsApp-like interface - user list + chat */}
        <Route index element={<AuthMiddleware><UserSidebar /></AuthMiddleware>} />
        <Route path="/chat/:id" element={<AuthMiddleware><UserSidebar /></AuthMiddleware>} />

        {/* AWS Version (Completely Separate) */}
        <Route path="/chat-aws" element={<AuthMiddleware><UserSidebarAWS /></AuthMiddleware>} />
        <Route path="/chat-aws/:id" element={<AuthMiddleware><UserSidebarAWS /></AuthMiddleware>} />

        <Route path="/users" element={<AuthMiddleware><AllUsersPage /></AuthMiddleware>} />
      </Route>
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
    </Routes>
  )
}

export default routes