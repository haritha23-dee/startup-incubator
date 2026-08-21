import { useState } from 'react'
import { Link } from 'react-router-dom'
import LegalDocumentModal from '../ui/LegalDocumentModal.jsx'
import { PRIVACY_POLICY, TERMS_OF_SERVICE } from '../../data/legalContent.js'

export default function Footer() {
  const [legalDoc, setLegalDoc] = useState(null)

  return (
    <footer className="border-t border-border mt-auto">
      <div className="max-w-7xl mx-auto w-full px-6 md:px-16 py-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <p className="eyebrow mb-3">Startup Incubator</p>
          <p className="text-sm text-muted leading-relaxed max-w-xs">
            One platform for founders, mentors, and investors — applications,
            matching, sessions, and deal flow, all in one place.
          </p>
        </div>

        <div>
          <p className="eyebrow mb-3">Join as</p>
          <ul className="flex flex-col gap-2">
            <li>
              <Link to="/signup" className="text-sm text-muted hover:text-text transition">
                Founder
              </Link>
            </li>
            <li>
              <Link to="/signup" className="text-sm text-muted hover:text-text transition">
                Mentor
              </Link>
            </li>
            <li>
              <Link to="/signup" className="text-sm text-muted hover:text-text transition">
                Investor
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="eyebrow mb-3">Account</p>
          <ul className="flex flex-col gap-2">
            <li>
              <Link to="/login" className="text-sm text-muted hover:text-text transition">
                Sign in
              </Link>
            </li>
            <li>
              <Link to="/signup" className="text-sm text-muted hover:text-text transition">
                Create account
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="eyebrow mb-3">Legal</p>
          <ul className="flex flex-col gap-2">
            <li>
              <button
                type="button"
                onClick={() => setLegalDoc(PRIVACY_POLICY)}
                className="text-sm text-muted hover:text-text transition"
              >
                Privacy Policy
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => setLegalDoc(TERMS_OF_SERVICE)}
                className="text-sm text-muted hover:text-text transition"
              >
                Terms of Service
              </button>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="max-w-7xl mx-auto w-full px-6 md:px-16 py-6">
          <p className="text-xs text-muted">
            © {new Date().getFullYear()} Startup Incubator. All rights reserved.
          </p>
        </div>
      </div>

      <LegalDocumentModal
        open={!!legalDoc}
        document={legalDoc}
        onClose={() => setLegalDoc(null)}
      />
    </footer>
  )
}