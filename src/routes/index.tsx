import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute, PublicRoute } from './Guard';
import MainLayout from '../components/layout/MainLayout';

// Lazy load pages
const LoginPage = lazy(() => import('../features/auth/pages/LoginPage'));
const RegisterPage = lazy(() => import('../features/auth/pages/RegisterPage'));
const DashboardPage = lazy(() => import('../features/dashboard/pages/DashboardPage'));
const TaskListPage = lazy(() => import('../features/tasks/pages/TaskListPage'));
const UsersPage = lazy(() => import('../features/users/pages/UsersPage'));

const LoadingFallback = () => (
    <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
    </div>
);

const AppRoutes = () => {
    return (
        <Suspense fallback={<LoadingFallback />}>
            <Routes>
                {/* Public Routes */}
                <Route element={<PublicRoute />}>
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                </Route>

                {/* Protected Routes */}
                <Route element={<ProtectedRoute />}>
                    <Route element={<MainLayout />}>
                        <Route path="/dashboard" element={<DashboardPage />} />
                        <Route path="/tasks" element={<TaskListPage />} />
                        <Route path="/users" element={<UsersPage />} />
                        <Route path="/settings" element={<div>Settings</div>} />
                        <Route path="/" element={<Navigate to="/dashboard" replace />} />
                    </Route>
                </Route>

                <Route path="/unauthorized" element={<div>403 - Unauthorized</div>} />
                <Route path="*" element={<div>404 - Not Found</div>} />
            </Routes>
        </Suspense>
    );
};

export default AppRoutes;
