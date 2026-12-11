import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { EmergencyRequestModal, InitialServiceFormData } from './components/emergency/EmergencyRequestModal';
import { AIVoiceAssistant } from './components/ai/AIVoiceAssistant';
import { Toaster } from 'sonner';

// Pages
import { Home } from './pages/Home';
import { EmergencyAssistance } from './pages/EmergencyAssistance';
import { BillDoctorPage } from './pages/BillDoctorPage';
import { MechanicPortal } from './pages/MechanicPortal';
import { UserDashboard } from './pages/UserDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { HighwaySafetyPage } from './pages/HighwaySafetyPage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { ContactUs } from './pages/ContactUs';
import { UserRole } from './types';

const ProtectedRoute: React.FC<{ roles: UserRole[]; children: React.ReactNode }> = ({ roles, children }) => {
  const { isAuthenticated, isAuthLoading, currentRole } = useApp();
  if (isAuthLoading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!roles.includes(currentRole)) return <Navigate to="/" replace />;
  return <>{children}</>;
};

export const AppContent: React.FC = () => {
  const [isGlobalSOSModalOpen, setIsGlobalSOSModalOpen] = useState(false);
  const [prefilledData, setPrefilledData] = useState<InitialServiceFormData | null>(null);

  const handleOpenEmergencyFromVoice = (data: InitialServiceFormData) => {
    setPrefilledData(data);
    setIsGlobalSOSModalOpen(true);
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-950 text-slate-100 selection:bg-amber-500 selection:text-slate-950">
      <Navbar onOpenSOSModal={() => { setPrefilledData(null); setIsGlobalSOSModalOpen(true); }} />
      
      <main className="flex-grow">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/emergency" element={<EmergencyAssistance />} />
          <Route path="/bill-doctor" element={<BillDoctorPage />} />
          <Route path="/mechanic-portal" element={<ProtectedRoute roles={['mechanic']}><MechanicPortal /></ProtectedRoute>} />
          <Route path="/dashboard" element={<ProtectedRoute roles={['driver']}><UserDashboard /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/safety" element={<HighwaySafetyPage />} />
          <Route path="/contact" element={<ContactUs />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/auth" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <Footer />

      {/* Global SOS Breakdown Request Modal connected to form sync */}
      <EmergencyRequestModal
        isOpen={isGlobalSOSModalOpen}
        onClose={() => setIsGlobalSOSModalOpen(false)}
        initialData={prefilledData}
      />

      {/* Multilingual AI Voice Assistant Widget */}
      <AIVoiceAssistant onOpenEmergencyModal={handleOpenEmergencyFromVoice} />

      <Toaster 
        position="top-right" 
        richColors 
        theme="dark"
        toastOptions={{
          style: {
            background: '#0f172a',
            borderColor: '#334155',
            color: '#f8fafc',
          },
        }}
      />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </AppProvider>
  );
};

export default App;
