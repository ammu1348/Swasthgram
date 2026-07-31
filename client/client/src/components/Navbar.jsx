import { Link } from "react-router-dom";

function Navbar() {
  return (
    <nav className="sticky top-0 z-50 bg-green-700 shadow-lg">
      <div className="max-w-7xl mx-auto flex items-center justify-between px-8 py-4">

        {/* Logo */}
        <Link
          to="/"
          className="flex items-center gap-2 text-3xl font-bold text-white"
        >
          🌿 <span>SwasthGram</span>
        </Link>

        {/* Navigation */}
        <ul className="hidden md:flex items-center gap-10 text-white font-medium">
          <li><a href="#home">Home</a></li>
          <li><a href="#about">About</a></li>
          <li><a href="#features">Features</a></li>
          <li><a href="#contact">Contact</a></li>
        </ul>

        {/* Right Side */}
        <div className="flex items-center gap-4">

          <button className="bg-white text-green-700 px-5 py-2 rounded-lg font-semibold hover:bg-green-100 transition shadow-md">
            🌐 English
          </button>

          <Link to="/register">
            <button className="bg-green-500 text-white px-5 py-2 rounded-lg font-semibold hover:bg-green-600 transition shadow-md">
              Register
            </button>
          </Link>

          <Link to="/login">
            <button className="bg-yellow-400 text-green-900 px-5 py-2 rounded-lg font-semibold hover:bg-yellow-300 transition shadow-md">
              Login
            </button>
          </Link>

        </div>

      </div>
    </nav>
  );
}

export default Navbar;