import { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { HiOutlineX, HiOutlinePlus, HiOutlineTrash, HiOutlineCloudUpload } from 'react-icons/hi';
import { apiServices } from '../services/apiServices';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';

const CreateGigModal = ({ isOpen, onClose, onSuccess }) => {
  const { register, handleSubmit, control, reset, formState: { errors, isSubmitting }, watch, setValue } = useForm({
    defaultValues: {
      title: '',
      description: '',
      budgetMin: '',
      budgetMax: '',
      duration: '',
      requiredSkills: '',
      projectType: 'fixed',
      milestones: [{ name: '', amount: '', dueDate: '' }]
    }
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'milestones' });
  
  const [files, setFiles] = useState([]);

  const onSubmit = async (data) => {
    try {
      const formattedData = {
        ...data,
        status: 'Open',
        budgetMin: Number(data.budgetMin),
        budgetMax: Number(data.budgetMax),
        duration: Number(data.duration),
        requiredSkills: data.requiredSkills.split(',').map(s => s.trim()),
        milestones: data.milestones
          .filter(m => m.name && m.amount)
          .map(m => ({ ...m, amount: Number(m.amount) }))
      };

      const res = await apiServices.createGig(formattedData);
      
      // Upload files 
      if (files.length > 0 && res.data.data.gig._id) {
        for (const file of files) {
          const formData = new FormData();
          formData.append('file', file);
          await apiServices.api.post(`/gigs/${res.data.data.gig._id}/attachments`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
          });
        }
      }

      toast.success('Gig posted successfully!');
      reset();
      setFiles([]);
      onSuccess?.();
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || 'Failed to post gig');
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="absolute inset-0 bg-surface-900/40 backdrop-blur-sm"
          onClick={onClose}
        />
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
          className="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl flex flex-col max-h-[90vh]"
        >
          <div className="p-6 border-b border-surface-100 flex justify-between items-center shrink-0">
            <h2 className="text-2xl font-bold text-surface-900">Post a New Gig</h2>
            <button onClick={onClose} className="p-2 text-surface-400 hover:text-surface-600 rounded-full hover:bg-surface-100 transition">
              <HiOutlineX className="w-6 h-6" />
            </button>
          </div>

          <div className="p-6 overflow-y-auto">
            <form id="gig-form" onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-surface-700 mb-1">Gig Title</label>
                  <input {...register('title', { required: 'Title is required' })} className="w-full px-4 py-2 border border-surface-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 outline-none transition" />
                  {errors.title && <p className="text-red-500 text-sm mt-1">{errors.title.message}</p>}
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-surface-700 mb-1">Description</label>
                  <textarea {...register('description', { required: 'Description is required' })} rows={4} className="w-full px-4 py-2 border border-surface-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 outline-none transition resize-none" />
                </div>

                <div>
                  <label className="block text-sm font-medium text-surface-700 mb-1">Project Type</label>
                  <select {...register('projectType')} className="w-full px-4 py-2 bg-white border border-surface-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 outline-none transition">
                    <option value="fixed">Fixed Price</option>
                    <option value="hourly">Hourly Rate</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-surface-700 mb-1">Required Skills (Comma separated)</label>
                  <input {...register('requiredSkills', { required: 'Skills are required' })} placeholder="React, Node.js, Design" className="w-full px-4 py-2 border border-surface-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 outline-none transition" />
                </div>

                <div>
                  <label className="block text-sm font-medium text-surface-700 mb-1">Budget Range (Min)</label>
                  <input type="number" {...register('budgetMin', { required: 'Min budget required' })} className="w-full px-4 py-2 border border-surface-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 outline-none transition" />
                </div>

                <div>
                  <label className="block text-sm font-medium text-surface-700 mb-1">Budget Range (Max)</label>
                  <input type="number" {...register('budgetMax', { required: 'Max budget required' })} className="w-full px-4 py-2 border border-surface-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 outline-none transition" />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-surface-700 mb-1">Estimated Duration (Days)</label>
                  <input type="number" {...register('duration', { required: 'Duration is required' })} className="w-full px-4 py-2 border border-surface-200 rounded-xl focus:ring-primary-500 focus:border-primary-500 outline-none transition" />
                </div>
              </div>

              <div className="border-t border-surface-100 pt-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-bold text-surface-900">Milestones</h3>
                  <button type="button" onClick={() => append({ name: '', amount: '', dueDate: '' })} className="text-sm font-semibold text-primary-600 hover:text-primary-700 flex items-center gap-1">
                    <HiOutlinePlus className="w-4 h-4" /> Add Milestone
                  </button>
                </div>
                
                <div className="space-y-4">
                  {fields.map((field, index) => (
                    <div key={field.id} className="flex gap-4 items-start bg-surface-50 p-4 rounded-xl border border-surface-100">
                      <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-surface-600 mb-1">Milestone Name</label>
                          <input {...register(`milestones.${index}.name`, { required: true })} className="w-full px-3 py-1.5 border border-surface-200 rounded-lg text-sm" />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-surface-600 mb-1">Amount (₹)</label>
                          <input type="number" {...register(`milestones.${index}.amount`, { required: true })} className="w-full px-3 py-1.5 border border-surface-200 rounded-lg text-sm" />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-surface-600 mb-1">Due Date</label>
                          <input type="date" {...register(`milestones.${index}.dueDate`, { required: true })} className="w-full px-3 py-1.5 border border-surface-200 rounded-lg text-sm" />
                        </div>
                      </div>
                      {fields.length > 1 && (
                        <button type="button" onClick={() => remove(index)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg mt-5">
                          <HiOutlineTrash className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-surface-100 pt-6">
                <h3 className="text-lg font-bold text-surface-900 mb-2">Attachments</h3>
                <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-surface-300 rounded-xl hover:bg-surface-50 hover:border-primary-400 transition cursor-pointer">
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <HiOutlineCloudUpload className="w-8 h-8 text-surface-400 mb-2" />
                    <p className="text-sm text-surface-600 font-medium">Click to upload documents</p>
                  </div>
                  <input type="file" multiple className="hidden" onChange={(e) => setFiles(Array.from(e.target.files))} />
                </label>
                {files.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {files.map((file, i) => (
                      <span key={i} className="px-3 py-1 bg-surface-100 text-surface-700 text-sm rounded-lg flex items-center gap-2">
                        {file.name}
                        <button type="button" onClick={() => setFiles(files.filter((_, idx) => idx !== i))} className="text-surface-400 hover:text-red-500">&times;</button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

            </form>
          </div>

          <div className="p-6 border-t border-surface-100 flex justify-end gap-3 shrink-0 bg-surface-50 rounded-b-2xl">
            <button type="button" onClick={onClose} className="px-5 py-2 text-surface-700 font-semibold hover:bg-surface-200 rounded-xl transition">
              Cancel
            </button>
            <button type="submit" form="gig-form" disabled={isSubmitting} className="px-6 py-2 gradient-primary text-white font-semibold rounded-xl hover:opacity-90 transition disabled:opacity-50">
              {isSubmitting ? 'Posting...' : 'Post Gig'}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default CreateGigModal;
