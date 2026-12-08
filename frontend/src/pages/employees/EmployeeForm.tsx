import { useEffect, useState, type ChangeEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { getErrorMessage } from '../../api/axiosClient';
import { getDepartments } from '../../api/department.api';
import { getUnlinkedUsers } from '../../api/userAdmin.api';
import {
    createEmployee,
    getEmployee,
    updateEmployee,
    uploadImage,
    type EmployeePayload,
} from '../../api/employee.api';
import Avatar from '../../components/Avatar';
import FormField from '../../components/FormField';
import PageHeading from '../../components/PageHeading';
import { useAuth } from '../../hooks/useAuth';
import type { Department, MediaFile, UnlinkedUser } from '../../types';

const MAX_IMAGE_MB = 2;
const PROFILE_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const selectClass = 'app-input';

interface FormValues {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    designation: string;
    salary: string; // kept as text in the input, converted on submit
    joiningDate: string;
    status: 'active' | 'inactive';
    departmentId: string;
    userDocumentId: string;
}

export default function EmployeeForm() {
    const { id } = useParams<{ id: string }>(); // present when editing
    const navigate = useNavigate();
    const { user, hasRole, refreshProfile } = useAuth();

    // An "Employee" role user can only edit their own limited profile
    const isSelfEdit = hasRole('Employee');

    const [departments, setDepartments] = useState<Department[]>([]);
    const [unlinkedUsers, setUnlinkedUsers] = useState<UnlinkedUser[]>([]);
    const [usersLoading, setUsersLoading] = useState(false);
    const [loading, setLoading] = useState(!!id);
    const [serverError, setServerError] = useState('');

    const [currentPhoto, setCurrentPhoto] = useState<MediaFile | null>(null);
    const [photoFile, setPhotoFile] = useState<File | null>(null);
    const [preview, setPreview] = useState('');
    const [fileError, setFileError] = useState('');

    const {
        register,
        handleSubmit,
        reset,
        setValue,
        watch,
        formState: { errors, isSubmitting },
    } = useForm<FormValues>({
        defaultValues: {
            firstName: '',
            lastName: '',
            email: '',
            phone: '',
            designation: '',
            salary: '',
            joiningDate: new Date().toISOString().slice(0, 10),
            status: 'active',
            departmentId: '',
            userDocumentId: '',
        },
    });

    useEffect(() => {
        getDepartments()
            .then(setDepartments)
            .catch(() => setDepartments([]));
    }, []);

    useEffect(() => {
        if (id || isSelfEdit) return;
        let ignore = false;
        setUsersLoading(true);
        getUnlinkedUsers()
            .then((users) => {
                if (!ignore) setUnlinkedUsers(users);
            })
            .catch((err) => {
                if (!ignore) setServerError(getErrorMessage(err));
            })
            .finally(() => {
                if (!ignore) setUsersLoading(false);
            });
        return () => {
            ignore = true;
        };
    }, [id, isSelfEdit]);

    // Load the employee when editing
    useEffect(() => {
        if (!id) return;
        let ignore = false;

        getEmployee(id)
            .then((employee) => {
                if (ignore) return;

                if (isSelfEdit && user?.employee?.documentId !== employee.documentId) {
                    navigate('/unauthorized', { replace: true });
                    return;
                }

                reset({
                    firstName: employee.firstName,
                    lastName: employee.lastName,
                    email: employee.email,
                    phone: employee.phone ?? '',
                    designation: employee.designation,
                    salary: employee.salary?.toString() ?? '',
                    joiningDate: employee.joiningDate,
                   status: employee.employmentStatus,
                    departmentId: employee.department?.documentId ?? '',
                    userDocumentId: '',
                });
                setCurrentPhoto(employee.photo ?? null);
            })
            .catch((err) => {
                if (!ignore) setServerError(getErrorMessage(err));
            })
            .finally(() => {
                if (!ignore) setLoading(false);
            });

        return () => {
            ignore = true;
        };
    }, [id, isSelfEdit, user, navigate, reset]);

    // Free the temporary preview URL when it changes or the page closes
    useEffect(() => {
        return () => {
            if (preview) URL.revokeObjectURL(preview);
        };
    }, [preview]);

    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        setFileError('');
        if (!file) return;

        if (!PROFILE_IMAGE_TYPES.has(file.type)) {
            setPhotoFile(null);
            setPreview('');
            setFileError('Please choose a JPG, PNG, or WEBP image');
            return;
        }
        if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
            setPhotoFile(null);
            setPreview('');
            setFileError(`Image must be smaller than ${MAX_IMAGE_MB} MB`);
            return;
        }

        setPhotoFile(file);
        setPreview(URL.createObjectURL(file));
    };

    const onSubmit = async (values: FormValues) => {
        setServerError('');
        try {
            // Step 1: upload the photo (if a new one was chosen)
            let photo: Pick<EmployeePayload, 'photo'> = {};
            if (photoFile) {
                const uploaded = await uploadImage(photoFile);
                photo = { photo: uploaded.documentId };
            }

            // Step 2: save the employee
            const payload: EmployeePayload = isSelfEdit
                ? {
                    firstName: values.firstName,
                    lastName: values.lastName,
                    phone: values.phone,
                    ...photo,
                }
                : {
                    firstName: values.firstName,
                    lastName: values.lastName,
                    email: values.email,
                    phone: values.phone,
                    designation: values.designation,
                    salary: values.salary === '' ? null : Number(values.salary),
                    joiningDate: values.joiningDate,
                    employmentStatus: values.status,
                    department: values.departmentId || null,
                    ...(values.userDocumentId ? { user: values.userDocumentId } : {}),
                    ...photo,
                };

            const saved = id ? await updateEmployee(id, payload) : await createEmployee(payload);
            if (saved.documentId === user?.employee?.documentId) await refreshProfile();
            navigate(`/employees/${saved.documentId}`);
        } catch (err) {
            setServerError(getErrorMessage(err));
        }
    };

    if (loading) return <p className="text-slate-500">Loading...</p>;

    return (
        <div className="mx-auto max-w-4xl space-y-6">
            <PageHeading
                title={id ? (isSelfEdit ? 'Edit my profile' : 'Edit employee') : 'Add employee'}
                description={
                    id
                        ? isSelfEdit
                            ? 'Update your first name, last name, phone, and profile photo.'
                            : 'Update employee profile details.'
                        : 'Add a new person to your organization.'
                }
            />

            <form onSubmit={handleSubmit(onSubmit)} className="app-card space-y-6 p-5 sm:p-7">
                {serverError && (
                    <div className="app-alert-error">{serverError}</div>
                )}

                {/* Photo */}
                <div className="flex items-center gap-4">
                    {preview ? (
                        <img src={preview} alt="Preview" className="h-20 w-20 rounded-full object-cover" />
                    ) : (
                        <Avatar
                            photo={currentPhoto}
                            firstName={watch('firstName')}
                            lastName={watch('lastName')}
                            size={80}
                        />
                    )}
                    <div>
                        <label htmlFor="profile-photo" className="mb-1 block text-sm font-medium text-slate-700">
                            Profile photo
                        </label>
                        <input
                            id="profile-photo"
                            type="file"
                            accept=".jpg,.jpeg,.png,.webp"
                            onChange={handleFileChange}
                            className="block text-sm text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:font-medium file:text-indigo-700 hover:file:bg-indigo-100"
                        />
                        {fileError && <p className="mt-1 text-xs text-red-600">{fileError}</p>}
                        <p className="mt-1 text-xs text-slate-500">JPG, PNG or WEBP, up to {MAX_IMAGE_MB} MB</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <FormField
                        label="First name"
                        registration={register('firstName', { required: 'First name is required' })}
                        error={errors.firstName}
                    />
                    <FormField
                        label="Last name"
                        registration={register('lastName', { required: 'Last name is required' })}
                        error={errors.lastName}
                    />
                    <FormField label="Phone" registration={register('phone')} error={errors.phone} />

                    {/* Fields only Admin / HR can change */}
                    {!isSelfEdit && (
                        <>
                            <FormField
                                label="Email"
                                type="email"
                                registration={register('email', {
                                    required: 'Email is required',
                                    pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' },
                                })}
                                error={errors.email}
                            />
                            {!id && (
                                <div>
                                    <label className="mb-1 block text-sm font-medium text-slate-700">
                                        Link existing user account <span className="text-red-600">*</span>
                                    </label>
                                    <select
                                        {...register('userDocumentId', {
                                            required: 'Select an existing user account to link',
                                        })}
                                        className={selectClass}
                                        disabled={usersLoading}
                                        onChange={(event) => {
                                            setValue('userDocumentId', event.target.value, {
                                                shouldValidate: true,
                                                shouldDirty: true,
                                            });
                                            const selected = unlinkedUsers.find(
                                                (account) => account.documentId === event.target.value
                                            );
                                            if (selected) {
                                                setValue('email', selected.email, { shouldValidate: true });
                                                if (selected.phone) setValue('phone', selected.phone);
                                            }
                                        }}
                                    >
                                        <option value="" disabled>
                                            {usersLoading ? 'Loading accounts...' : 'Select an existing user...'}
                                        </option>
                                        {unlinkedUsers.map((account) => (
                                            <option key={account.documentId} value={account.documentId}>
                                                {account.username} ({account.email})
                                            </option>
                                        ))}
                                    </select>
                                    {!usersLoading && unlinkedUsers.length === 0 && (
                                        <p className="mt-1 text-xs text-slate-500">
                                            No verified, unlinked user accounts are available. The user must verify their phone before HR/Admin can create the employee profile.
                                        </p>
                                    )}
                                    {errors.userDocumentId && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {errors.userDocumentId.message}
                                        </p>
                                    )}
                                    <p className="mt-1 text-xs text-slate-500">
                                        Select the user who should be linked to this employee. Their email and phone will be filled in automatically.
                                    </p>
                                </div>
                            )}
                            <FormField
                                label="Designation"
                                registration={register('designation', { required: 'Designation is required' })}
                                error={errors.designation}
                            />
                            <FormField
                                label="Salary"
                                type="number"
                                step="0.01"
                                registration={register('salary', {
                                    min: { value: 0, message: 'Salary cannot be negative' },
                                })}
                                error={errors.salary}
                            />
                            <FormField
                                label="Joining date"
                                type="date"
                                registration={register('joiningDate', { required: 'Joining date is required' })}
                                error={errors.joiningDate}
                            />

                            <div>
                                <label className="mb-1 block text-sm font-medium text-slate-700">Department</label>
                                <select {...register('departmentId')} className={selectClass}>
                                    <option value="">No department</option>
                                    {departments.map((department) => (
                                        <option key={department.documentId} value={department.documentId}>
                                            {department.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium text-slate-700">Status</label>
                                <select {...register('status')} className={selectClass}>
                                    <option value="active">Active</option>
                                    <option value="inactive">Inactive</option>
                                </select>
                            </div>
                        </>
                    )}
                </div>

                <div className="flex justify-end gap-2">
                    <Link
                        to={id ? `/employees/${id}` : '/employees'}
                        className="app-button-secondary"
                    >
                        Cancel
                    </Link>
                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="app-button-primary"
                    >
                        {isSubmitting ? 'Saving...' : id ? 'Save changes' : 'Create employee'}
                    </button>
                </div>
            </form>
        </div>
    );
}