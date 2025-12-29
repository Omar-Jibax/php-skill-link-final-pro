import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import LandingPage from '../pages/LandingPage';
import Login from '../pages/Login';
import Signup from '../pages/Signup';
import Onboarding from '../pages/Onboarding';
import MentorDashboard from '../pages/MentorDashboard';
import ProjectsBrowse from '../pages/ProjectsBrowse';
import ProjectDetails from '../pages/ProjectDetails';
import ProjectCreate from '../pages/ProjectCreate';
import ProjectTasks from '../pages/ProjectTasks';
import TaskDetails from '../pages/TaskDetails';
import TaskForm from '../pages/TaskForm';
import UserProfile from '../pages/UserProfile';
import EditProfile from '../pages/EditProfile';
import MentorProfile from '../pages/MentorProfile';
import MentorshipBrowse from '../pages/MentorshipBrowse';
import FindMentors from '../pages/FindMentors';
import RequestMentorship from '../pages/RequestMentorship';
import Mentees from '../pages/Mentees';
import MentorshipRequests from '../pages/MentorshipRequests';
import ScheduleSession from '../pages/ScheduleSession';
import Sessions from '../pages/Sessions';
import SessionDetails from '../pages/SessionDetails';
import FindCollaborators from '../pages/FindCollaborators';
import MatchProfile from '../pages/MatchProfile';
import Notifications from '../pages/Notifications';
import AdminDashboard from '../pages/AdminDashboard';
import UsersManagement from '../pages/admin/UsersManagement';
import ProjectsManagement from '../pages/admin/ProjectsManagement';
import AdminUserProfile from '../pages/admin/AdminUserProfile';
import RolesPermissions from '../pages/admin/RolesPermissions';
import AnalyticsDashboard from '../pages/admin/AnalyticsDashboard';
import ManageNotifications from '../pages/admin/ManageNotifications';
import AdminSettings from '../pages/admin/AdminSettings';
import StudentDashboard from '../pages/StudentDashboard';
import SkillsInterestsManagement from '../pages/SkillsInterestsManagement';
import InviteMembers from '../pages/InviteMembers';
import ProjectInvitations from '../pages/ProjectInvitations';
import IntelligentMatching from '../pages/IntelligentMatching';
import TeamsCollaborators from '../pages/TeamsCollaborators';
import Dashboard from '../pages/Dashboard';
import CollaborationWorkspace from '../pages/CollaborationWorkspace';
import Products from '../pages/Products';
import AdminLayout from '../layouts/AdminLayout';
import AuthLayout from '../layouts/AuthLayout';
import RoleBasedRedirect from '../components/RoleBasedRedirect';
import RoleProtectedRoute from '../components/RoleProtectedRoute';

const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <div>Loading...</div>;
  }

  return user ? children : <Navigate to="/login" />;
};

const AppRouter = () => {
  return (
    <Routes>
      <Route
        path="/"
        element={<LandingPage />}
      />
      <Route
        path="/login"
        element={
          <AuthLayout>
            <Login />
          </AuthLayout>
        }
      />
      <Route
        path="/signup"
        element={
          <AuthLayout>
            <Signup />
          </AuthLayout>
        }
      />
      <Route
        path="/onboarding"
        element={
          <PrivateRoute>
            <Onboarding />
          </PrivateRoute>
        }
      />
      <Route
        path="/dashboard"
        element={
          <PrivateRoute>
            <MentorDashboard />
          </PrivateRoute>
        }
      />
      <Route
        path="/student/dashboard"
        element={
          <PrivateRoute>
            <StudentDashboard />
          </PrivateRoute>
        }
      />
      <Route
        path="/skills-interests"
        element={
          <PrivateRoute>
            <SkillsInterestsManagement />
          </PrivateRoute>
        }
      />
      <Route
        path="/intelligent-matching"
        element={
          <PrivateRoute>
            <IntelligentMatching />
          </PrivateRoute>
        }
      />
      <Route
        path="/teams-collaborators"
        element={
          <PrivateRoute>
            <TeamsCollaborators />
          </PrivateRoute>
        }
      />
      <Route
        path="/redirect"
        element={
          <PrivateRoute>
            <RoleBasedRedirect />
          </PrivateRoute>
        }
      />
      <Route
        path="/projects"
        element={
          <PrivateRoute>
            <ProjectsBrowse />
          </PrivateRoute>
        }
      />
      <Route
        path="/projects/create"
        element={
          <PrivateRoute>
            <ProjectCreate />
          </PrivateRoute>
        }
      />
      <Route
        path="/projects/:id"
        element={
          <PrivateRoute>
            <ProjectDetails />
          </PrivateRoute>
        }
      />
      <Route
        path="/projects/:id/edit"
        element={
          <PrivateRoute>
            <ProjectCreate />
          </PrivateRoute>
        }
      />
      <Route
        path="/projects/:id/tasks"
        element={
          <PrivateRoute>
            <ProjectTasks />
          </PrivateRoute>
        }
      />
      <Route
        path="/projects/:projectId/tasks/new"
        element={
          <PrivateRoute>
            <TaskForm />
          </PrivateRoute>
        }
      />
      <Route
        path="/projects/:projectId/tasks/:taskId"
        element={
          <PrivateRoute>
            <TaskDetails />
          </PrivateRoute>
        }
      />
      <Route
        path="/projects/:projectId/tasks/:taskId/edit"
        element={
          <PrivateRoute>
            <TaskForm />
          </PrivateRoute>
        }
      />
      <Route
        path="/projects/:projectId/invite"
        element={
          <PrivateRoute>
            <InviteMembers />
          </PrivateRoute>
        }
      />
      <Route
        path="/collaboration/:projectId"
        element={
          <PrivateRoute>
            <CollaborationWorkspace />
          </PrivateRoute>
        }
      />
      <Route
        path="/invitations"
        element={
          <PrivateRoute>
            <ProjectInvitations />
          </PrivateRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <PrivateRoute>
            <UserProfile />
          </PrivateRoute>
        }
      />
      <Route
        path="/profile/:userId"
        element={
          <PrivateRoute>
            <UserProfile />
          </PrivateRoute>
        }
      />
      <Route
        path="/mentorship"
        element={
          <PrivateRoute>
            <MentorshipBrowse />
          </PrivateRoute>
        }
      />
      <Route
        path="/profile/edit"
        element={
          <PrivateRoute>
            <EditProfile />
          </PrivateRoute>
        }
      />
      <Route
        path="/mentors"
        element={
          <PrivateRoute>
            <FindMentors />
          </PrivateRoute>
        }
      />
      <Route
        path="/mentors/:mentorId"
        element={
          <PrivateRoute>
            <MentorProfile />
          </PrivateRoute>
        }
      />
      <Route
        path="/mentorship/request/:mentorId"
        element={
          <PrivateRoute>
            <RequestMentorship />
          </PrivateRoute>
        }
      />
      <Route
        path="/mentors/:mentorId/schedule"
        element={
          <PrivateRoute>
            <ScheduleSession />
          </PrivateRoute>
        }
      />
      <Route
        path="/mentees"
        element={
          <PrivateRoute>
            <Mentees />
          </PrivateRoute>
        }
      />
      <Route
        path="/mentorship/requests"
        element={
          <PrivateRoute>
            <MentorshipRequests />
          </PrivateRoute>
        }
      />
      <Route
        path="/mentorship/mentees"
        element={<Navigate to="/mentorship" replace />}
      />
      <Route
        path="/sessions"
        element={
          <PrivateRoute>
            <Sessions />
          </PrivateRoute>
        }
      />
      <Route
        path="/sessions/:id"
        element={
          <PrivateRoute>
            <SessionDetails />
          </PrivateRoute>
        }
      />
      <Route
        path="/collaborators"
        element={
          <PrivateRoute>
            <FindCollaborators />
          </PrivateRoute>
        }
      />
      <Route
        path="/matches/:userId"
        element={
          <PrivateRoute>
            <MatchProfile />
          </PrivateRoute>
        }
      />
      <Route
        path="/notifications"
        element={
          <PrivateRoute>
            <Notifications />
          </PrivateRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <PrivateRoute>
            <RoleProtectedRoute allowedRoles={[1]}>
              <AdminDashboard />
            </RoleProtectedRoute>
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <PrivateRoute>
            <RoleProtectedRoute allowedRoles={[1]}>
              <UsersManagement />
            </RoleProtectedRoute>
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/users/:userId"
        element={
          <PrivateRoute>
            <RoleProtectedRoute allowedRoles={[1]}>
              <AdminUserProfile />
            </RoleProtectedRoute>
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/projects"
        element={
          <PrivateRoute>
            <RoleProtectedRoute allowedRoles={[1]}>
              <ProjectsManagement />
            </RoleProtectedRoute>
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/roles"
        element={
          <PrivateRoute>
            <RoleProtectedRoute allowedRoles={[1]}>
              <RolesPermissions />
            </RoleProtectedRoute>
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/analytics"
        element={
          <PrivateRoute>
            <RoleProtectedRoute allowedRoles={[1]}>
              <AnalyticsDashboard />
            </RoleProtectedRoute>
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/notifications"
        element={
          <PrivateRoute>
            <RoleProtectedRoute allowedRoles={[1]}>
              <ManageNotifications />
            </RoleProtectedRoute>
          </PrivateRoute>
        }
      />
      <Route
        path="/admin/settings"
        element={
          <PrivateRoute>
            <RoleProtectedRoute allowedRoles={[1]}>
              <AdminSettings />
            </RoleProtectedRoute>
          </PrivateRoute>
        }
      />
      <Route
        path="/products"
        element={
          <PrivateRoute>
            <AdminLayout>
              <Products />
            </AdminLayout>
          </PrivateRoute>
        }
      />
    </Routes>
  );
};

export default AppRouter;

