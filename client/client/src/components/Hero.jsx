import hero from "../assets/hero.png";

function Hero() {
  return (
    <section
      id="home"
      className="bg-gradient-to-r from-green-50 via-green-100 to-white min-h-screen flex items-center"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-10 flex flex-col-reverse md:flex-row items-center justify-between gap-10">

        <div className="md:w-1/2">

          <h1 className="text-5xl md:text-6xl font-bold text-green-800 leading-tight">
            Digital Healthcare <br />
            for Every Village
          </h1>

          <p className="mt-6 text-gray-700 text-lg leading-8">
            SwasthGram connects villagers, ASHA workers, doctors and
            government hospitals through one smart digital platform.
            Get healthcare services, telemedicine, health records and
            multilingual support—all in one place.
          </p>

          <div className="mt-8 flex gap-4">
            <button className="bg-green-700 hover:bg-green-800 text-white px-6 py-3 rounded-lg font-semibold shadow-lg">
              🚀 Get Started
            </button>

            <button className="border-2 border-green-700 text-green-700 hover:bg-green-700 hover:text-white px-6 py-3 rounded-lg font-semibold">
              📖 Learn More
            </button>
          </div>

          <div className="flex flex-wrap gap-8 mt-10">

            <div>
              <h2 className="text-3xl font-bold text-green-700">500+</h2>
              <p className="text-gray-600">Villages</p>
            </div>

            <div>
              <h2 className="text-3xl font-bold text-green-700">200+</h2>
              <p className="text-gray-600">ASHA Workers</p>
            </div>

            <div>
              <h2 className="text-3xl font-bold text-green-700">24/7</h2>
              <p className="text-gray-600">Telemedicine</p>
            </div>

            <div>
              <h2 className="text-3xl font-bold text-green-700">98%</h2>
              <p className="text-gray-600">Patient Satisfaction</p>
            </div>

          </div>

        </div>

        <div className="md:w-1/2 flex justify-center">
          <img
            src={hero}
            alt="SwasthGram Hero"
            className="w-full max-w-xl drop-shadow-2xl hover:scale-105 transition duration-500"
          />
        </div>

      </div>
    </section>
  );
}

export default Hero;