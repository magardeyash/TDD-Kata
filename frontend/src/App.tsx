import { Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Events } from './pages/Events';
import { Login } from './pages/Login';
import { MyBookings } from './pages/MyBookings';
import { NotFound } from './pages/NotFound';
import { Register } from './pages/Register';
import { AdminEvents } from './pages/admin/AdminEvents';
import { AdminRoute, ProtectedRoute } from './routes/guards';

export function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <div className="min-h-screen bg-canvas text-ink">
          <Navbar />
          <Routes>
            <Route path="/" element={<Navigate to="/events" replace />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            <Route element={<ProtectedRoute />}>
              <Route path="/events" element={<Events />} />
              <Route path="/my-bookings" element={<MyBookings />} />
            </Route>

            <Route element={<AdminRoute />}>
              <Route path="/admin/events" element={<AdminEvents />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
      </ToastProvider>
    </AuthProvider>
  );
}
