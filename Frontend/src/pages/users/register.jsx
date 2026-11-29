import { Link } from "react-router-dom";
import UserForm from '../../components/UserForm';
import { ArrowLeft, Music2 } from 'lucide-react';
import { motion } from 'framer-motion';

const Register = () => {
  return (
    <div className="min-h-full flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md"
      >
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 bg-sphere-accent">
            <Music2 size={24} strokeWidth={1.5} style={{ color: 'var(--sphere-accent-ink)' }} />
          </div>
          <h1 className="page-title">Create account</h1>
        </div>

        <div className="card p-6">
          <UserForm />
          <p className="text-center text-sm text-sphere-subtext mt-4">
            Already registered?{' '}
            <Link to="/users/login" className="text-sphere-accent-text hover:underline font-medium">Sign in</Link>
          </p>
        </div>

        <div className="mt-4 text-center">
          <Link to="/" className="inline-flex items-center gap-2 text-sphere-faded hover:text-sphere-text transition-colors text-sm">
            <ArrowLeft size={16} strokeWidth={1.5} />
            Back to home
          </Link>
        </div>
      </motion.div>
    </div>
  );
};

export default Register;
