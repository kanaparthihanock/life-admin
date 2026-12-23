import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import AppLayout from './components/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';
import ToastBanner from './components/ToastBanner';

import WelcomePage from './pages/WelcomePage';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import FamilyPage from './pages/FamilyPage';
import BillsPage from './pages/BillsPage';
import DocumentsPage from './pages/DocumentsPage';
import VehiclesPage from './pages/VehiclesPage';
import HealthPage from './pages/HealthPage';
import TasksPage from './pages/TasksPage';
import ExpensesPage from './pages/ExpensesPage';
import NotificationsPage from './pages/NotificationsPage';
import SettingsPage from './pages/SettingsPage';
import MoneyAdvisorPage from './pages/MoneyAdvisorPage';

import './App.css';

function ProtectedPage({ children }) {
  return (
    <ProtectedRoute>
      <AppLayout>{children}</AppLayout>
    </ProtectedRoute>
  );
}

function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <ToastBanner />
        <Routes>
          {/* Public Pages */}
          <Route path="/" element={<WelcomePage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />

          {/* Protected User Pages */}
          <Route
            path="/dashboard"
            element={
              <ProtectedPage>
                <DashboardPage />
              </ProtectedPage>
            }
          />
          <Route
            path="/family"
            element={
              <ProtectedPage>
                <FamilyPage />
              </ProtectedPage>
            }
          />
          <Route
            path="/bills"
            element={
              <ProtectedPage>
                <BillsPage />
              </ProtectedPage>
            }
          />
          <Route
            path="/documents"
            element={
              <ProtectedPage>
                <DocumentsPage />
              </ProtectedPage>
            }
          />
          <Route
            path="/vehicles"
            element={
              <ProtectedPage>
                <VehiclesPage />
              </ProtectedPage>
            }
          />
          <Route
            path="/health"
            element={
              <ProtectedPage>
                <HealthPage />
              </ProtectedPage>
            }
          />
          <Route
            path="/tasks"
            element={
              <ProtectedPage>
                <TasksPage />
              </ProtectedPage>
            }
          />
          <Route
            path="/expenses"
            element={
              <ProtectedPage>
                <ExpensesPage />
              </ProtectedPage>
            }
          />
          <Route
            path="/notifications"
            element={
              <ProtectedPage>
                <NotificationsPage />
              </ProtectedPage>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedPage>
                <SettingsPage />
              </ProtectedPage>
            }
          />
          <Route
            path="/advisor"
            element={
              <ProtectedPage>
                <MoneyAdvisorPage />
              </ProtectedPage>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
