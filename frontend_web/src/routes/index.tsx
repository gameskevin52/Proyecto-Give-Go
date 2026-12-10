import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { PublicLayout } from '../layouts/PublicLayout';
import { Home } from '../pages/Home';

const DashboardLayout = lazy(() => import('../layouts/DashboardLayout').then(m => ({ default: m.DashboardLayout })));

// Páginas Públicas (carga bajo demanda)
const Events = lazy(() => import('../pages/Events').then(m => ({ default: m.Events })));
const Donations = lazy(() => import('../pages/Donations').then(m => ({ default: m.Donations })));
const Map = lazy(() => import('../pages/Map').then(m => ({ default: m.Map })));
const Login = lazy(() => import('../pages/Login').then(m => ({ default: m.Login })));
const Register = lazy(() => import('../pages/Register').then(m => ({ default: m.Register })));
const ForgotPassword = lazy(() => import('../pages/ForgotPassword').then(m => ({ default: m.ForgotPassword })));
const PublicProfile = lazy(() => import('../pages/PublicProfile').then(m => ({ default: m.PublicProfile })));
const NotFound = lazy(() => import('../pages/NotFound').then(m => ({ default: m.NotFound })));

// Páginas de Administración
const AdminDashboard = lazy(() => import('../pages/admin/AdminPages').then(m => ({ default: m.AdminDashboard })));
const AdminUsers = lazy(() => import('../pages/admin/AdminPages').then(m => ({ default: m.AdminUsers })));
const AdminOrganizations = lazy(() => import('../pages/admin/AdminPages').then(m => ({ default: m.AdminOrganizations })));
const AdminVerifications = lazy(() => import('../pages/admin/AdminPages').then(m => ({ default: m.AdminVerifications })));
const AdminEvents = lazy(() => import('../pages/admin/AdminPages').then(m => ({ default: m.AdminEvents })));
const AdminDonations = lazy(() => import('../pages/admin/AdminPages').then(m => ({ default: m.AdminDonations })));
const AdminCategories = lazy(() => import('../pages/admin/AdminPages').then(m => ({ default: m.AdminCategories })));

// Páginas de Voluntarios
const VolunteerDashboard = lazy(() => import('../pages/volunteer/VolunteerPages').then(m => ({ default: m.VolunteerDashboard })));
const VolunteerProfile = lazy(() => import('../pages/volunteer/VolunteerPages').then(m => ({ default: m.VolunteerProfile })));
const VolunteerEvents = lazy(() => import('../pages/volunteer/VolunteerPages').then(m => ({ default: m.VolunteerEvents })));
const VolunteerDonations = lazy(() => import('../pages/volunteer/VolunteerPages').then(m => ({ default: m.VolunteerDonations })));

// Páginas de Beneficiarios
const BeneficiaryDashboard = lazy(() => import('../pages/beneficiary/BeneficiaryDashboard').then(m => ({ default: m.BeneficiaryDashboard })));

// Perfil Unificado
const Profile = lazy(() => import('../pages/Profile').then(m => ({ default: m.Profile })));

// Páginas de Organizaciones
const OrgDashboard = lazy(() => import('../pages/org/OrgPages').then(m => ({ default: m.OrgDashboard })));
const OrgEvents = lazy(() => import('../pages/org/OrgPages').then(m => ({ default: m.OrgEvents })));
const OrgCampaigns = lazy(() => import('../pages/org/OrgPages').then(m => ({ default: m.OrgCampaigns })));
const OrgVolunteers = lazy(() => import('../pages/org/OrgPages').then(m => ({ default: m.OrgVolunteers })));

// Componente para proteger las rutas privadas
interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles: string[];
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-white">
        <p className="text-sm font-semibold text-neutral-600">Verificando sesión...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.rol)) {
    // Si tiene sesión pero no rol permitido, redirigir a su propio dashboard predeterminado
    const defaultDashboards: Record<string, string> = {
      admin: '/admin/dashboard',
      voluntario: '/volunteer/dashboard',
      beneficiario: '/beneficiary/dashboard',
      organizacion: '/org/dashboard',
    };
    return <Navigate to={defaultDashboards[user.rol] || '/'} replace />;
  }

  return <>{children}</>;
};

export const AppRoutes: React.FC = () => {
  const { user } = useAuth();

  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen bg-[#FAFAFA]">
          <p className="text-sm font-semibold text-neutral-700">Cargando módulo...</p>
        </div>
      }
    >
      <Routes>
      {/* RUTAS PÚBLICAS (Envueltas en PublicLayout) */}
      <Route path="/" element={<PublicLayout><Home /></PublicLayout>} />
      <Route path="/events" element={<PublicLayout><Events /></PublicLayout>} />
      <Route path="/donations" element={<PublicLayout><Donations /></PublicLayout>} />
      <Route path="/map" element={<PublicLayout><Map /></PublicLayout>} />
      <Route path="/perfil/:id" element={<PublicLayout><PublicProfile /></PublicLayout>} />
      
      {/* RUTAS DE ACCESO (Si ya está logueado, redirige a su panel) */}
      <Route 
        path="/login" 
        element={
          user ? (
            <Navigate to={
              user.rol === 'admin' ? '/admin/dashboard' :
              user.rol === 'voluntario' ? '/volunteer/dashboard' :
              user.rol === 'beneficiario' ? '/beneficiary/dashboard' :
              '/org/dashboard'
            } replace />
          ) : (
            <PublicLayout><Login /></PublicLayout>
          )
        } 
      />
      <Route 
        path="/register" 
        element={
          user ? (
            <Navigate to={
              user.rol === 'admin' ? '/admin/dashboard' :
              user.rol === 'voluntario' ? '/volunteer/dashboard' :
              user.rol === 'beneficiario' ? '/beneficiary/dashboard' :
              '/org/dashboard'
            } replace />
          ) : (
            <PublicLayout><Register /></PublicLayout>
          )
        } 
      />
      <Route 
        path="/forgot-password" 
        element={
          user ? (
            <Navigate to={
              user.rol === 'admin' ? '/admin/dashboard' :
              user.rol === 'voluntario' ? '/volunteer/dashboard' :
              user.rol === 'beneficiario' ? '/beneficiary/dashboard' :
              '/org/dashboard'
            } replace />
          ) : (
            <PublicLayout><ForgotPassword /></PublicLayout>
          )
        } 
      />
      <Route 
        path="/reset-password" 
        element={
          user ? (
            <Navigate to={
              user.rol === 'admin' ? '/admin/dashboard' :
              user.rol === 'voluntario' ? '/volunteer/dashboard' :
              user.rol === 'beneficiario' ? '/beneficiary/dashboard' :
              '/org/dashboard'
            } replace />
          ) : (
            <PublicLayout><ForgotPassword /></PublicLayout>
          )
        } 
      />

      {/* PANEL ADMINISTRADOR */}
      <Route 
        path="/admin/dashboard" 
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <DashboardLayout><AdminDashboard /></DashboardLayout>
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/admin/users" 
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <DashboardLayout><AdminUsers /></DashboardLayout>
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/admin/organizations" 
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <DashboardLayout><AdminOrganizations /></DashboardLayout>
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/admin/verifications" 
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <DashboardLayout><AdminVerifications /></DashboardLayout>
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/admin/events" 
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <DashboardLayout><AdminEvents /></DashboardLayout>
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/admin/donations" 
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <DashboardLayout><AdminDonations /></DashboardLayout>
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/admin/categories" 
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <DashboardLayout><AdminCategories /></DashboardLayout>
          </ProtectedRoute>
        } 
      />

      {/* PANEL VOLUNTARIO */}
      <Route 
        path="/volunteer/dashboard" 
        element={
          <ProtectedRoute allowedRoles={['voluntario']}>
            <DashboardLayout><VolunteerDashboard /></DashboardLayout>
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/volunteer/profile" 
        element={
          <ProtectedRoute allowedRoles={['voluntario']}>
            <DashboardLayout><Profile /></DashboardLayout>
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/profile" 
        element={
          <ProtectedRoute allowedRoles={['admin', 'voluntario', 'beneficiario', 'organizacion']}>
            <DashboardLayout><Profile /></DashboardLayout>
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/volunteer/events" 
        element={
          <ProtectedRoute allowedRoles={['voluntario']}>
            <DashboardLayout><VolunteerEvents /></DashboardLayout>
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/volunteer/donations" 
        element={
          <ProtectedRoute allowedRoles={['voluntario']}>
            <DashboardLayout><VolunteerDonations /></DashboardLayout>
          </ProtectedRoute>
        } 
      />

      {/* PANEL BENEFICIARIO */}
      <Route 
        path="/beneficiary/dashboard" 
        element={
          <ProtectedRoute allowedRoles={['beneficiario']}>
            <DashboardLayout><BeneficiaryDashboard /></DashboardLayout>
          </ProtectedRoute>
        } 
      />

      {/* PANEL ORGANIZACIÓN */}
      <Route 
        path="/org/dashboard" 
        element={
          <ProtectedRoute allowedRoles={['organizacion']}>
            <DashboardLayout><OrgDashboard /></DashboardLayout>
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/org/events" 
        element={
          <ProtectedRoute allowedRoles={['organizacion']}>
            <DashboardLayout><OrgEvents /></DashboardLayout>
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/org/campaigns" 
        element={
          <ProtectedRoute allowedRoles={['organizacion']}>
            <DashboardLayout><OrgCampaigns /></DashboardLayout>
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/org/volunteers" 
        element={
          <ProtectedRoute allowedRoles={['organizacion']}>
            <DashboardLayout><OrgVolunteers /></DashboardLayout>
          </ProtectedRoute>
        } 
      />

      {/* FALLBACK 404 */}
      <Route path="/404" element={<PublicLayout><NotFound /></PublicLayout>} />
      <Route path="*" element={<Navigate to="/404" replace />} />
      </Routes>
    </Suspense>
  );
};
