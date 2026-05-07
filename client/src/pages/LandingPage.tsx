import { Link } from 'react-router-dom';

const LandingPage = () => {
  return (
    <div className="relative overflow-hidden">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,_rgba(249,178,51,0.25),_transparent_45%)]" />
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-6">
        <div className="text-xl font-semibold">
          <span className="font-display text-2xl text-primary">Paw</span>Portal
        </div>
        <nav className="flex items-center gap-4 text-sm">
          <Link to="/login" className="text-black/70 hover:text-black dark:text-white/70">
            Login
          </Link>
          <Link to="/register/user" className="rounded-full border border-black/10 px-4 py-2 text-sm">
            Join as User
          </Link>
        </nav>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-16 px-4 pb-20 pt-10">
        <section className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="text-sm uppercase tracking-[0.4em] text-black/50">Pet platform</p>
            <h1 className="mt-4 font-display text-4xl leading-tight md:text-5xl">
              Lost pets, adoption, and live tracking in one premium hub.
            </h1>
            <p className="mt-5 text-lg text-black/70 dark:text-white/70">
              Find lost companions, adopt with confidence, and track every handoff in real time. Built for pet lovers,
              shelters, and administrators.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/register/user"
                className="inline-flex items-center justify-center rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-black shadow hover:brightness-95"
              >
                Get Started
              </Link>
              <Link
                to="/register/vendor"
                className="inline-flex items-center justify-center rounded-xl border border-black/10 px-4 py-2 text-sm font-semibold hover:border-black/40 dark:border-white/10 dark:text-white"
              >
                Join as Vendor
              </Link>
            </div>
            <div className="mt-8 grid grid-cols-2 gap-4 text-sm text-black/60 dark:text-white/60">
              <div>
                <p className="font-semibold text-black dark:text-white">Live location</p>
                <p>Real-time tracking with map pins.</p>
              </div>
              <div>
                <p className="font-semibold text-black dark:text-white">Admin approvals</p>
                <p>Every vendor and listing is verified.</p>
              </div>
            </div>
          </div>
          <div className="surface-glass rounded-[32px] p-6">
            <img
              src="https://images.unsplash.com/photo-1548199973-03cce0bbc87b?q=80&w=900&auto=format&fit=crop"
              alt="Happy pets"
              className="h-full w-full rounded-3xl object-cover"
            />
          </div>
        </section>

        <section className="grid gap-6 md:grid-cols-3">
          {[
            { title: 'Lost & Found', desc: 'Smart filters and location search to reunite pets quickly.' },
            { title: 'Adoption Hub', desc: 'Curated adopt listings with reviews and chat.' },
            { title: 'Live Tracking', desc: 'Follow the handoff in real time with map updates.' }
          ].map((card) => (
            <div key={card.title} className="surface-glass rounded-3xl p-6">
              <h3 className="text-lg font-semibold">{card.title}</h3>
              <p className="mt-3 text-sm text-black/70 dark:text-white/70">{card.desc}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
};

export default LandingPage;
