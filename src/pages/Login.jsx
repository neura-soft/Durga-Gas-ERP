import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../firebase";
import { useNavigate } from "react-router-dom";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      await signInWithEmailAndPassword(auth, email, password);
      navigate("/dashboard");
    } catch (error) {
      alert("Invalid credentials");
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row">

      {/* Branding Section */}
      <div className="w-full md:w-1/2 bg-gradient-to-br from-blue-700 to-indigo-900 text-white flex items-center justify-center p-8 md:p-10">
        <div className="text-center md:text-left">
          <h1 className="text-3xl md:text-4xl font-bold mb-4">
            Pradeep Enterprises ERP
          </h1>
          <p className="text-base md:text-lg text-blue-100 max-w-md mx-auto md:mx-0">
            Smart Industrial Gas Cylinder Management System.
            Track inventory, dispatch, returns and operations —
            all in one place.
          </p>
        </div>
      </div>

      {/* Login Section */}
      <div className="flex w-full md:w-1/2 items-center justify-center bg-gray-100 p-6">

        <div className="bg-white shadow-2xl rounded-2xl p-8 md:p-10 w-full max-w-md">

          <h2 className="text-xl md:text-2xl font-bold text-gray-800 mb-6 text-center">
            Login to Dashboard
          </h2>

          <form onSubmit={handleLogin} className="space-y-5">

            <div>
              <label className="block text-sm text-gray-600 mb-1">
                Email
              </label>
              <input
                type="email"
                placeholder="admin@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border rounded-lg px-4 py-3 md:py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm text-gray-600 mb-1">
                Password
              </label>
              <input
                type="password"
                placeholder="********"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border rounded-lg px-4 py-3 md:py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 transition text-white py-3 md:py-2 rounded-lg font-semibold"
            >
              Sign In
            </button>

          </form>

          <p className="text-xs text-gray-400 text-center mt-6">
            © {new Date().getFullYear()} Neurasoft Technologies
          </p>

        </div>

      </div>
    </div>
  );
}

export default Login;