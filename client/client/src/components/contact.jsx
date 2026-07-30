function Contact() {
  return (
    <section
      id="contact"
      className="py-20 bg-gradient-to-r from-green-700 to-green-600 text-white"
    >
      <div className="max-w-6xl mx-auto px-6">

        <h2 className="text-4xl font-bold text-center">
          Contact Us
        </h2>

        <p className="text-center mt-4 text-green-100">
          Have questions? We'd love to hear from you.
        </p>

        <div className="grid md:grid-cols-2 gap-12 mt-14">

          {/* Left */}
          <div>
            <h3 className="text-2xl font-semibold mb-8">
              Get in Touch
            </h3>

            <p className="mb-5">📍 Bihar, India</p>
            <p className="mb-5">📞 +91 9876543210</p>
            <p>📧 support@swasthgram.in</p>
          </div>

          {/* Right */}
          <form className="space-y-5">

            <input
              type="text"
              placeholder="Your Name"
              className="w-full p-4 rounded-lg bg-white text-black placeholder-gray-500 outline-none focus:ring-2 focus:ring-yellow-300"
            />

            <input
              type="email"
              placeholder="Email"
              className="w-full p-4 rounded-lg bg-white text-black placeholder-gray-500 outline-none focus:ring-2 focus:ring-yellow-300"
            />

            <textarea
              rows="5"
              placeholder="Message"
              className="w-full p-4 rounded-lg bg-white text-black placeholder-gray-500 outline-none focus:ring-2 focus:ring-yellow-300"
            ></textarea>

            <button
              type="submit"
              className="bg-yellow-400 text-black px-8 py-3 rounded-lg font-bold hover:bg-yellow-300 transition"
            >
              Send Message
            </button>

          </form>

        </div>

      </div>
    </section>
  );
}

export default Contact;