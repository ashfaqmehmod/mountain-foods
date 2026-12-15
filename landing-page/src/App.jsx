// ============================================================================
// STATIC LANDING PAGE ROOT (landing-page/src/App.jsx)
// ============================================================================

import AiAndArchitectureSection from "./components/AiAndArchitectureSection";
import DemoAndFooter from "./components/DemoAndFooter";
import HeroSection from "./components/HeroSection";
import Navbar from "./components/Navbar";
import ProblemAndUsersSection from "./components/ProblemAndUsersSection";
import WorkflowSection from "./components/WorkflowSection";

export default function App() {
  return (
    <div className="min-h-screen flex flex-col text-slate-900">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-14">
        <HeroSection />
        <ProblemAndUsersSection />
        <WorkflowSection />
        <AiAndArchitectureSection />
        <DemoAndFooter />
      </main>
    </div>
  );
}
