import { Zap, BarChart3, Shield, Clock, FileText, Users } from 'lucide-react';
import { Card, CardContent } from '../ui/card';

const Features = () => {
  const features = [
    {
      icon: <Zap className="h-6 w-6" />,
      title: 'Instant Evaluation',
      description: 'Get results within seconds of uploading your handwritten notes.',
      color: 'from-yellow-500 to-orange-500',
    },
    {
      icon: <BarChart3 className="h-6 w-6" />,
      title: 'Detailed Analytics',
      description: 'Comprehensive performance breakdown with actionable insights.',
      color: 'from-blue-500 to-cyan-500',
    },
    {
      icon: <Clock className="h-6 w-6" />,
      title: '24/7 Availability',
      description: 'Access evaluation anytime, from anywhere.',
      color: 'from-purple-500 to-pink-500',
    },
    {
      icon: <FileText className="h-6 w-6" />,
      title: 'Multiple Formats',
      description: 'Supports PDF, JPG, PNG formats of handwritten notes.',
      color: 'from-red-500 to-rose-500',
    },

  ];

  return (
    <section id="features" className="py-20 px-4 sm:px-6 lg:px-8 bg-white dark:bg-gray-900">
      <div className="container mx-auto max-w-6xl">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-4">
            Powerful Features for Smart Learning
          </h2>
          <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            Everything you need to excel in your 12th standard board exams.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => (
            <Card 
              key={index} 
              className="group hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-gray-200 dark:border-gray-800"
            >
              <CardContent className="p-6">
                <div className={`inline-flex p-3 rounded-lg bg-linear-to-br ${feature.color} mb-4`}>
                  <div className="text-white">
                    {feature.icon}
                  </div>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  {feature.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Features;