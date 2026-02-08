import { Upload, Cpu, FileText, TrendingUp } from 'lucide-react';

const HowItWorks = () => {
  const steps = [
    {
      number: '01',
      icon: <Upload className="h-6 w-6" />,
      title: 'Upload Notes',
      description: 'Upload scanned images or PDFs of your handwritten class notes.',
    },
    {
      number: '02',
      icon: <Cpu className="h-6 w-6" />,
      title: 'AI Processing',
      description: 'Our advanced AI analyzes handwriting, content accuracy, and structure.',
    },
    {
      number: '03',
      icon: <FileText className="h-6 w-6" />,
      title: 'Generate Report',
      description: 'Receive detailed evaluation report with scores and feedback.',
    },
    {
      number: '04',
      icon: <TrendingUp className="h-6 w-6" />,
      title: 'Improve Performance',
      description: 'Use insights to focus on weak areas and track progress.',
    },
  ];

  return (
    <section id="how-it-works" className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-50 dark:bg-gray-950">
      <div className="container mx-auto max-w-6xl">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-4">
            How It Works
          </h2>
          <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            Simple steps from upload to results
          </p>
        </div>

        <div className="relative">
          {/* Connecting Line */}
          <div className="hidden lg:block absolute top-12 left-1/4 right-1/4 h-0.5 bg-linear-to-r from-blue-500 to-purple-500" />

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {steps.map((step, index) => (
              <div key={step.number} className="relative">
                <div className="flex flex-col items-center text-center">
                  {/* Step Number */}
                  <div className="w-16 h-16 rounded-full bg-linear-to-br from-blue-600 to-purple-600 flex items-center justify-center mb-4 relative z-10">
                    <span className="text-2xl font-bold text-white">
                      {step.number}
                    </span>
                  </div>

                  {/* Icon Container */}
                  <div className="w-12 h-12 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex items-center justify-center mb-4">
                    <div className="text-blue-600 dark:text-blue-400">
                      {step.icon}
                    </div>
                  </div>

                  {/* Content */}
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                    {step.title}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;