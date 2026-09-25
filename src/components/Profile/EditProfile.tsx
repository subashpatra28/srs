// src/pages/Profile/EditProfile.tsx

import { useState, useRef } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiCamera, FiSave, FiX } from 'react-icons/fi';
import { currentUser } from '../../data/currentUser';
import './Profile.css';

const EditProfile = () => {
    const navigate = useNavigate();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [firstName, setFirstName] = useState(currentUser.firstName || '');
    const [lastName, setLastName] = useState(currentUser.lastName || '');
    const [phone, setPhone] = useState(currentUser.phone);
    const [previewImage, setPreviewImage] = useState(currentUser.profilePicture || '');
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [isSaving, setIsSaving] = useState(false);

    const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            setErrors((prev) => ({ ...prev, image: 'Please select a valid image file' }));
            return;
        }
        if (file.size > 2 * 1024 * 1024) {
            setErrors((prev) => ({ ...prev, image: 'Image size must be less than 2MB' }));
            return;
        }

        setErrors((prev) => ({ ...prev, image: '' }));
        const reader = new FileReader();
        reader.onloadend = () => setPreviewImage(reader.result as string);
        reader.readAsDataURL(file);
    };

    const validate = (): boolean => {
        const newErrors: Record<string, string> = {};
        if (!firstName.trim()) newErrors.firstName = 'First name is required';
        if (!lastName.trim()) newErrors.lastName = 'Last name is required';
        if (!phone.trim()) {
            newErrors.phone = 'Phone number is required';
        } else if (!/^[+]?[\d\s()-]{7,}$/.test(phone)) {
            newErrors.phone = 'Enter a valid phone number';
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!validate()) return;

        setIsSaving(true);
        try {
            // TODO: Replace with real API call
            // await api.updateProfile({ firstName, lastName, phone, profilePicture: previewImage });
            await new Promise((resolve) => setTimeout(resolve, 800));
            navigate('/profile');
        } catch {
            setErrors((prev) => ({ ...prev, submit: 'Failed to update profile. Please try again.' }));
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="profile-page">
            <div className="page-header">
                <h2>Edit Profile</h2>
                <p>Update your personal information</p>
            </div>

            <form className="profile-card edit-form" onSubmit={handleSubmit}>
                <div className="picture-upload-section">
                    <div className="profile-picture-wrapper">
                        {previewImage ? (
                            <img src={previewImage} alt="Profile preview" className="profile-picture" />
                        ) : (
                            <div className="profile-picture placeholder">{currentUser.avatar}</div>
                        )}
                        <button
                            type="button"
                            className="picture-upload-btn"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <FiCamera />
                        </button>
                    </div>
                    <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handleImageChange} />
                    {errors.image && <span className="error-text">{errors.image}</span>}
                </div>

                <div className="form-grid">
                    <div className="form-group">
                        <label htmlFor="firstName">First Name</label>
                        <input
                            id="firstName"
                            type="text"
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                            className={errors.firstName ? 'input-error' : ''}
                        />
                        {errors.firstName && <span className="error-text">{errors.firstName}</span>}
                    </div>

                    <div className="form-group">
                        <label htmlFor="lastName">Last Name</label>
                        <input
                            id="lastName"
                            type="text"
                            value={lastName}
                            onChange={(e) => setLastName(e.target.value)}
                            className={errors.lastName ? 'input-error' : ''}
                        />
                        {errors.lastName && <span className="error-text">{errors.lastName}</span>}
                    </div>

                    <div className="form-group full-width">
                        <label htmlFor="phone">Phone Number</label>
                        <input
                            id="phone"
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className={errors.phone ? 'input-error' : ''}
                            placeholder="+1 (555) 123-4567"
                        />
                        {errors.phone && <span className="error-text">{errors.phone}</span>}
                    </div>
                </div>

                {errors.submit && <div className="form-error-banner">{errors.submit}</div>}

                <div className="form-actions">
                    <button type="button" className="btn-cancel" onClick={() => navigate('/profile')}>
                        <FiX /> Cancel
                    </button>
                    <button type="submit" className="btn-save" disabled={isSaving}>
                        <FiSave /> {isSaving ? 'Saving...' : 'Save Changes'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default EditProfile;