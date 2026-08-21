import { Routes, Route } from 'react-router-dom'

import HomeRoute from './HomeRoute.jsx'
import ProtectedRoute from '../auth/ProtectedRoute.jsx'

import LoginPage from '../pages/auth/LoginPage.jsx'
import SignupPage from '../pages/auth/SignupPage.jsx'
import VerifyOtpPage from '../pages/auth/VerifyOtpPage.jsx'
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage.jsx'
import ResetPasswordOtpPage from '../pages/auth/ResetPasswordOtpPage.jsx'
import PendingVerificationPage from '../pages/auth/PendingVerificationPage.jsx'

import FounderDashboard from '../pages/founder/FounderDashboard.jsx'
import MyIdeaPage from '../pages/founder/MyIdeaPage.jsx'
import SkillGapRequestPage from '../pages/founder/SkillGapRequestPage.jsx'
import SessionsPage from '../pages/founder/SessionsPage.jsx'
import FounderConnectionsPage from '../pages/founder/ConnectionsPage.jsx'
import ApplicationsPage from '../pages/founder/ApplicationsPage.jsx'
import DocumentsPage from '../pages/founder/DocumentsPage.jsx'
import MyMentorPage from '../pages/founder/MyMentorPage.jsx'

import MentorDashboard from '../pages/mentor/MentorDashboard.jsx'
import AssignedFoundersPage from '../pages/mentor/AssignedFoundersPage.jsx'
import SessionOutcomePage from '../pages/mentor/SessionOutcomePage.jsx'
import MentorInterestsPage from '../pages/mentor/InterestsPage.jsx'

import InvestorDashboard from '../pages/investor/InvestorDashboard.jsx'
import BrowseIdeasPage from '../pages/shared/BrowseIdeasPage.jsx'
import IdeaDetailPage from '../pages/shared/IdeaDetailPage.jsx'
import InterestsPage from '../pages/investor/InterestsPage.jsx'
import InvestorSessionsPage from '../pages/investor/SessionsPage.jsx'
import InvestorConnectionsPage from '../pages/investor/ConnectionsPage.jsx'

import AdminDashboard from '../pages/admin/AdminDashboard.jsx'
import KycQueuePage from '../pages/admin/KycQueuePage.jsx'
import ApplicationsQueuePage from '../pages/admin/ApplicationsQueuePage.jsx'
import OnboardMentorPage from '../pages/admin/OnboardMentorPage.jsx'
import UserManagementPage from '../pages/admin/UserManagementPage.jsx'
import MentorRequestsPage from '../pages/admin/MentorRequestsPage.jsx'

import ProfilePage from '../pages/shared/ProfilePage.jsx'
import NotFoundPage from '../pages/shared/NotFoundPage.jsx'
import PrivacyPolicyPage from '../pages/shared/PrivacyPolicyPage.jsx'
import TermsOfServicePage from '../pages/shared/TermsOfServicePage.jsx'

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<HomeRoute />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/verify-otp" element={<VerifyOtpPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordOtpPage />} />
      <Route path="/pending-verification" element={<PendingVerificationPage />} />
      <Route path="/privacy" element={<PrivacyPolicyPage />} />
      <Route path="/terms" element={<TermsOfServicePage />} />

      {/* Shared (any verified role) */}
      <Route
        path="/profile"
        element={
          <ProtectedRoute requireVerified={false}>
            <ProfilePage />
          </ProtectedRoute>
        }
      />

      {/* Founder */}
      <Route
        path="/founder"
        element={
          <ProtectedRoute allowedRoles={['founder']}>
            <FounderDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/founder/idea"
        element={
          <ProtectedRoute allowedRoles={['founder']}>
            <MyIdeaPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/founder/skill-gaps"
        element={
          <ProtectedRoute allowedRoles={['founder']}>
            <SkillGapRequestPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/founder/my-mentor"
        element={
          <ProtectedRoute allowedRoles={['founder']}>
            <MyMentorPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/founder/sessions"
        element={
          <ProtectedRoute allowedRoles={['founder']}>
            <SessionsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/founder/connections"
        element={
          <ProtectedRoute allowedRoles={['founder']}>
            <FounderConnectionsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/founder/applications"
        element={
          <ProtectedRoute allowedRoles={['founder']}>
            <ApplicationsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/founder/documents"
        element={
          <ProtectedRoute allowedRoles={['founder']}>
            <DocumentsPage />
          </ProtectedRoute>
        }
      />

      {/* Mentor */}
      <Route
        path="/mentor"
        element={
          <ProtectedRoute allowedRoles={['mentor']}>
            <MentorDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/mentor/founders"
        element={
          <ProtectedRoute allowedRoles={['mentor']}>
            <AssignedFoundersPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/mentor/session-outcomes"
        element={
          <ProtectedRoute allowedRoles={['mentor']}>
            <SessionOutcomePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/mentor/ideas"
        element={
          <ProtectedRoute allowedRoles={['mentor']}>
            <BrowseIdeasPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/mentor/ideas/:ideaId"
        element={
          <ProtectedRoute allowedRoles={['mentor']}>
            <IdeaDetailPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/mentor/interests"
        element={
          <ProtectedRoute allowedRoles={['mentor']}>
            <MentorInterestsPage />
          </ProtectedRoute>
        }
      />

      {/* Investor */}
      <Route
        path="/investor"
        element={
          <ProtectedRoute allowedRoles={['investor']}>
            <InvestorDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/investor/ideas"
        element={
          <ProtectedRoute allowedRoles={['investor']}>
            <BrowseIdeasPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/investor/ideas/:ideaId"
        element={
          <ProtectedRoute allowedRoles={['investor']}>
            <IdeaDetailPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/investor/interests"
        element={
          <ProtectedRoute allowedRoles={['investor']}>
            <InterestsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/investor/sessions"
        element={
          <ProtectedRoute allowedRoles={['investor']}>
            <InvestorSessionsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/investor/connections"
        element={
          <ProtectedRoute allowedRoles={['investor']}>
            <InvestorConnectionsPage />
          </ProtectedRoute>
        }
      />

      {/* Admin */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/kyc"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <KycQueuePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/applications"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <ApplicationsQueuePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/onboard-mentor"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <OnboardMentorPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <UserManagementPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/mentor-requests"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <MentorRequestsPage />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
