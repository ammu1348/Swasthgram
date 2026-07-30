function Navbar() {
  return (
    <nav className="sticky top-0 z-50 bg-green-700 shadow-lg">
      <div className="max-w-7xl mx-auto flex items-center justify-between px-8 py-4">

        {/* Logo */}
        <a
          href="#home"
          className="flex items-center gap-2 text-3xl font-bold text-white"
        >
          🌿 <span>SwasthGram</span>
        </a>

        {/* Navigation */}
        <ul className="hidden md:flex items-center gap-10 text-white font-medium">
          <li>
            <a
              href="#home"
              className="hover:text-green-200 hover:underline underline-offset-8 transition"
            >
              Home
            </a>
          </li>

          <li>
            <a
              href="#about"
              className="hover:text-green-200 hover:underline underline-offset-8 transition"
            >
              About
            </a>
          </li>

          <li>
            <a
              href="#features"
              className="hover:text-green-200 hover:underline underline-offset-8 transition"
            >
              Features
            </a>
          </li>

          <li>
            <a
              href="#dashboard"
              className="hover:text-green-200 hover:underline underline-offset-8 transition"
            >
              Dashboard
            </a>
          </li>

          <li>
            <a
              href="#contact"
              className="hover:text-green-200 hover:underline underline-offset-8 transition"
            >
              Contact
            </a>
          </li>
        </ul>

        {/* Right Side */}
        <div className="flex items-center gap-4">

          <button className="bg-white text-green-700 px-5 py-2 rounded-lg font-semibold hover:bg-green-100 transition shadow-md">
            🌐 English
          </button>

          <button className="bg-yellow-400 text-green-900 px-5 py-2 rounded-lg font-semibold hover:bg-yellow-300 transition shadow-md">
            Login
          </button>

        </div>

      </div>
    </nav>
  );
}

export default Navbar;