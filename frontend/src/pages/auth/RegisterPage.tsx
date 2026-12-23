import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import {
  ArrowRight,
  CheckCircle2,
  Lock,
  Mail,
  Phone,
  Sparkles,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { BrandLogo, EmberButton, GlassCard } from '../../components/ui';

const registerSchema = z
  .object({
    fullName: z.string().min(2, 'Full name must be at least 2 characters'),
    email: z.string().email('Enter a valid email address'),
    phone: z.string().min(6, 'Enter a valid phone number').optional().or(z.literal('')),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(6, 'Confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register: registerAccount } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: RegisterForm) => {
    setSubmitting(true);
    try {
      const user = await registerAccount({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
        phone: values.phone || undefined,
      });
      toast.success(`Account created! Welcome, ${user.fullName}`);
      navigate('/portal');
    } catch (err: any) {
      toast.error(err.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070512] v30-grid-bg text-white flex flex-col lg:flex-row relative overflow-hidden">
      <div className="pointer-events-none fixed -top-32 -left-32 h-[440px] w-[440px] rounded-full bg-[#9200F5]/25 blur-[130px]" />
      <div className="pointer-events-none fixed -bottom-32 -right-32 h-[440px] w-[440px] rounded-full bg-[#FFB000]/15 blur-[130px]" />

      {/* Left Showcase */}
      <div className="hidden lg:flex lg:w-[46%] flex-col justify-between p-12 border-r border-white/[0.07] bg-gradient-to-br from-[#0E0922]/90 via-[#080515]/95 to-[#180C1C]/80">
        <Link to="/">
          <BrandLogo size="md" />
        </Link>

        <div className="space-y-6 max-w-md">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#9200F5]/35 bg-[#5900E8]/15 px-3.5 py-1.5 text-xs font-semibold text-[#D9B8FF]">
            <Sparkles className="h-3.5 w-3.5 text-[#FFB000]" />
            Skip the Waiting Room Forever
          </div>
          <h1 className="font-display text-4xl font-bold leading-tight">
            Your Digital Queue Pass, <span className="ember-text">Anywhere.</span>
          </h1>
          <ul className="space-y-3.5 text-sm text-slate-300">
            {[
              'Get instant digital tickets from your phone before arriving',
              'Watch your live queue position and estimated wait time',
              'Book confirmed appointments with 1-click check-in',
              'Receive real-time alerts the moment your counter calls you',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FFB000] mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-slate-400">
          SmartQueue · Queue Smarter. Save Time.
        </p>
      </div>

      {/* Right Form */}
      <div className="flex-1 flex items-center justify-center p-5 sm:p-8 lg:p-12">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden flex justify-center">
            <Link to="/">
              <BrandLogo size="md" />
            </Link>
          </div>

          <GlassCard className="p-6 sm:p-8">
            <div className="mb-6">
              <h2 className="font-display text-2xl font-bold text-white">Create Account</h2>
              <p className="mt-1 text-sm text-slate-400">
                Join SmartQueue to book appointments & track live queues
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Abdirahman Nur"
                    className="v30-input pl-10"
                    {...register('fullName')}
                  />
                </div>
                {errors.fullName && (
                  <p className="mt-1 text-xs text-rose-400">{errors.fullName.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <input
                    type="email"
                    placeholder="you@example.com"
                    className="v30-input pl-10"
                    {...register('email')}
                  />
                </div>
                {errors.email && (
                  <p className="mt-1 text-xs text-rose-400">{errors.email.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Phone Number (Optional)
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <input
                    type="tel"
                    placeholder="+252 61 555 0000"
                    className="v30-input pl-10"
                    {...register('phone')}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                    <input
                      type="password"
                      placeholder="••••••"
                      className="v30-input pl-10"
                      {...register('password')}
                    />
                  </div>
                  {errors.password && (
                    <p className="mt-1 text-xs text-rose-400">{errors.password.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                    Confirm
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                    <input
                      type="password"
                      placeholder="••••••"
                      className="v30-input pl-10"
                      {...register('confirmPassword')}
                    />
                  </div>
                  {errors.confirmPassword && (
                    <p className="mt-1 text-xs text-rose-400">{errors.confirmPassword.message}</p>
                  )}
                </div>
              </div>

              <EmberButton type="submit" loading={submitting} className="w-full mt-2" size="lg">
                Create Free Account
                <ArrowRight className="h-4 w-4" />
              </EmberButton>
            </form>

            <p className="mt-6 text-center text-xs text-slate-400">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-[#FFB000] hover:text-[#FF6500]">
                Sign In
              </Link>
            </p>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
