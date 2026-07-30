function Features() {
  const features = [
    {
      icon: "🩺",
      title: "Telemedicine",
      desc: "Consult certified doctors online without travelling."
    },
    {
      icon: "👩‍⚕️",
      title: "ASHA Worker",
      desc: "Manage village health records digitally."
    },
    {
      icon: "📋",
      title: "Digital Health Records",
      desc: "Secure health history accessible anytime."
    },
    {
      icon: "🚑",
      title: "Emergency Support",
      desc: "Quick ambulance and emergency assistance."
    },
    {
      icon: "🌐",
      title: "Multilingual",
      desc: "Available in Hindi, English and regional languages."
    },
    {
      icon: "💊",
      title: "Medicine Delivery",
      desc: "Get medicines delivered from nearby health centers."
    }
  ];

  return (
    <section
      id="features"
      className="py-20 bg-white"
    >
      <div className="max-w-7xl mx-auto px-6">

        <h2 className="text-4xl font-bold text-center text-green-800">
          Our Features
        </h2>

        <p className="text-center text-gray-600 mt-4 mb-14">
          Everything needed for smart rural healthcare in one platform.
        </p>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">

          {features.map((item, index) => (
            <div
              key={index}
              className="bg-green-50 rounded-2xl p-8 shadow-md hover:shadow-xl hover:-translate-y-2 transition duration-300"
            >
              <div className="text-5xl mb-4">
                {item.icon}
              </div>

              <h3 className="text-2xl font-bold text-green-700">
                {item.title}
              </h3>

              <p className="mt-4 text-gray-600">
                {item.desc}
              </p>
            </div>
          ))}

        </div>

      </div>
    </section>
  );
}

export default Features;