const AuthLayout = ({ children }) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-600 to-primary-800 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-2xl shadow-lg mb-4">
            <span className="text-3xl">💊</span>
          </div>
          <h1 className="text-3xl font-bold text-white">PulseMate</h1>
          <p className="text-primary-200 mt-1">Healthcare Appointment Platform</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          {children}
        </div>

        <p className="text-center text-primary-200 text-sm mt-6">
          © 2024 PulseMate. All rights reserved.
        </p>
      </div>
    </div>
  );
};

export default AuthLayout;
