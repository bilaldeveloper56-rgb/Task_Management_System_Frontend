import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import * as api from "../api/api";
import Input from "../components/Input";
import Button from "../components/Button";

export const ForgotPassword = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      email: "",
    },
  });

  const onSubmit = async (formData) => {
    setLoading(true);
    try {
      const response = await api.forgotPassword(formData);
      toast.success(response.message || "OTP code sent successfully!");
      // Redirect to reset password page, passing email in route state
      navigate("/reset-password", { state: { email: formData.email } });
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to request OTP code");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center sm:text-left">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 font-display">Forgot password?</h2>
        <p className="mt-1.5 text-xs font-semibold text-slate-400">
          Enter your email to receive a 6-digit OTP verification code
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

        <Button type="submit" className="w-full" isLoading={loading}>
          Send Verification Code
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

export default ForgotPassword;
