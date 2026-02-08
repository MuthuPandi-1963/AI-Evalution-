import { Upload, CheckCircle, Shield, Zap } from 'lucide-react';
import { Button } from '../ui/button';


const UploadSection = ({ onUploadClick }) => {
  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8">
      <div className="container mx-auto max-w-6xl">
        <div className="rounded-3xl bg-linear-to-br from-blue-600 to-purple-600 p-8 md:p-12 lg:p-16 text-white overflow-hidden relative">
          {/* Background Pattern */}
          <div className="absolute inset-0 opacity-10">
            <div className="absolute inset-0" style={{
              backgroundImage: `radial-gradient(circle at 2px 2px, white 1px, transparent 0)`,
              backgroundSize: '40px 40px',
            }} />
          </div>

          <div className="relative z-10">
            <div className="max-w-3xl">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-6">
                Ready to Elevate Your Learning?
              </h2>
              <p className="text-lg text-blue-100 mb-8">
                Upload your handwritten notes now and receive instant AI-powered evaluation. 
                Start improving your scores today!
              </p>

              <div className="flex flex-col sm:flex-row gap-4 mb-12">
                <Button
                  size="lg"
                  variant="secondary"
                  className="gap-2 text-lg bg-white text-blue-600 hover:bg-gray-100"
                  onClick={onUploadClick}
                >
                  <Upload className="h-5 w-5" />
                  Upload Notes Now
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="gap-2 text-lg border-white text-white hover:bg-white/10"
                >
                  View Sample Report
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  {
                    icon: <Zap className="h-5 w-5" />,
                    text: 'Instant Results'
                  },
                  {
                    icon: <CheckCircle className="h-5 w-5" />,
                    text: '99% Accuracy'
                  },
                  {
                    icon: <Shield className="h-5 w-5" />,
                    text: 'Secure Processing'
                  },
                ].map((feature) => (
                  <div key={feature.text} className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-white/20">
                      {feature.icon}
                    </div>
                    <span className="font-medium">{feature.text}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default UploadSection;