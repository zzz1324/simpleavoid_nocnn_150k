import { Navigate, createBrowserRouter } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { MissionControlPage } from '@/pages/MissionControlPage'
import { MissionReportPage } from '@/pages/MissionReportPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      {
        index: true,
        element: <Navigate replace to="/mission-control" />,
      },
      {
        path: 'mission-control',
        element: <MissionControlPage />,
      },
      {
        path: 'mission-report',
        element: <MissionReportPage />,
      },
    ],
  },
])
