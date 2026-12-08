import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { ThemeProvider } from './context/ThemeContext'
import { AuthProvider } from './context/AuthContext'
import { SearchProvider } from './context/SearchContext'
import './App.css'
import TopNav from './Layout/TopNav'
import Hero from './Hero/Hero'
import Home from './pages/Home/Home'
import MovieCriticDiary from './pages/Movies/MovieCriticDiary'
import Library from './pages/Library/Library'
import ForgotPassword from './pages/Auth/ForgotPassword'
import ResetPassword from './pages/Auth/ResetPassword'
import PasswordResetSuccess from './pages/Auth/PasswordResetSuccess'
import NotFound from './pages/NotFound/NotFound'

const routerBasename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/'

function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <SearchProvider>
          <Router basename={routerBasename}>
            <div className="landing-container">
              <TopNav />
              <Routes>
                <Route path="/"            element={<Hero />} />
                <Route path="/home"        element={<Home />} />
                <Route path="/add-review"  element={<MovieCriticDiary />} />
                <Route path="/library"     element={<Library />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/password-reset-success" element={<PasswordResetSuccess />} />
                {/* Catch-all 404 */}
                <Route path="*"            element={<NotFound />} />
              </Routes>
            </div>
          </Router>
        </SearchProvider>
      </ThemeProvider>
    </AuthProvider>
  )
}

export default App
