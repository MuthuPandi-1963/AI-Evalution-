import Navbar from './Navbar';
import Hero from './Hero';
import Features from './Features';
import HowItWorks from './HowItWorks';
import Subjects from './Subjects';
import UploadSection from './UploadSection';
import Footer from './Footer';
import UploadModal from './UploadModal';
import {Toaster} from '../ui/sonner'
import { useState } from 'react';
const LandingPage = () => {
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

  return (
    <div className="min-h-screen bg-linear-to-br from-gray-50 to-blue-50/30 dark:from-gray-900 dark:to-gray-950">
      <Navbar onUploadClick={() => setIsUploadModalOpen(true)} />
      <Hero onGetStarted={() => setIsUploadModalOpen(true)} />
      <Features />
      <HowItWorks />
      <Subjects />
      <UploadSection onUploadClick={() => setIsUploadModalOpen(true)} />
      <Footer />
      
      <UploadModal 
        isOpen={isUploadModalOpen} 
        onClose={() => setIsUploadModalOpen(false)} 
      />
      <Toaster />
    </div>
  );
};

export default LandingPage;