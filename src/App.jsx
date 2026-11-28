import { use } from 'react';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import TaskList from './components/TaskList';

import Aside from './components/Aside';
import Footer from './components/Footer';
import { ThemeContext } from './store/ThemeContext';
import MainSections from './components/MainSections';

export default function App() {
  const { isDark } = use(ThemeContext);

  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${
        isDark ? 'bg-[#101116] text-zinc-200' : 'bg-[#f5f5fa] text-slate-800'
      }`}
    >
      <Header />

      <div className="mx-auto grid max-w-[1600px] lg:grid-cols-[230px_minmax(0,1fr)]">
        <Sidebar />

        <main className="min-w-0 px-5 py-7 sm:px-8 sm:py-9 lg:px-10 lg:py-10">
          <MainSections />
          <div className="mt-8 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_250px]">
            <TaskList />

            <Aside />
          </div>

          <Footer />
        </main>
      </div>
    </div>
  );
}
