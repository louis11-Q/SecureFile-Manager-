import React from 'react';
import { 
  Shield, 
  Lock, 
  Share2, 
  Search, 
  Zap, 
  CheckCircle2, 
  ArrowRight,
  Github,
  Twitter,
  Linkedin
} from 'lucide-react';
import { motion } from 'motion/react';

interface LandingPageProps {
  onGetStarted: () => void;
}

export default function LandingPage({ onGetStarted }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-blue-100 selection:text-blue-900">
      {/* Navigation */}
      <nav className="fixed top-0 w-full bg-white/80 backdrop-blur-md border-b border-slate-100 z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-200">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight">SecureFile</span>
          </div>
          
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-blue-600 transition-colors">Features</a>
            <a href="#security" className="hover:text-blue-600 transition-colors">Security</a>
            <a href="#pricing" className="hover:text-blue-600 transition-colors">Pricing</a>
          </div>

          <button 
            onClick={onGetStarted}
            className="bg-slate-900 hover:bg-slate-800 text-white px-6 py-2.5 rounded-full text-sm font-bold transition-all hover:shadow-xl active:scale-95"
          >
            Get Started
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-40 pb-20 px-6">
        <div className="max-w-7xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="inline-block py-1 px-3 rounded-full bg-blue-50 text-blue-600 text-xs font-bold tracking-wider uppercase mb-6">
              Enterprise-Grade File Management
            </span>
            <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-slate-900 mb-6 leading-[1.1]">
              Secure Your Data. <br />
              <span className="text-blue-600">Simplify Your Workflow.</span>
            </h1>
            <p className="text-lg md:text-xl text-slate-500 max-w-2xl mx-auto mb-10 leading-relaxed">
              The all-in-one platform for secure file storage, real-time collaboration, and granular access control. Built for teams that value privacy.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button 
                onClick={onGetStarted}
                className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-2xl font-bold text-lg transition-all shadow-2xl shadow-blue-200 flex items-center justify-center gap-2 group"
              >
                Start for Free
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
              <button className="w-full sm:w-auto bg-white border border-slate-200 hover:border-slate-300 text-slate-700 px-8 py-4 rounded-2xl font-bold text-lg transition-all">
                View Demo
              </button>
            </div>
          </motion.div>

          {/* Hero Image / Dashboard Preview */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="mt-20 relative"
          >
            <div className="relative mx-auto max-w-5xl rounded-3xl overflow-hidden shadow-[0_0_100px_rgba(37,99,235,0.1)] border border-slate-100">
              <img 
                src="https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&q=80&w=2426" 
                alt="Dashboard Preview" 
                className="w-full h-auto"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-transparent"></div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Everything you need to manage files</h2>
            <p className="text-slate-500">Powerful features designed for modern teams and strict compliance.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: Lock,
                title: "Granular Permissions",
                desc: "Control exactly who can view, edit, or share every single file and folder in your system.",
                color: "bg-amber-100 text-amber-600"
              },
              {
                icon: Share2,
                title: "Real-time Sharing",
                desc: "Share files securely with internal team members or external clients with expiring links.",
                color: "bg-blue-100 text-blue-600"
              },
              {
                icon: Search,
                title: "Advanced Search",
                desc: "Find any document in seconds with full-text search, tagging, and metadata filtering.",
                color: "bg-emerald-100 text-emerald-600"
              },
              {
                icon: Zap,
                title: "Lightning Fast",
                desc: "Built on a modern stack for instant uploads, downloads, and seamless navigation.",
                color: "bg-purple-100 text-purple-600"
              },
              {
                icon: Shield,
                title: "Audit Trails",
                desc: "Track every action taken in the system. Know who accessed what and when.",
                color: "bg-red-100 text-red-600"
              },
              {
                icon: CheckCircle2,
                title: "Compliance Ready",
                desc: "Designed to meet strict data protection regulations like GDPR and HIPAA.",
                color: "bg-indigo-100 text-indigo-600"
              }
            ].map((feature, i) => (
              <motion.div
                key={i}
                whileHover={{ y: -5 }}
                className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100"
              >
                <div className={`w-12 h-12 ${feature.color} rounded-2xl flex items-center justify-center mb-6`}>
                  <feature.icon className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                <p className="text-slate-500 leading-relaxed text-sm">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 bg-blue-600 text-white">
        <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-4 gap-12 text-center">
          <div>
            <p className="text-4xl font-extrabold mb-2">99.9%</p>
            <p className="text-blue-100 text-sm">Uptime SLA</p>
          </div>
          <div>
            <p className="text-4xl font-extrabold mb-2">256-bit</p>
            <p className="text-blue-100 text-sm">AES Encryption</p>
          </div>
          <div>
            <p className="text-4xl font-extrabold mb-2">10M+</p>
            <p className="text-blue-100 text-sm">Files Managed</p>
          </div>
          <div>
            <p className="text-4xl font-extrabold mb-2">50k+</p>
            <p className="text-blue-100 text-sm">Active Users</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-20 px-6">
        <div className="max-w-7xl mx-auto grid md:grid-cols-4 gap-12 mb-12">
          <div className="col-span-2">
            <div className="flex items-center gap-2 text-white mb-6">
              <Shield className="w-8 h-8 text-blue-500" />
              <span className="text-2xl font-bold">SecureFile</span>
            </div>
            <p className="max-w-sm mb-8">
              The world's most secure and intuitive file management system for teams of all sizes.
            </p>
            <div className="flex gap-4">
              <Twitter className="w-5 h-5 hover:text-white cursor-pointer transition-colors" />
              <Github className="w-5 h-5 hover:text-white cursor-pointer transition-colors" />
              <Linkedin className="w-5 h-5 hover:text-white cursor-pointer transition-colors" />
            </div>
          </div>
          
          <div>
            <h4 className="text-white font-bold mb-6">Product</h4>
            <ul className="space-y-4 text-sm">
              <li><a href="#" className="hover:text-white transition-colors">Features</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Security</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Pricing</a></li>
              <li><a href="#" className="hover:text-white transition-colors">API</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-bold mb-6">Company</h4>
            <ul className="space-y-4 text-sm">
              <li><a href="#" className="hover:text-white transition-colors">About Us</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Careers</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Terms of Service</a></li>
            </ul>
          </div>
        </div>
        
        <div className="max-w-7xl mx-auto pt-12 border-t border-slate-800 text-center text-xs">
          <p>© 2026 SecureFile Manager. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
