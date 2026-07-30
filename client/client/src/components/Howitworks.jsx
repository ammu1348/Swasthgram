function HowItWorks() {
  const steps = [
    {
      number: "01",
      title: "Register",
      desc: "Create your SwasthGram account in minutes."
    },
    {
      number: "02",
      title: "Book Appointment",
      desc: "Choose a doctor or ASHA worker nearby."
    },
    {
      number: "03",
      title: "Consult Online",
      desc: "Get video consultation from certified doctors."
    },
    {
      number: "04",
      title: "Receive Care",
      desc: "Get medicines, prescriptions and follow-up care."
    }
  ];

  return (
    <section className="py-20 bg-green-50">
      <div className="max-w-7xl mx-auto px-6">

        <h2 className="text-4xl font-bold text-center text-green-800">
          How SwasthGram Works
        </h2>

        <p className="text-center text-gray-600 mt-4 mb-12">
          Healthcare in just four simple steps.
        </p>

        <div className="grid md:grid-cols-4 gap-8">

          {steps.map((step) => (
            <div
              key={step.number}
              className="bg-white rounded-2xl shadow-lg p-8 text-center hover:-translate-y-2 transition"
            >
              <div className="text-5xl font-bold text-green-700">
                {step.number}
              </div>

              <h3 className="mt-4 text-2xl font-bold">
                {step.title}
              </h3>

              <p className="mt-3 text-gray-600">
                {step.desc}
              </p>
            </div>
          ))}

        </div>

      </div>
    </section>
  );
}

export default HowItWorks;