import { useState } from 'react';
import { useForm } from 'react-hook-form';
import FormField from '../../components/FormField';
import { getErrorMessage } from '../../api/axiosClient';
import { createDepartment, updateDepartment, type DepartmentInput } from '../../api/department.api';
import type { Department } from '../../types';

interface DepartmentFormProps {
  department: Department | null; // null = creating a new one
  onSaved: () => void;
  onCancel: () => void;
}

export default function DepartmentForm({ department, onSaved, onCancel }: DepartmentFormProps) {
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<DepartmentInput>({
    defaultValues: {
      name: department?.name ?? '',
      description: department?.description ?? '',
    },
  });

  const onSubmit = async (values: DepartmentInput) => {
    setServerError('');
    try {
      if (department) {
        await updateDepartment(department.documentId, values);
      } else {
        await createDepartment(values);
      }
      onSaved();
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {serverError && (
        <div className="app-alert-error">{serverError}</div>
      )}

      <FormField
        label="Department name"
        registration={register('name', {
          required: 'Name is required',
          setValueAs: (value: string) => value.trim(),
        })}
        error={errors.name}
      />

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">Description</label>
        <textarea
          {...register('description')}
          rows={3}
          className="app-input"
        />
      </div>

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="app-button-secondary"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="app-button-primary"
        >
          {isSubmitting ? 'Saving...' : department ? 'Save changes' : 'Create department'}
        </button>
      </div>
    </form>
  );
}