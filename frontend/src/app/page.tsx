
import Link from "next/link";

import {
  Sparkles,
  CookingPot,
  Wrench,
  Zap,
  Baby,
  ArrowUpRight,
  MapPin,
  BrainCircuit,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";

const services = [
  {
    name: "Cleaning",
    icon: Sparkles,
    description: "A cleaner, happier home.",
  },
  {
    name: "Cooking",
    icon: CookingPot,
    description: "Fresh meals, every day.",
  },
  {
    name: "Plumbing",
    icon: Wrench,
    description: "Fix leaks and plumbing issues.",
  },
  {
    name: "Electrical Work",
    icon: Zap,
    description: "Electrical repair services.",
  },
  {
    name: "Babysitting",
    icon: Baby,
    description: "Explore childcare services.",
  },
];

export default function HomePage() {
  return (
    <div>
      <section className="max-w-7xl mx-auto px-6 py-20 md:py-28 grid md:grid-cols-2 gap-16 items-center">

        <div>
          <div className="inline-flex items-center gap-2 bg-green-100 text-green-800 rounded-full px-4 py-2 text-sm mb-8">
            <MapPin size={15} />
            Prototype for Dehradun
          </div>

          <h1 className="text-6xl md:text-7xl font-bold tracking-tight leading-[1.05]">
            Local help.
            <br />

            <span className="text-green-800">
              Smarter choices.
            </span>
          </h1>

          <p className="mt-7 text-lg text-stone-600 max-w-lg leading-relaxed">
            Discover local service professionals through
            a marketplace designed around intelligent
            recommendations and convenient booking.
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <Link
              href="/dashboard"
              className="bg-green-800 text-white px-7 py-4 rounded-xl flex items-center gap-3 font-medium"
            >
              Find a service
              <ArrowRight size={19} />
            </Link>

            <Link
              href="#how-it-works"
              className="border border-stone-300 px-7 py-4 rounded-xl font-medium"
            >
              How it works
            </Link>
          </div>

          <p className="text-xs text-stone-500 mt-6">
            Academic prototype using simulated service providers.
          </p>
        </div>

        <div className="bg-green-100 rounded-3xl p-8 md:p-12">

          <div className="flex items-center gap-3 mb-8">
            <div className="bg-green-800 text-white p-3 rounded-xl">
              <BrainCircuit size={28} />
            </div>

            <div>
              <h2 className="font-bold text-xl">
                Intelligent matching
              </h2>

              <p className="text-sm text-green-800">
                Designed for your everyday needs
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {[
              "Find services in your locality",
              "Compare worker experience and ratings",
              "Get personalized recommendations",
            ].map((item, i) => (
              <div
                key={item}
                className="bg-white rounded-xl p-5 flex items-center gap-4"
              >
                <span className="bg-green-100 text-green-800 rounded-full w-9 h-9 flex items-center justify-center font-bold">
                  {i + 1}
                </span>

                <p className="font-medium">{item}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="services"
        className="max-w-7xl mx-auto px-6 py-16"
      >
        <p className="text-green-800 font-semibold text-sm">
          OUR SERVICES
        </p>

        <h2 className="text-4xl font-bold mt-3 mb-10">
          What can we help you with?
        </h2>

        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">

          {services.map((service) => {
            const Icon = service.icon;

            return (
              <Link
                href="/dashboard"
                key={service.name}
                className="group bg-white border border-stone-200 rounded-2xl p-6 hover:border-green-700 transition"
              >
                <div className="flex justify-between mb-7">
                  <Icon
                    size={30}
                    className="text-green-800"
                  />

                  <ArrowUpRight
                    size={18}
                    className="text-stone-400 group-hover:text-green-800"
                  />
                </div>

                <h3 className="font-bold text-lg">
                  {service.name}
                </h3>

                <p className="text-sm text-stone-500 mt-2">
                  {service.description}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      <section
        id="how-it-works"
        className="bg-[#17211b] text-white mt-16 py-20"
      >
        <div className="max-w-7xl mx-auto px-6">

          <h2 className="text-4xl font-bold mb-12">
            Built to make local services simpler.
          </h2>

          <div className="grid md:grid-cols-3 gap-10">
            <div>
              <MapPin
                size={32}
                className="text-green-300 mb-5"
              />

              <h3 className="text-xl font-semibold">
                Hyperlocal discovery
              </h3>

              <p className="text-stone-400 mt-3">
                Find service providers based on your
                locality and service requirements.
              </p>
            </div>

            <div>
              <BrainCircuit
                size={32}
                className="text-green-300 mb-5"
              />

              <h3 className="text-xl font-semibold">
                Machine learning
              </h3>

              <p className="text-stone-400 mt-3">
                Our trained recommendation model
                considers multiple worker performance
                indicators.
              </p>
            </div>

            <div>
              <ShieldCheck
                size={32}
                className="text-green-300 mb-5"
              />

              <h3 className="text-xl font-semibold">
                Secure accounts
              </h3>

              <p className="text-stone-400 mt-3">
                Database-backed authentication and
                role-based access control.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="max-w-7xl mx-auto px-6 py-8 flex flex-wrap justify-between gap-4 text-sm text-stone-500">
        <span>© 2026 Helply.</span>

        <span>AI-Powered Hyperlocal Service Marketplace</span>
      </footer>
    </div>
  );
}
