import { useState, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { HiOutlinePlus, HiOutlineTrash } from 'react-icons/hi';
import toast from 'react-hot-toast';
import { apiServices } from '../services/apiServices';
import PageTransition from '../components/PageTransition';
import AvailabilityCalendar from '../components/AvailabilityCalendar';

const ProfileEditor = () => {
  const queryClient = useQueryClient();

  const { data: profile, isLoading } = useQuery({
    queryKey: ['myProfile'],
    queryFn: async () => {
      const res = await apiServices.getProfile();
      return res.data.data.profile;
    }
  });

  const { register, handleSubmit, control, reset, formState: { isSubmitting } } = useForm({
    defaultValues: {
      title: '',
      bio: '',
      hourlyRate: '',
      location: { city: '', country: '' },
      skills: [],
      experience: []
    }
  });

  const { fields: skillFields, append: appendSkill, remove: removeSkill } = useFieldArray({ control, name: 'skills' });
  const { fields: expFields, append: appendExp, remove: removeExp } = useFieldArray({ control, name: 'experience' });

  useEffect(() => {
    if (profile) {
      reset({
        title: profile.title || '',
        bio: profile.bio || '',
        hourlyRate: profile.hourlyRate || '',
        location: profile.location || { city: '', country: '' },
        skills: profile.skills || [],
        experience: profile.experience || []
      });
    }
  }, [profile, reset]);

  const saveMutation = useMutation({
    mutationFn: (data) => profile ? apiServices.updateProfile(data) : apiServices.createProfile(data),
    onSuccess: () => {
      toast.success(profile ? 'Profile updated successfully!' : 'Profile created successfully!');
      queryClient.invalidateQueries(['myProfile']);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to save profile')
  });

  const onSubmit = (data) => saveMutation.mutate(data);

  if (isLoading) return <div className="min-h-screen pt-24 text-center">Loading profile...</div>;

  return (
    <PageTransition variant="fade">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="text-3xl font-bold text-surface-900 mb-8">Edit Profile</h1>
        
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
          {/* Basic Info */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-surface-200">
            <h2 className="text-xl font-bold text-surface-900 mb-6">Basic Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-surface-700 mb-1">Professional Title</label>
                <input {...register('title')} placeholder="e.g. Senior React Developer" className="w-full px-4 py-2 border border-surface-200 rounded-xl" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-surface-700 mb-1">Bio</label>
                <textarea {...register('bio')} rows={4} className="w-full px-4 py-2 border border-surface-200 rounded-xl resize-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1">Hourly Rate (₹)</label>
                <input type="number" {...register('hourlyRate')} className="w-full px-4 py-2 border border-surface-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1">City</label>
                <input {...register('location.city')} className="w-full px-4 py-2 border border-surface-200 rounded-xl" />
              </div>
            </div>
          </div>

          {/* Skills */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-surface-200">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-surface-900">Skills</h2>
              <button type="button" onClick={() => appendSkill({ name: '', level: 'Intermediate' })} className="text-sm font-semibold text-primary-600 flex items-center gap-1">
                <HiOutlinePlus className="w-4 h-4" /> Add Skill
              </button>
            </div>
            <div className="space-y-4">
              {skillFields.map((field, idx) => (
                <div key={field.id} className="flex gap-4 items-center">
                  <input {...register(`skills.${idx}.name`)} placeholder="Skill name" className="flex-1 px-4 py-2 border border-surface-200 rounded-xl" />
                  <select {...register(`skills.${idx}.level`)} className="w-40 px-4 py-2 border border-surface-200 rounded-xl">
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Expert">Expert</option>
                  </select>
                  <button type="button" onClick={() => removeSkill(idx)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg">
                    <HiOutlineTrash className="w-5 h-5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Experience */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-surface-200">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-surface-900">Experience</h2>
              <button type="button" onClick={() => appendExp({ role: '', company: '', startDate: '', current: false, desc: '' })} className="text-sm font-semibold text-primary-600 flex items-center gap-1">
                <HiOutlinePlus className="w-4 h-4" /> Add Experience
              </button>
            </div>
            <div className="space-y-6">
              {expFields.map((field, idx) => (
                <div key={field.id} className="p-4 border border-surface-100 rounded-xl bg-surface-50 relative">
                  <button type="button" onClick={() => removeExp(idx)} className="absolute top-4 right-4 p-2 text-red-500 hover:bg-red-50 rounded-lg">
                    <HiOutlineTrash className="w-5 h-5" />
                  </button>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pr-12">
                    <div>
                      <label className="block text-xs font-medium text-surface-700 mb-1">Job Title</label>
                      <input {...register(`experience.${idx}.role`)} className="w-full px-3 py-2 border border-surface-200 rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-surface-700 mb-1">Company</label>
                      <input {...register(`experience.${idx}.company`)} className="w-full px-3 py-2 border border-surface-200 rounded-lg" />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-surface-700 mb-1">Description</label>
                      <textarea {...register(`experience.${idx}.desc`)} rows={2} className="w-full px-3 py-2 border border-surface-200 rounded-lg resize-none" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <button type="submit" disabled={isSubmitting} className="px-8 py-3 gradient-primary text-white font-bold rounded-xl shadow-lg hover:opacity-90 transition disabled:opacity-50">
              {isSubmitting ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>

        <div className="mt-8">
          <AvailabilityCalendar />
        </div>
      </div>
    </PageTransition>
  );
};

export default ProfileEditor;
