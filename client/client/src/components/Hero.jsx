import { Suspense, lazy, useState } from "react";
import { Link } from "react-router-dom";
import hero from "../assets/hero.png";
import { isWebGLAvailable } from "./webgl";
import HeroErrorBoundary from "./HeroErrorBoundary";

// 3D hero is lazy-loaded so three.js only downloads when the landing
// page actually shows it — and only when this browser has WebGL.
const Hero3D = lazy(() => import("./Hero3D"));

function StaticHeroImage() {
  return (
    <img
      src={hero}
      alt="SwasthGram Hero"
      className="w-full max-w-xl drop-shadow-2xl hover:scale-105 transition duration-500"
    />
  );
}

function Hero() {
  // Checked once on mount: no WebGL -> static image, no 3D code loaded.
  const [webgl] = useState(() => isWebGLAvailable());

  return (
    <section
      id="home"
      className="bg-gradient-to-r from-green-50 via-green-100 to-white min-h-screen flex items-center"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-10 flex flex-col-reverse md:flex-row items-center justify-between gap-10">

        <div className="md:w-1/2">

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-green-800 leading-tight">
            Digital Healthcare <br />
            for Every Village
          </h1>

          <p className="mt-6 text-gray-700 text-lg leading-8">
            SwasthGram connects villagers, ASHA workers, doctors and
            government hospitals through one smart digital platform.
            Get healthcare services, telemedicine, health records and
            multilingual support—all in one place.
          </p>

          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              to="/register"
              className="inline-block bg-green-700 hover:bg-green-800 text-white px-6 py-3 rounded-lg font-semibold shadow-lg"
            >
              🚀 Get Started
            </Link>

            <a
              href="#features"
              className="inline-block border-2 border-green-700 text-green-700 hover:bg-green-700 hover:text-white px-6 py-3 rounded-lg font-semibold"
            >
              📖 Learn More
            </a>
          </div>

          {/* Honest capability highlights — only features that work
              today. No invented user/village/satisfaction numbers;
              real stats can replace these after launch. */}
          <div className="flex flex-wrap gap-6 mt-10 sm:gap-8">

            <div>
              <p className="text-3xl" aria-hidden="true">🩺</p>
              <p className="mt-1 font-semibold text-green-800">
                Verified Doctors
              </p>
              <p className="text-sm text-gray-600">
                Checked doctor profiles
              </p>
            </div>

            <div>
              <p className="text-3xl" aria-hidden="true">📅</p>
              <p className="mt-1 font-semibold text-green-800">
                Easy Booking
              </p>
              <p className="text-sm text-gray-600">
                Instant booking alerts
              </p>
            </div>

            <div>
              <p className="text-3xl" aria-hidden="true">🌐</p>
              <p className="mt-1 font-semibold text-green-800">
                Hindi + English
              </p>
              <p className="text-sm text-gray-600">
                Use in your language
              </p>
            </div>

            <div>
              <p className="text-3xl" aria-hidden="true">📋</p>
              <p className="mt-1 font-semibold text-green-800">
                Digital Records
              </p>
              <p className="text-sm text-gray-600">
                Reports in one place
              </p>
            </div>

          </div>

        </div>

        <div className="md:w-1/2 flex justify-center relative">
          {/* Fixed height so the 3D canvas never shifts the layout;
              the canvas is pointer-events: none and decorative, so the
              text and buttons always stay on top and tappable. */}
          <div className="w-full max-w-xl h-[380px] md:h-[520px] relative">
            {webgl ? (
              <HeroErrorBoundary fallback={<StaticHeroImage />}>
                <Suspense fallback={<StaticHeroImage />}>
                  <Hero3D />
                </Suspense>
              </HeroErrorBoundary>
            ) : (
              <StaticHeroImage />
            )}
          </div>
        </div>

      </div>
    </section>
  );
}

export default Hero;
