import React from 'react';
import { motion } from 'motion/react';
import { FileText, Info } from 'lucide-react';

export default function TermsOfService() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      key="terms-of-service"
      className="pt-32 px-6 lg:px-12 pb-20 max-w-4xl mx-auto"
    >
      <div className="flex items-center gap-4 mb-6">
        <FileText className="w-8 h-8 text-rose-400" />
        <h1 className="text-3xl font-bold tracking-tight">Terms of Service</h1>
      </div>

      <div className="mb-8 p-5 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-4">
        <Info className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-rose-300">
            Placeholder Document — University Project
          </p>
          <p className="text-sm text-white/80 leading-relaxed">
            These Terms of Service are a <strong>placeholder created strictly for an academic university project</strong>. Cinéphile is a non-commercial educational prototype and is not offered as a real commercial service. The terms below are sample placeholder text for demonstration purposes only and are not legally binding.
          </p>
        </div>
      </div>

      <div className="prose prose-invert prose-rose max-w-none space-y-6">
        <p className="text-white/70">Last updated: {new Date().toLocaleDateString()} (Placeholder)</p>
        
        <h2 className="text-xl font-bold text-white mt-8 mb-4">1. Academic Prototype Purpose</h2>
        <p className="text-white/80">
          Cinéphile ("the Prototype") is developed solely as a university project to demonstrate web development, UI/UX design, and API integration concepts. It is provided "as is" for academic review and demonstration without commercial warranties.
        </p>

        <h2 className="text-xl font-bold text-white mt-8 mb-4">2. Description of Service & Third-Party Data</h2>
        <p className="text-white/80">
          Cinéphile is a web-based prototype that allows users to discover movies, browse cast and crew filmographies, and maintain personal watchlists. This product uses the TMDB API but is not endorsed or certified by TMDB.
        </p>

        <h2 className="text-xl font-bold text-white mt-8 mb-4">3. Demo User Accounts (Placeholder)</h2>
        <p className="text-white/80">
          Accounts created on this prototype are for testing and demonstration purposes only. Please do not rely on this project for permanent data storage, as test accounts and saved lists may be removed at any time.
        </p>

        <h2 className="text-xl font-bold text-white mt-8 mb-4">4. Intellectual Property</h2>
        <p className="text-white/80">
          All movie titles, posters, trailers, cast photography, and metadata remain the property of their respective copyright holders and are retrieved via the TMDB API and YouTube embeds for non-commercial educational use.
        </p>

        <h2 className="text-xl font-bold text-white mt-8 mb-4">5. Availability & Changes (Placeholder)</h2>
        <p className="text-white/80">
          As an academic prototype, features, content, and availability may change or be discontinued without prior notice following project completion.
        </p>

        <h2 className="text-xl font-bold text-white mt-8 mb-4">6. Contact Information</h2>
        <p className="text-white/80">
          This is a placeholder contact section for a university project demonstration.
        </p>
        <p className="text-white/60 italic mt-2">[University Project Contact Placeholder]</p>
      </div>
    </motion.div>
  );
}
