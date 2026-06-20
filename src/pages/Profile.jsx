import React, { useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useForm } from "react-hook-form";
import { UploadCloud, UserCheck, ShieldAlert, KeyRound, Loader2, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import * as api from "../api/api";
import { updateProfile, updateAvatar } from "../redux/authSlice";
import Input from "../components/Input";
import Button from "../components/Button";

export const Profile = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  // States
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar?.url || null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  // Forms
  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    formState: { errors: profileErrors },
  } = useForm({
    defaultValues: {
      name: user?.name || "",
    },
  });

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPassword,
    formState: { errors: passwordErrors },
  } = useForm({
    defaultValues: {
      oldPassword: "",
      newPassword: "",
    },
  });

  // Handle Avatar Preview
  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // Upload Avatar File
  const handleAvatarUpload = async () => {
    if (!avatarFile) {
      toast.error("Please select an avatar image first");
      return;
    }

    const formData = new FormData();
    formData.append("avatar", avatarFile);

    setIsUploading(true);
    setUploadProgress(0);

    try {
      await dispatch(
        updateAvatar({
          formData,
          onUploadProgress: (progressEvent) => {
            const pct = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(pct);
          },
        })
      ).unwrap();
      toast.success("Avatar updated successfully!");
      setAvatarFile(null);
    } catch (err) {
      toast.error(err || "Failed to upload avatar");
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  // Update Profile Name
  const onUpdateProfileName = async (data) => {
    setProfileLoading(true);
    try {
      await dispatch(updateProfile(data)).unwrap();
      toast.success("Name updated successfully!");
    } catch (err) {
      toast.error(err || "Failed to update profile name");
    } finally {
      setProfileLoading(false);
    }
  };

  // Change Password
  const onChangeUserPassword = async (data) => {
    setPasswordLoading(true);
    try {
      await api.changePassword(data);
      toast.success("Password changed successfully!");
      resetPassword();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to change password");
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Page Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 font-display">Account Settings</h2>
        <p className="text-xs font-semibold text-slate-400">
          Manage your personal information, profile photo, and password settings.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
        {/* Left Col: Avatar photo uploader */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col items-center text-center space-y-4">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Profile Picture</h3>
          
          <div className="relative h-28 w-28 rounded-full overflow-hidden border-2 border-slate-200 bg-slate-50 flex items-center justify-center">
            {avatarPreview ? (
              <img src={avatarPreview} alt={user?.name} className="h-full w-full object-cover" />
            ) : (
              <div className="text-2xl font-bold text-blue-600">
                {user?.name?.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>

          <div className="w-full">
            <label className="flex cursor-pointer w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors">
              <UploadCloud className="h-4 w-4 text-slate-400" />
              <span>Choose Photo</span>
              <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
            </label>
          </div>

          {avatarFile && (
            <Button
              variant="primary"
              onClick={handleAvatarUpload}
              isLoading={isUploading}
              className="w-full text-xs"
            >
              Upload Picture
            </Button>
          )}

          {/* Upload Progress Bar */}
          {isUploading && (
            <div className="w-full space-y-1">
              <div className="flex items-center justify-between text-[9px] font-bold text-blue-600">
                <span>Uploading...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="h-1 w-full rounded-full bg-blue-50 overflow-hidden">
                <div
                  className="h-full bg-blue-600 transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 w-full text-left space-y-1">
            <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase">
              <ShieldAlert className="h-3.5 w-3.5 text-slate-400" />
              <span>Security Access</span>
            </div>
            <p className="text-xs font-semibold text-slate-800 capitalize">
              Role: {user?.role?.replace("_", " ")}
            </p>
            <p className="text-[10px] font-semibold text-slate-400 truncate">
              {user?.email}
            </p>
          </div>
        </div>

        {/* Right Col: Details Form and Password Form */}
        <div className="md:col-span-2 space-y-6">
          {/* Form: General info */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2 flex items-center gap-1.5">
              <UserCheck className="h-4.5 w-4.5 text-slate-400" />
              <span>Basic Information</span>
            </h3>

            <form onSubmit={handleProfileSubmit(onUpdateProfileName)} className="space-y-4">
              <Input
                label="Full Name"
                name="name"
                required
                error={profileErrors.name?.message}
                {...registerProfile("name", {
                  required: "Name is required",
                  minLength: {
                    value: 3,
                    message: "Name must be at least 3 characters",
                  },
                })}
              />

              <Button type="submit" variant="primary" isLoading={profileLoading} className="text-xs">
                Save Changes
              </Button>
            </form>
          </div>

          {/* Form: Password Change */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2 flex items-center gap-1.5">
              <KeyRound className="h-4.5 w-4.5 text-slate-400" />
              <span>Change Password</span>
            </h3>

            <form onSubmit={handlePasswordSubmit(onChangeUserPassword)} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Old Password"
                  type="password"
                  name="oldPassword"
                  placeholder="••••••••"
                  required
                  error={passwordErrors.oldPassword?.message}
                  {...registerPassword("oldPassword", {
                    required: "Old password is required",
                  })}
                />

                <Input
                  label="New Password"
                  type="password"
                  name="newPassword"
                  placeholder="••••••••"
                  required
                  error={passwordErrors.newPassword?.message}
                  {...registerPassword("newPassword", {
                    required: "New password is required",
                    minLength: {
                      value: 6,
                      message: "Password must be at least 6 characters",
                    },
                  })}
                />
              </div>

              <Button type="submit" variant="primary" isLoading={passwordLoading} className="text-xs">
                Change Password
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
