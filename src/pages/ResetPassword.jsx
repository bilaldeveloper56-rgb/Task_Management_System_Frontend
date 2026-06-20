import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";
import * as api from "../api/api";
import Input from "../components/Input";
import Button from "../components/Button";

export const ResetPassword = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  // Grab email from navigation state (if redirected from forgot-password)
  const defaultEmail = location.state?.email || "";

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      email: defaultEmail,
      otp: "",
      newPassword: "",
    },
  });

  const onSubmit = async (formData) => {
    setLoading(true);
    try {
      const response = await api.resetPassword(formData);
      toast.success(response.message || "Password reset successful! Please login.");
      navigate("/login");
    } catch (error) {
      toast.error(error.response?.data?.message || "Invalid or expired OTP code");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center sm:text-left">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Reset Password</h2>
        <p className="mt-1.5 text-xs font-semibold text-slate-400">
          Enter the 6-digit OTP code sent to your email and your new password
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Email Address"
          type="email"
          name="email"
          placeholder="name@company.com"
          error={errors.email?.message}
          required
          {...register("email", {
            required: "Email is required",
            pattern: {
              value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
              message: "Invalid email address",
            },
          })}
        />

        <Input
          label="6-Digit OTP Code"
          type="text"
          name="otp"
          placeholder="123456"
          maxLength={6}
          error={errors.otp?.message}
          required
          {...register("otp", {
            required: "OTP is required",
            pattern: {
              value: /^\d{6}$/,
              message: "OTP must be exactly 6 digits",
            },
          })}
        />

        <Input
          label="New Password"
          type="password"
          name="newPassword"
          placeholder="••••••••"
          error={errors.newPassword?.message}
          required
          {...register("newPassword", {
            required: "New password is required",
            minLength: {
              value: 6,
              message: "Password must be at least 6 characters",
            },
          })}
        />

        <Button type="submit" className="w-full" isLoading={loading}>
          Reset Password
        </Button>
      </form>

      <div className="text-center text-xs font-semibold text-slate-400">
        Back to{" "}
        <Link to="/login" className="font-bold text-blue-600 hover:text-blue-700 hover:underline">
          Sign In
        </Link>
      </div>
    </div>
  );
};

export default ResetPassword;
