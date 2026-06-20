import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { register as registerUser } from "../redux/authSlice";
import Input from "../components/Input";
import Button from "../components/Button";

export const Register = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  const onSubmit = async (formData) => {
    setLoading(true);
    try {
      const response = await dispatch(registerUser(formData)).unwrap();
      toast.success(response.message || "Registration successful! Please login.");
      navigate("/login");
    } catch (error) {
      toast.error(error || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center sm:text-left">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Create your account</h2>
        <p className="mt-1.5 text-xs font-semibold text-slate-400">
          Get started with your collaborative project workspace
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Full Name"
          type="text"
          name="name"
          placeholder="John Doe"
          error={errors.name?.message}
          required
          {...register("name", {
            required: "Name is required",
            minLength: {
              value: 3,
              message: "Name must be at least 3 characters",
            },
          })}
        />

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
          label="Password"
          type="password"
          name="password"
          placeholder="••••••••"
          error={errors.password?.message}
          required
          {...register("password", {
            required: "Password is required",
            minLength: {
              value: 6,
              message: "Password must be at least 6 characters",
            },
          })}
        />

        <Button type="submit" className="w-full" isLoading={loading}>
          Register Account
        </Button>
      </form>

      <div className="text-center text-xs font-semibold text-slate-400">
        Already have an account?{" "}
        <Link to="/login" className="font-bold text-blue-600 hover:text-blue-700 hover:underline">
          Sign In
        </Link>
      </div>
    </div>
  );
};

export default Register;
