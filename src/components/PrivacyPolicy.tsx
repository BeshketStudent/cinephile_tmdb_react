import React from 'react';
import { motion } from 'motion/react';
import { Shield, Info } from 'lucide-react';

export default function PrivacyPolicy() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      key="privacy-policy"
      className="pt-32 px-6 lg:px-12 pb-20 max-w-4xl mx-auto"
    >
      <div className="flex items-center gap-4 mb-6">
        <Shield className="w-8 h-8 text-indigo-400" />
        <h1 className="text-3xl font-bold tracking-tight">Privacy Policy</h1>
      </div>

      <div className="mb-8 p-5 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 flex items-start gap-4">
        <Info className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-300">
            Placeholder Document — University Project
          </p>
          <p className="text-sm text-white/80 leading-relaxed">
            This Privacy Policy is a <strong>placeholder created exclusively for an academic university project</strong>. Cinéphile is a non-commercial educational prototype and not a real commercial product or legal entity. The clauses below are sample text provided for demonstration purposes only and do not constitute a legally binding privacy policy.
          </p>
        </div>
      </div>

      <div className="prose prose-invert prose-indigo max-w-none space-y-6">
        <p className="text-white/70">Last updated: {new Date().toLocaleDateString()} (Placeholder)</p>
        
        <h2 className="text-xl font-bold text-white mt-8 mb-4">1. Introduction</h2>
        <p className="text-white/80">
          Welcome to Cinéphile. As noted above, this application is built solely as a university coursework prototype. The following placeholder sections illustrate the structure of a standard privacy policy for a movie discovery web application.
        </p>
        
        <h2 className="text-xl font-bold text-white mt-8 mb-4">2. The Data We Collect About You (Sample)</h2>
        <p className="text-white/80">
          For demonstration of authentication, watchlists, and personal ratings within this university project, the prototype may store basic account details via Firebase:
        </p>
        <ul className="list-disc pl-6 text-white/80 space-y-2">
          <li><strong>Identity Data</strong> includes display name or username provided during demo sign-in.</li>
          <li><strong>Contact Data</strong> includes email address used for test authentication.</li>
          <li><strong>Profile Data</strong> includes your saved watchlist items and movie ratings within the demo app.</li>
          <li><strong>Usage Data</strong> includes basic interactions required for the prototype to function.</li>
        </ul>

        <h2 className="text-xl font-bold text-white mt-8 mb-4">3. How We Use Your Data (Placeholder)</h2>
        <p className="text-white/80">
          Data entered into this educational prototype is used solely to demonstrate application features (such as saving watchlists and ratings) during project evaluation. No personal data is sold, monetized, or used for commercial advertising.
        </p>

        <h2 className="text-xl font-bold text-white mt-8 mb-4">4. Data Security</h2>
        <p className="text-white/80">
          Please avoid entering sensitive personal information. Because this is a student/university demonstration project, data stored in the prototype may be cleared or reset after academic evaluation.
        </p>

        <h2 className="text-xl font-bold text-white mt-8 mb-4">5. Contact Information</h2>
        <p className="text-white/80">
          This is a placeholder section for a university coursework project. No commercial data controller is associated with this demo.
        </p>
        <p className="text-white/60 italic mt-2">[University Project Contact Placeholder]</p>
      </div>
    </motion.div>
  );
}
