import { createBrowserRouter } from 'react-router-dom';
import App from './App';
import SignupForm from './components/SignupForm';
import ProfilePage from './components/ProfilePage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
  },
  {
    path: '/auth',
    element: <SignupForm />,
  },
  {
    path: '/profile',
    element: <ProfilePage />,
  },
]);
