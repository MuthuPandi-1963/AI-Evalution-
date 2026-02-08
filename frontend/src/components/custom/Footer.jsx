import { Brain, Mail, Phone, MapPin, Facebook, Twitter, Instagram, Linkedin, Github } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

const Footer = () => {
  const footerLinks = {
    Product: ['Features', 'How It Works', 'Subjects', 'Pricing', 'API'],
    Company: ['About Us', 'Careers', 'Blog', 'Press', 'Partners'],
    Support: ['Help Center', 'Contact Us', 'Privacy Policy', 'Terms of Service', 'FAQ'],
    Resources: ['Documentation', 'Tutorials', 'Research Papers', 'Case Studies', 'Webinars'],
  };

  const socialLinks = [
    { icon: <Facebook className="h-5 w-5" />, href: '#', label: 'Facebook' },
    { icon: <Twitter className="h-5 w-5" />, href: '#', label: 'Twitter' },
    { icon: <Instagram className="h-5 w-5" />, href: '#', label: 'Instagram' },
    { icon: <Linkedin className="h-5 w-5" />, href: '#', label: 'LinkedIn' },
    { icon: <Github className="h-5 w-5" />, href: '#', label: 'GitHub' },
  ];

  return (
    <footer className="bg-gray-900 text-gray-300">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Main Footer */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-12">
          {/* Left Column */}
          <div className="space-y-6">
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-linear-to-br from-blue-600 to-purple-600 p-2">
                <Brain className="h-6 w-6 text-white" />
              </div>
              <span className="text-xl font-bold text-white">
                EduAI
                <span className="text-blue-400">.eval</span>
              </span>
            </div>
            
            <p className="text-gray-400 max-w-md">
              Transforming education with AI-powered evaluation for 12th standard students. 
              Get instant, accurate feedback on your handwritten notes.
            </p>

            {/* Newsletter */}
            <div className="space-y-3">
              <h3 className="text-white font-semibold">Stay Updated</h3>
              <div className="flex gap-2">
                <Input 
                  type="email" 
                  placeholder="Enter your email" 
                  className="bg-gray-800 border-gray-700 text-white"
                />
                <Button className="bg-blue-600 hover:bg-blue-700">
                  Subscribe
                </Button>
              </div>
              <p className="text-sm text-gray-500">
                Join 5,000+ students receiving weekly learning tips
              </p>
            </div>
          </div>

          {/* Right Column - Links */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {Object.entries(footerLinks).map(([category, links]) => (
              <div key={category}>
                <h3 className="text-white font-semibold mb-4">{category}</h3>
                <ul className="space-y-2">
                  {links.map((link) => (
                    <li key={link}>
                      <a 
                        href="#" 
                        className="text-gray-400 hover:text-blue-400 transition-colors text-sm"
                      >
                        {link}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-gray-800 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            {/* Contact Info */}
            <div className="flex flex-wrap gap-6">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-blue-400" />
                <span className="text-sm">support@eduai-eval.com</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-blue-400" />
                <span className="text-sm">+91 98765 43210</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-blue-400" />
                <span className="text-sm">Mumbai, India</span>
              </div>
            </div>

            {/* Social Links */}
            <div className="flex gap-4">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  className="p-2 rounded-lg bg-gray-800 hover:bg-gray-700 transition-colors"
                  aria-label={social.label}
                >
                  {social.icon}
                </a>
              ))}
            </div>
          </div>

          {/* Copyright */}
          <div className="mt-8 text-center md:text-left">
            <p className="text-sm text-gray-500">
              © {new Date().getFullYear()} EduAI.eval. All rights reserved. 
              Designed for 12th standard students across CBSE, ICSE, and State Boards.
            </p>
            <p className="text-xs text-gray-600 mt-2">
              DISCLAIMER: This is an AI-powered evaluation system. Results are for guidance purposes 
              and should be used alongside traditional learning methods.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;