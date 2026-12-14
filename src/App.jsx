import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'

import { AuthProvider } from './admin/AuthContext'
import ProtectedRoute from './admin/ProtectedRoute'
import AdminLayout from './admin/AdminLayout'
import Login from './pages/admin/Login'
import Dashboard from './pages/admin/Dashboard'
import Students from './pages/admin/Students'
import StudentProfile from './pages/admin/StudentProfile'
import Teachers from './pages/admin/Teachers'
import Classes from './pages/admin/Classes'
import ManageAdmins from './pages/admin/ManageAdmins'
import AccountSettings from './pages/admin/AccountSettings'
import ContentEditor from './pages/admin/ContentEditor'
import SbaEntry from './pages/admin/SbaEntry'
import PendingApprovals from './pages/admin/PendingApprovals'
import TeacherAssignments from './pages/admin/TeacherAssignments'
import ChecklistEntry from './pages/admin/ChecklistEntry'
import ReportCard from './pages/admin/ReportCard'
import ClassReportCards from './pages/admin/ClassReportCards'
import AcademicTerms from './pages/admin/AcademicTerms'
import Attendance from './pages/admin/Attendance'
import Finance from './pages/admin/Finance'
import Receipt from './pages/admin/Receipt'
import AdmissionsReview from './pages/admin/Admissions'
import PromotionArchive from './pages/admin/PromotionArchive'
import Announcements from './pages/admin/Announcements'
import Departments from './pages/admin/Departments'
import Timetable from './pages/admin/Timetable'
import Messages from './pages/admin/Messages'

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<Navigate to={{ pathname: '/', hash: '#about' }} replace />} />
          <Route path="/academics" element={<Navigate to={{ pathname: '/', hash: '#academics' }} replace />} />
          <Route path="/admissions" element={<Navigate to={{ pathname: '/', hash: '#admissions' }} replace />} />
          <Route path="/news" element={<Navigate to={{ pathname: '/', hash: '#news' }} replace />} />
          <Route path="/events" element={<Navigate to={{ pathname: '/', hash: '#events' }} replace />} />
          <Route path="/gallery" element={<Navigate to={{ pathname: '/', hash: '#gallery' }} replace />} />
          <Route path="/contact" element={<Navigate to={{ pathname: '/', hash: '#contact' }} replace />} />
        </Route>

        <Route path="/admin/login" element={<Login />} />

        <Route
          path="/admin"
          element={<ProtectedRoute><AdminLayout /></ProtectedRoute>}
        >
          <Route index element={<Dashboard />} />
          <Route path="students" element={<Students />} />
          <Route path="students/:id" element={<StudentProfile />} />
          <Route path="students/:studentId/report-card" element={<ReportCard />} />
          <Route path="checklist" element={
            <ProtectedRoute allowedRoles={['teacher', 'principal']}><ChecklistEntry /></ProtectedRoute>
          } />
          <Route path="academic-terms" element={
            <ProtectedRoute allowedRoles={['principal']}><AcademicTerms /></ProtectedRoute>
          } />
          <Route path="attendance" element={
            <ProtectedRoute allowedRoles={['teacher']}><Attendance /></ProtectedRoute>
          } />
          <Route path="finance" element={
            <ProtectedRoute allowedRoles={['principal', 'accountant']}><Finance /></ProtectedRoute>
          } />
          <Route path="receipt/:paymentId" element={
            <ProtectedRoute allowedRoles={['principal', 'accountant']}><Receipt /></ProtectedRoute>
          } />
          <Route path="admissions" element={
            <ProtectedRoute allowedRoles={['principal', 'accountant', 'teacher']}><AdmissionsReview /></ProtectedRoute>
          } />
          <Route path="promotion-archive" element={
            <ProtectedRoute allowedRoles={['principal']}><PromotionArchive /></ProtectedRoute>
          } />
          <Route path="announcements" element={
            <ProtectedRoute allowedRoles={['principal', 'accountant', 'teacher']}><Announcements /></ProtectedRoute>
          } />
          <Route path="departments" element={
            <ProtectedRoute allowedRoles={['principal']}><Departments /></ProtectedRoute>
          } />
          <Route path="timetable" element={
            <ProtectedRoute allowedRoles={['principal', 'accountant', 'teacher']}><Timetable /></ProtectedRoute>
          } />
          <Route path="messages" element={
            <ProtectedRoute allowedRoles={['principal', 'accountant', 'teacher']}><Messages /></ProtectedRoute>
          } />
          <Route path="teachers" element={
            <ProtectedRoute allowedRoles={['principal', 'accountant']}><Teachers /></ProtectedRoute>
          } />
          <Route path="classes" element={<Classes />} />
          <Route path="classes/:classId/report-cards" element={
            <ProtectedRoute allowedRoles={['teacher', 'principal']}><ClassReportCards /></ProtectedRoute>
          } />
          <Route path="sba" element={
            <ProtectedRoute allowedRoles={['teacher']}><SbaEntry /></ProtectedRoute>
          } />
          <Route path="approvals" element={
            <ProtectedRoute allowedRoles={['teacher', 'principal']}><PendingApprovals /></ProtectedRoute>
          } />
          <Route path="teacher-assignments" element={
            <ProtectedRoute allowedRoles={['principal']}><TeacherAssignments /></ProtectedRoute>
          } />
          <Route path="manage-admins" element={
            <ProtectedRoute allowedRoles={['principal']}><ManageAdmins /></ProtectedRoute>
          } />
          <Route path="content" element={
            <ProtectedRoute allowedRoles={['principal']}><ContentEditor /></ProtectedRoute>
          } />
          <Route path="settings" element={<AccountSettings />} />
        </Route>
      </Routes>
    </AuthProvider>
  )
}
