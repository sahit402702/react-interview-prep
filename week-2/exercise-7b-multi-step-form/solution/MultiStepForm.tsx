import React, { useReducer, useCallback, useMemo } from 'react';

// ==================================================================
// TYPES
// ==================================================================

interface PersonalInfo {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

interface Address {
  line1: string;
  line2: string;
  city: string;
  postcode: string;
  country: string;
}

interface FormData {
  personalInfo: PersonalInfo;
  address: Address;
  agreedToTerms: boolean;
}

type FieldErrors<T> = Partial<Record<keyof T, string>>;

interface FormState {
  currentStep: 1 | 2 | 3;
  data: FormData;
  errors: {
    personalInfo: FieldErrors<PersonalInfo>;
    address: FieldErrors<Address>;
    terms: string;
  };
  touched: {
    personalInfo: Partial<Record<keyof PersonalInfo, boolean>>;
    address: Partial<Record<keyof Address, boolean>>;
  };
  isSubmitting: boolean;
  submitError: string | null;
  isSubmitted: boolean;
}

type FormAction =
  | { type: 'SET_PERSONAL_FIELD'; field: keyof PersonalInfo; value: string }
  | { type: 'SET_ADDRESS_FIELD'; field: keyof Address; value: string }
  | { type: 'SET_AGREED'; value: boolean }
  | { type: 'TOUCH_PERSONAL_FIELD'; field: keyof PersonalInfo }
  | { type: 'TOUCH_ADDRESS_FIELD'; field: keyof Address }
  | { type: 'SET_PERSONAL_ERRORS'; errors: FieldErrors<PersonalInfo> }
  | { type: 'SET_ADDRESS_ERRORS'; errors: FieldErrors<Address> }
  | { type: 'NEXT_STEP' }
  | { type: 'PREV_STEP' }
  | { type: 'SUBMIT_START' }
  | { type: 'SUBMIT_SUCCESS' }
  | { type: 'SUBMIT_FAILURE'; error: string }
  | { type: 'RESET' };

// ==================================================================
// VALIDATORS
// ==================================================================

const validators = {
  required: (value: string): string | undefined =>
    value.trim() ? undefined : 'This field is required',

  minLength:
    (min: number) =>
    (value: string): string | undefined =>
      value.length >= min ? undefined : `Must be at least ${min} characters`,

  email: (value: string): string | undefined =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
      ? undefined
      : 'Invalid email address',

  ukPostcode: (value: string): string | undefined =>
    /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i.test(value)
      ? undefined
      : 'Invalid UK postcode (e.g., SW1A 1AA)',

  ukPhone: (value: string): string | undefined =>
    !value || /^(\+44|0)\d{10,11}$/.test(value.replace(/\s/g, ''))
      ? undefined
      : 'Invalid UK phone number',
};

function validatePersonalInfo(data: PersonalInfo): FieldErrors<PersonalInfo> {
  const errors: FieldErrors<PersonalInfo> = {};

  errors.firstName =
    validators.required(data.firstName) ??
    validators.minLength(2)(data.firstName);

  errors.lastName =
    validators.required(data.lastName) ??
    validators.minLength(2)(data.lastName);

  errors.email =
    validators.required(data.email) ?? validators.email(data.email);

  if (data.phone) {
    errors.phone = validators.ukPhone(data.phone);
  }

  // Remove undefined entries
  return Object.fromEntries(
    Object.entries(errors).filter(([, v]) => v !== undefined)
  ) as FieldErrors<PersonalInfo>;
}

function validateAddress(data: Address): FieldErrors<Address> {
  const errors: FieldErrors<Address> = {};

  errors.line1 = validators.required(data.line1);
  errors.city = validators.required(data.city);
  errors.postcode =
    validators.required(data.postcode) ?? validators.ukPostcode(data.postcode);
  errors.country = validators.required(data.country);

  return Object.fromEntries(
    Object.entries(errors).filter(([, v]) => v !== undefined)
  ) as FieldErrors<Address>;
}

// ==================================================================
// REDUCER
// ==================================================================

const initialState: FormState = {
  currentStep: 1,
  data: {
    personalInfo: { firstName: '', lastName: '', email: '', phone: '' },
    address: { line1: '', line2: '', city: '', postcode: '', country: '' },
    agreedToTerms: false,
  },
  errors: {
    personalInfo: {},
    address: {},
    terms: '',
  },
  touched: {
    personalInfo: {},
    address: {},
  },
  isSubmitting: false,
  submitError: null,
  isSubmitted: false,
};

function formReducer(state: FormState, action: FormAction): FormState {
  switch (action.type) {
    case 'SET_PERSONAL_FIELD':
      return {
        ...state,
        data: {
          ...state.data,
          personalInfo: {
            ...state.data.personalInfo,
            [action.field]: action.value,
          },
        },
        errors: {
          ...state.errors,
          personalInfo: {
            ...state.errors.personalInfo,
            [action.field]: undefined, // Clear error on change
          },
        },
      };

    case 'SET_ADDRESS_FIELD':
      return {
        ...state,
        data: {
          ...state.data,
          address: { ...state.data.address, [action.field]: action.value },
        },
        errors: {
          ...state.errors,
          address: {
            ...state.errors.address,
            [action.field]: undefined,
          },
        },
      };

    case 'SET_AGREED':
      return {
        ...state,
        data: { ...state.data, agreedToTerms: action.value },
        errors: { ...state.errors, terms: '' },
      };

    case 'TOUCH_PERSONAL_FIELD':
      return {
        ...state,
        touched: {
          ...state.touched,
          personalInfo: {
            ...state.touched.personalInfo,
            [action.field]: true,
          },
        },
      };

    case 'TOUCH_ADDRESS_FIELD':
      return {
        ...state,
        touched: {
          ...state.touched,
          address: { ...state.touched.address, [action.field]: true },
        },
      };

    case 'SET_PERSONAL_ERRORS':
      return {
        ...state,
        errors: { ...state.errors, personalInfo: action.errors },
      };

    case 'SET_ADDRESS_ERRORS':
      return {
        ...state,
        errors: { ...state.errors, address: action.errors },
      };

    case 'NEXT_STEP':
      return {
        ...state,
        currentStep: Math.min(state.currentStep + 1, 3) as 1 | 2 | 3,
      };

    case 'PREV_STEP':
      return {
        ...state,
        currentStep: Math.max(state.currentStep - 1, 1) as 1 | 2 | 3,
      };

    case 'SUBMIT_START':
      return { ...state, isSubmitting: true, submitError: null };

    case 'SUBMIT_SUCCESS':
      return { ...state, isSubmitting: false, isSubmitted: true };

    case 'SUBMIT_FAILURE':
      return { ...state, isSubmitting: false, submitError: action.error };

    case 'RESET':
      return initialState;

    default:
      return state;
  }
}

// ==================================================================
// STEP COMPONENTS
// ==================================================================

interface FieldProps {
  label: string;
  name: string;
  value: string;
  error?: string;
  touched?: boolean;
  type?: string;
  required?: boolean;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onBlur: () => void;
}

function FormField({
  label,
  name,
  value,
  error,
  touched,
  type = 'text',
  required,
  onChange,
  onBlur,
}: FieldProps) {
  const showError = touched && error;

  return (
    <div style={{ marginBottom: 16 }}>
      <label
        htmlFor={name}
        style={{ display: 'block', marginBottom: 4, fontWeight: 500 }}
      >
        {label}
        {required && <span style={{ color: '#dc2626' }}> *</span>}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        aria-invalid={showError ? 'true' : undefined}
        aria-describedby={showError ? `${name}-error` : undefined}
        style={{
          width: '100%',
          padding: '8px 12px',
          border: `1px solid ${showError ? '#dc2626' : '#d1d5db'}`,
          borderRadius: 6,
          fontSize: 16,
          boxSizing: 'border-box',
        }}
      />
      {showError && (
        <p
          id={`${name}-error`}
          role="alert"
          style={{ color: '#dc2626', fontSize: 13, margin: '4px 0 0' }}
        >
          {error}
        </p>
      )}
    </div>
  );
}

// ---- Step 1: Personal Info ----

function StepPersonalInfo({
  data,
  errors,
  touched,
  dispatch,
}: {
  data: PersonalInfo;
  errors: FieldErrors<PersonalInfo>;
  touched: Partial<Record<keyof PersonalInfo, boolean>>;
  dispatch: React.Dispatch<FormAction>;
}) {
  const handleChange =
    (field: keyof PersonalInfo) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      dispatch({ type: 'SET_PERSONAL_FIELD', field, value: e.target.value });
    };

  const handleBlur = (field: keyof PersonalInfo) => () => {
    dispatch({ type: 'TOUCH_PERSONAL_FIELD', field });
    // Validate this field
    const allErrors = validatePersonalInfo(data);
    if (allErrors[field]) {
      dispatch({
        type: 'SET_PERSONAL_ERRORS',
        errors: { ...errors, [field]: allErrors[field] },
      });
    }
  };

  return (
    <div>
      <h2 style={{ fontSize: 20, marginBottom: 16 }}>Personal Information</h2>
      <FormField
        label="First Name"
        name="firstName"
        value={data.firstName}
        error={errors.firstName}
        touched={touched.firstName}
        required
        onChange={handleChange('firstName')}
        onBlur={handleBlur('firstName')}
      />
      <FormField
        label="Last Name"
        name="lastName"
        value={data.lastName}
        error={errors.lastName}
        touched={touched.lastName}
        required
        onChange={handleChange('lastName')}
        onBlur={handleBlur('lastName')}
      />
      <FormField
        label="Email"
        name="email"
        type="email"
        value={data.email}
        error={errors.email}
        touched={touched.email}
        required
        onChange={handleChange('email')}
        onBlur={handleBlur('email')}
      />
      <FormField
        label="Phone (optional)"
        name="phone"
        type="tel"
        value={data.phone}
        error={errors.phone}
        touched={touched.phone}
        onChange={handleChange('phone')}
        onBlur={handleBlur('phone')}
      />
    </div>
  );
}

// ---- Step 2: Address ----

const COUNTRIES = [
  'United Kingdom',
  'Ireland',
  'France',
  'Germany',
  'Spain',
  'Italy',
  'Netherlands',
];

function StepAddress({
  data,
  errors,
  touched,
  dispatch,
}: {
  data: Address;
  errors: FieldErrors<Address>;
  touched: Partial<Record<keyof Address, boolean>>;
  dispatch: React.Dispatch<FormAction>;
}) {
  const handleChange =
    (field: keyof Address) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      dispatch({ type: 'SET_ADDRESS_FIELD', field, value: e.target.value });
    };

  const handleBlur = (field: keyof Address) => () => {
    dispatch({ type: 'TOUCH_ADDRESS_FIELD', field });
    const allErrors = validateAddress(data);
    if (allErrors[field]) {
      dispatch({
        type: 'SET_ADDRESS_ERRORS',
        errors: { ...errors, [field]: allErrors[field] },
      });
    }
  };

  return (
    <div>
      <h2 style={{ fontSize: 20, marginBottom: 16 }}>Address</h2>
      <FormField
        label="Address Line 1"
        name="line1"
        value={data.line1}
        error={errors.line1}
        touched={touched.line1}
        required
        onChange={handleChange('line1')}
        onBlur={handleBlur('line1')}
      />
      <FormField
        label="Address Line 2 (optional)"
        name="line2"
        value={data.line2}
        onChange={handleChange('line2')}
        onBlur={handleBlur('line2')}
      />
      <FormField
        label="City"
        name="city"
        value={data.city}
        error={errors.city}
        touched={touched.city}
        required
        onChange={handleChange('city')}
        onBlur={handleBlur('city')}
      />
      <FormField
        label="Postcode"
        name="postcode"
        value={data.postcode}
        error={errors.postcode}
        touched={touched.postcode}
        required
        onChange={handleChange('postcode')}
        onBlur={handleBlur('postcode')}
      />

      {/* Country dropdown */}
      <div style={{ marginBottom: 16 }}>
        <label
          htmlFor="country"
          style={{ display: 'block', marginBottom: 4, fontWeight: 500 }}
        >
          Country <span style={{ color: '#dc2626' }}>*</span>
        </label>
        <select
          id="country"
          name="country"
          value={data.country}
          onChange={handleChange('country')}
          onBlur={handleBlur('country')}
          aria-invalid={touched.country && errors.country ? 'true' : undefined}
          style={{
            width: '100%',
            padding: '8px 12px',
            border: `1px solid ${
              touched.country && errors.country ? '#dc2626' : '#d1d5db'
            }`,
            borderRadius: 6,
            fontSize: 16,
            boxSizing: 'border-box',
          }}
        >
          <option value="">Select a country</option>
          {COUNTRIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        {touched.country && errors.country && (
          <p
            role="alert"
            style={{ color: '#dc2626', fontSize: 13, margin: '4px 0 0' }}
          >
            {errors.country}
          </p>
        )}
      </div>
    </div>
  );
}

// ---- Step 3: Review ----

function StepReview({ data }: { data: FormData }) {
  const rows = [
    ['First Name', data.personalInfo.firstName],
    ['Last Name', data.personalInfo.lastName],
    ['Email', data.personalInfo.email],
    ['Phone', data.personalInfo.phone || '—'],
    ['Address', [data.address.line1, data.address.line2].filter(Boolean).join(', ')],
    ['City', data.address.city],
    ['Postcode', data.address.postcode],
    ['Country', data.address.country],
  ];

  return (
    <div>
      <h2 style={{ fontSize: 20, marginBottom: 16 }}>Review Your Details</h2>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <tbody>
          {rows.map(([label, value]) => (
            <tr key={label} style={{ borderBottom: '1px solid #f3f4f6' }}>
              <td
                style={{
                  padding: '10px 12px',
                  fontWeight: 500,
                  color: '#6b7280',
                  width: '40%',
                }}
              >
                {label}
              </td>
              <td style={{ padding: '10px 12px' }}>{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ==================================================================
// MAIN FORM
// ==================================================================

export default function MultiStepForm() {
  const [state, dispatch] = useReducer(formReducer, initialState);

  const handleNext = useCallback(() => {
    if (state.currentStep === 1) {
      const errors = validatePersonalInfo(state.data.personalInfo);
      if (Object.keys(errors).length > 0) {
        dispatch({ type: 'SET_PERSONAL_ERRORS', errors });
        // Touch all fields to show errors
        (Object.keys(state.data.personalInfo) as (keyof PersonalInfo)[]).forEach(
          (field) => dispatch({ type: 'TOUCH_PERSONAL_FIELD', field })
        );
        return;
      }
    }

    if (state.currentStep === 2) {
      const errors = validateAddress(state.data.address);
      if (Object.keys(errors).length > 0) {
        dispatch({ type: 'SET_ADDRESS_ERRORS', errors });
        (Object.keys(state.data.address) as (keyof Address)[]).forEach(
          (field) => dispatch({ type: 'TOUCH_ADDRESS_FIELD', field })
        );
        return;
      }
    }

    dispatch({ type: 'NEXT_STEP' });
  }, [state.currentStep, state.data]);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();

      if (!state.data.agreedToTerms) {
        return;
      }

      dispatch({ type: 'SUBMIT_START' });

      try {
        // Simulate API call
        await new Promise((resolve) => setTimeout(resolve, 1500));
        console.log('Submitted:', state.data);
        dispatch({ type: 'SUBMIT_SUCCESS' });
      } catch {
        dispatch({ type: 'SUBMIT_FAILURE', error: 'Submission failed. Please try again.' });
      }
    },
    [state.data]
  );

  // ---- Success Screen ----
  if (state.isSubmitted) {
    return (
      <div style={{ textAlign: 'center', padding: 48 }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>✅</div>
        <h2 style={{ fontSize: 24, marginBottom: 8 }}>Registration Complete!</h2>
        <p style={{ color: '#6b7280', marginBottom: 24 }}>
          Welcome, {state.data.personalInfo.firstName}!
        </p>
        <button
          onClick={() => dispatch({ type: 'RESET' })}
          style={{
            padding: '10px 24px',
            backgroundColor: '#2563eb',
            color: 'white',
            border: 'none',
            borderRadius: 8,
            cursor: 'pointer',
            fontSize: 16,
          }}
        >
          Start Over
        </button>
      </div>
    );
  }

  // ---- Step Progress ----
  const steps = ['Personal Info', 'Address', 'Review'];

  return (
    <div
      style={{
        fontFamily: 'system-ui, sans-serif',
        maxWidth: 520,
        margin: '40px auto',
        padding: 24,
      }}
    >
      <h1 style={{ fontSize: 24, marginBottom: 24 }}>Registration</h1>

      {/* Progress Bar */}
      <div
        style={{
          display: 'flex',
          marginBottom: 32,
          position: 'relative',
        }}
      >
        {steps.map((label, i) => {
          const stepNum = (i + 1) as 1 | 2 | 3;
          const isActive = state.currentStep === stepNum;
          const isComplete = state.currentStep > stepNum;

          return (
            <div
              key={label}
              style={{
                flex: 1,
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  backgroundColor: isComplete
                    ? '#16a34a'
                    : isActive
                      ? '#2563eb'
                      : '#e5e7eb',
                  color: isComplete || isActive ? 'white' : '#6b7280',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 8px',
                  fontWeight: 600,
                  fontSize: 14,
                }}
                aria-current={isActive ? 'step' : undefined}
              >
                {isComplete ? '✓' : stepNum}
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: isActive ? '#2563eb' : '#6b7280',
                  fontWeight: isActive ? 600 : 400,
                }}
              >
                {label}
              </div>
            </div>
          );
        })}
      </div>

      {/* Form Content */}
      <form onSubmit={handleSubmit}>
        {state.currentStep === 1 && (
          <StepPersonalInfo
            data={state.data.personalInfo}
            errors={state.errors.personalInfo}
            touched={state.touched.personalInfo}
            dispatch={dispatch}
          />
        )}

        {state.currentStep === 2 && (
          <StepAddress
            data={state.data.address}
            errors={state.errors.address}
            touched={state.touched.address}
            dispatch={dispatch}
          />
        )}

        {state.currentStep === 3 && (
          <>
            <StepReview data={state.data} />

            {/* Terms checkbox */}
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                marginTop: 24,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={state.data.agreedToTerms}
                onChange={(e) =>
                  dispatch({ type: 'SET_AGREED', value: e.target.checked })
                }
                style={{ width: 18, height: 18 }}
              />
              I agree to the terms and conditions
            </label>
          </>
        )}

        {/* Submit Error */}
        {state.submitError && (
          <p role="alert" style={{ color: '#dc2626', marginTop: 16 }}>
            {state.submitError}
          </p>
        )}

        {/* Navigation */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginTop: 32,
          }}
        >
          <button
            type="button"
            onClick={() => dispatch({ type: 'PREV_STEP' })}
            disabled={state.currentStep === 1}
            style={{
              padding: '10px 24px',
              border: '1px solid #d1d5db',
              borderRadius: 8,
              backgroundColor: 'white',
              cursor: state.currentStep === 1 ? 'not-allowed' : 'pointer',
              opacity: state.currentStep === 1 ? 0.5 : 1,
              fontSize: 16,
            }}
          >
            ← Back
          </button>

          {state.currentStep < 3 ? (
            <button
              type="button"
              onClick={handleNext}
              style={{
                padding: '10px 24px',
                backgroundColor: '#2563eb',
                color: 'white',
                border: 'none',
                borderRadius: 8,
                cursor: 'pointer',
                fontSize: 16,
              }}
            >
              Next →
            </button>
          ) : (
            <button
              type="submit"
              disabled={state.isSubmitting || !state.data.agreedToTerms}
              style={{
                padding: '10px 24px',
                backgroundColor:
                  state.isSubmitting || !state.data.agreedToTerms
                    ? '#93c5fd'
                    : '#2563eb',
                color: 'white',
                border: 'none',
                borderRadius: 8,
                cursor:
                  state.isSubmitting || !state.data.agreedToTerms
                    ? 'not-allowed'
                    : 'pointer',
                fontSize: 16,
              }}
            >
              {state.isSubmitting ? 'Submitting...' : 'Submit'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

/*
 * ARCHITECTURE NOTES:
 *
 * 1. useReducer over useState
 *    - 10+ related state values
 *    - Complex transitions (step nav + validation + submit)
 *    - Explicit action types make debugging easy
 *
 * 2. Validation Strategy
 *    - Validate on blur: Good UX balance
 *    - Clear error on change: Immediate positive feedback
 *    - Validate all on "Next": Prevents skipping invalid steps
 *
 * 3. Accessibility
 *    - Every input has a <label>
 *    - aria-invalid on errored fields
 *    - aria-describedby links error messages
 *    - role="alert" on error messages (announced by screen readers)
 *    - aria-current="step" on active progress step
 *
 * 4. What I'd Add with More Time
 *    - Focus management: move focus to first error on validation failure
 *    - Persist form data to sessionStorage
 *    - Field-level async validation (e.g., check email availability)
 *    - Animated step transitions
 *    - Address autocomplete via API
 */
