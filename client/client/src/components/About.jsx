function About() {
  return (
    <section
      id="about"
      className="bg-white py-20 px-6"
    >
      <div className="max-w-7xl mx-auto text-center">

        <h2 className="text-4xl font-bold text-green-800">
          About SwasthGram
        </h2>

        <p className="mt-6 text-gray-600 text-lg max-w-3xl mx-auto leading-8">
          SwasthGram is a digital healthcare platform designed for rural India.
          It connects villagers, ASHA workers, doctors and government hospitals
          through telemedicine, digital health records, multilingual support
          and emergency healthcare services.
        </p>

        <div className="grid md:grid-cols-3 gap-8 mt-14">

          <div className="bg-green-50 p-8 rounded-2xl shadow-md">
            <h3 className="text-2xl font-bold text-green-700">
              👩‍⚕️ ASHA Workers
            </h3>
            <p className="mt-3 text-gray-600">
              Manage village health data and connect patients with doctors.
            </p>
          </div>

          <div className="bg-green-50 p-8 rounded-2xl shadow-md">
            <h3 className="text-2xl font-bold text-green-700">
              📱 Telemedicine
            </h3>
            <p className="mt-3 text-gray-600">
              Video consultation with doctors without travelling long distances.
            </p>
          </div>

          <div className="bg-green-50 p-8 rounded-2xl shadow-md">
            <h3 className="text-2xl font-bold text-green-700">
              🌐 Multilingual
            </h3>
            <p className="mt-3 text-gray-600">
              Support for Hindi, Tamil and regional languages.
            </p>
          </div>

        </div>
      </div>
    </section>
  );
}

export default About;