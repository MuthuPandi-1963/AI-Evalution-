import { Atom, Calculator, Globe, BookOpen, FlaskConical, Brain } from 'lucide-react';
import { Badge } from '../ui/badge';

const Subjects = () => {
  const subjects = [
    { 
      icon: <Calculator className="h-8 w-8" />, 
      name: 'Mathematics', 
      topics: ['Calculus', 'Algebra', 'Geometry', 'Probability'] 
    },
    { 
      icon: <FlaskConical className="h-8 w-8" />, 
      name: 'Physics', 
      topics: ['Mechanics', 'Optics', 'Electromagnetism', 'Modern Physics'] 
    },
    { 
      icon: <Atom className="h-8 w-8" />, 
      name: 'Chemistry', 
      topics: ['Organic', 'Inorganic', 'Physical', 'Analytical'] 
    },
    { 
      icon: <Brain className="h-8 w-8" />, 
      name: 'Biology', 
      topics: ['Botany', 'Zoology', 'Genetics', 'Ecology'] 
    },
    { 
      icon: <Globe className="h-8 w-8" />, 
      name: 'Geography', 
      topics: ['Physical', 'Human', 'Economic', 'Environmental'] 
    },
    { 
      icon: <BookOpen className="h-8 w-8" />, 
      name: 'English', 
      topics: ['Literature', 'Grammar', 'Comprehension', 'Writing'] 
    },
  ];

  return (
    <section id="subjects" className="py-20 px-4 sm:px-6 lg:px-8 bg-white dark:bg-gray-900">
      <div className="container mx-auto max-w-6xl">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-4">
            Subjects Covered
          </h2>
          <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            Comprehensive evaluation for all 12th standard subjects
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {subjects.map((subject) => (
            <div 
              key={subject.name}
              className="group p-6 rounded-2xl border border-gray-200 dark:border-gray-800 hover:border-blue-300 dark:hover:border-blue-700 transition-all duration-300 hover:shadow-xl"
            >
              <div className="flex items-start gap-4 mb-4">
                <div className="p-3 rounded-xl bg-linear-to-br from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30">
                  <div className="text-blue-600 dark:text-blue-400">
                    {subject.icon}
                  </div>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                    {subject.name}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {subject.topics.map((topic) => (
                      <Badge 
                        key={topic} 
                        variant="secondary"
                        className="text-xs"
                      >
                        {topic}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Subjects;