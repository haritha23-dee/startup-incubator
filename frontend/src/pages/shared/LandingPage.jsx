import { Link } from 'react-router-dom'
import Navbar from '../../components/layout/Navbar.jsx'
import Footer from '../../components/layout/Footer.jsx'

import Button from '../../components/ui/Button.jsx'

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Apply and get verified',
    body: 'Sign up as a founder, mentor, or investor. Upload your KYC documents — an admin reviews and approves every account before dashboard access opens up.',
  },
  {
    step: '02',
    title: 'Founders pitch in three stages',
    body: 'Post up to three ideas. A public teaser is visible to everyone, an NDA-gated summary unlocks after you accept a connection request, and the full pitch deck follows right behind it.',
  },
  {
    step: '03',
    title: 'Mentors and investors engage',
    body: 'Mentors get matched for skill-gap sessions and log outcomes. Investors browse teasers, request connections, and log interest — or pass with a clear reason.',
  },
  {
    step: '04',
    title: 'Track it all in one place',
    body: 'Applications, matching, sessions, deal flow, and notifications — every role sees exactly what matters to them, nothing more.',
  },
]

const FEATURES = [
  {
    title: 'Three-stage pitch gating',
    body: 'Teaser first, NDA summary and full deck only after a founder accepts a connection request — founders stay in control of who sees what.',
  },
  {
    title: 'KYC-gated access',
    body: 'Every account is verified before it can act — no dashboard access until an admin approves your documents.',
  },
  {
    title: 'Skill-gap mentorship matching',
    body: 'Founders request help by skill; mentors get matched and log session outcomes with notes, action items, and ratings.',
  },
  {
    title: 'Investor deal flow',
    body: 'Browse teasers, request the full pitch, log interest, or pass with a documented reason — all in one queue.',
  },
  {
    title: 'Live notifications',
    body: 'Connection requests, decisions, and session updates land in a live notification bell — nobody checks email to stay in the loop.',
  },
  {
    title: 'Light & dark theme',
    body: 'Switch instantly from the nav, on every screen including sign in and sign up.',
  },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <section className="max-w-7xl mx-auto w-full px-6 md:px-16 pt-16 md:pt-24 pb-16 grid md:grid-cols-2 gap-12 items-center">
        <div>
          <p className="eyebrow mb-8">Startup Incubator</p>
          <h1 className="font-display font-bold leading-[0.98] text-text text-5xl md:text-6xl">
            Where founders
            <br />
            find their next
            <br />
            move.
          </h1>
          <p className="mt-6 max-w-md text-muted text-base leading-relaxed">
            One platform for founders, mentors, and investors — applications,
            matching, sessions, and deal flow, all in one place.
          </p>

          <div className="flex items-center gap-4 mt-10">
            <Button as={Link} to="/signup" size="lg">
              Apply now
            </Button>
            <Button as={Link} to="/login" variant="secondary" size="lg">
              Sign in
            </Button>
          </div>
        </div>

        <img
          src="https://images.pexels.com/photos/3153207/pexels-photo-3153207.jpeg?auto=compress&cs=tinysrgb&w=1200"
          alt="Founders, mentors, and investors collaborating"
          className="w-full max-w-lg h-auto justify-self-center rounded-2xl border border-border shadow-2xl object-cover aspect-[4/3] -rotate-2"
          loading="lazy"
        />
      </section>

      <section className="max-w-7xl mx-auto w-full px-6 md:px-16 py-16 border-t border-border">
        <div className="grid md:grid-cols-[minmax(0,320px)_1fr] gap-10 items-start">
          <p className="eyebrow">What is this?</p>
          <div>
            <h2 className="font-display text-3xl md:text-4xl mb-5 max-w-2xl">
              A single home for the incubator's entire pipeline.
            </h2>
            <p className="text-muted text-base leading-relaxed max-w-2xl">
              Startup Incubator brings founders, mentors, and investors onto
              one platform instead of scattering applications across email,
              spreadsheets, and video calls. Founders pitch and get matched
              with mentors for the skills they're missing. Investors discover
              vetted ideas and move from teaser to full deal flow without
              chasing anyone down. Every account is verified before it can
              act, so the pipeline stays trustworthy from day one.
            </p>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="max-w-7xl mx-auto w-full px-6 md:px-16 py-16 border-t border-border">
        <p className="eyebrow mb-4">How it works</p>
        <h2 className="font-display text-3xl md:text-4xl mb-12 max-w-2xl">
          From sign-up to deal flow, in four steps.
        </h2>
        <div className="grid sm:grid-cols-2 gap-6">
          {HOW_IT_WORKS.map((item) => (
            <div key={item.step} className="border border-border rounded-xl p-6 bg-surface">
              <p className="font-mono text-xs text-accent mb-4">{item.step}</p>
              <p className="font-display text-lg mb-2">{item.title}</p>
              <p className="text-sm text-muted leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="features" className="max-w-7xl mx-auto w-full px-6 md:px-16 py-16 border-t border-border">
        <p className="eyebrow mb-4">Features & benefits</p>
        <h2 className="font-display text-3xl md:text-4xl mb-12 max-w-2xl">
          Built for how founders, mentors, and investors actually work.
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f) => (
            <div key={f.title} className="border border-border rounded-xl p-6 bg-surface">
              <p className="font-display text-lg mb-2">{f.title}</p>
              <p className="text-sm text-muted leading-relaxed">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="who-its-for" className="max-w-7xl mx-auto w-full px-6 md:px-16 py-16 border-t border-border">
        <p className="eyebrow mb-4">Who it's for</p>
        <h2 className="font-display text-3xl md:text-4xl mb-12 max-w-2xl">
          Join as the role that fits you.
        </h2>
        <div className="grid sm:grid-cols-3 gap-5">
          <div className="border border-border rounded-xl p-6 bg-surface flex flex-col">
            <p className="eyebrow mb-4">Founder</p>
            <p className="text-sm text-muted leading-relaxed flex-1">
              Post up to three ideas, request mentorship for skill gaps, book
              sessions, and control who sees your NDA summary and full deck.
            </p>
            <Link to="/signup" className="text-sm text-accent hover:underline mt-6">
              Apply as a founder →
            </Link>
          </div>
          <div className="border border-border rounded-xl p-6 bg-surface flex flex-col">
            <p className="eyebrow mb-4">Mentor</p>
            <p className="text-sm text-muted leading-relaxed flex-1">
              See the founders you're matched with, review pitches you've
              been granted access to, and log outcomes after every session.
            </p>
            <Link to="/signup" className="text-sm text-accent hover:underline mt-6">
              Join as a mentor →
            </Link>
          </div>
          <div className="border border-border rounded-xl p-6 bg-surface flex flex-col">
            <p className="eyebrow mb-4">Investor</p>
            <p className="text-sm text-muted leading-relaxed flex-1">
              Browse idea teasers, request the full deck, and log interest —
              or pass with a clear reason, all tracked in one queue.
            </p>
            <Link to="/signup" className="text-sm text-accent hover:underline mt-6">
              Join as an investor →
            </Link>
          </div>
        </div>
      </section>

      <section id="about" className="max-w-7xl mx-auto w-full px-6 md:px-16 py-16 border-t border-border">
        <div className="grid md:grid-cols-[minmax(0,320px)_1fr] gap-10 items-start">
          <p className="eyebrow">About us</p>
          <div>
            <h2 className="font-display text-3xl md:text-4xl mb-5 max-w-2xl">
              Built by an incubator team, for incubator teams.
            </h2>
            <p className="text-muted text-base leading-relaxed max-w-2xl">
              We run programs where founders need real mentorship and real
              introductions — not just an application form. This platform is
              the tool we wished we had: one place to verify who's who, match
              the right mentor to the right founder, and let investors do
              diligence without a single forwarded email thread.
            </p>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}