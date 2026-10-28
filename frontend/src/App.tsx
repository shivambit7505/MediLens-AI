import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Layout } from './components/layout/Layout';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { UploadReportPage } from './pages/UploadReportPage';
import { ReportListPage } from './pages/ReportListPage';
import { ReportDetailPage } from './pages/ReportDetailPage';
import { BiomarkersPage } from './pages/BiomarkersPage';
import { BiomarkerDetailPage } from './pages/BiomarkerDetailPage';
import { TriagePage } from './pages/TriagePage';
import { MedicationsPage } from './pages/MedicationsPage';
import { CareNavigatorPage } from './pages/CareNavigatorPage';
import { ClinicalAssistantPage } from './pages/ClinicalAssistantPage';
import { SecondOpinionPage } from './pages/SecondOpinionPage';

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            {/* Public Auth Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Protected Clinical Routes */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Navigate to="/dashboard" replace />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/second-opinion"
              element={
                <ProtectedRoute>
                  <SecondOpinionPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/upload"
              element={
                <ProtectedRoute>
                  <UploadReportPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/reports"
              element={
                <ProtectedRoute>
                  <ReportListPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/reports/:id"
              element={
                <ProtectedRoute>
                  <ReportDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/biomarkers"
              element={
                <ProtectedRoute>
                  <BiomarkersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/biomarkers/:id"
              element={
                <ProtectedRoute>
                  <BiomarkerDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/triage"
              element={
                <ProtectedRoute>
                  <TriagePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/medications"
              element={
                <ProtectedRoute>
                  <MedicationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/providers"
              element={
                <ProtectedRoute>
                  <CareNavigatorPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/chat"
              element={
                <ProtectedRoute>
                  <ClinicalAssistantPage />
                </ProtectedRoute>
              }
            />

            {/* Catch-all redirect */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
