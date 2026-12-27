/**
 * SchemeConnect India - Multi-Step Eligibility Questionnaire
 * Collects verified demographic, economic, educational, and occupational data to run the matching engine.
 */

import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';
import {
  User,
  Shield,
  GraduationCap,
  Briefcase,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Check,
  Building,
  RotateCcw,
  History,
} from 'lucide-react';
import { useEligibility } from '../../context/EligibilityContext.tsx';
import { INDIAN_STATES, KARNATAKA_DISTRICTS } from '../../data/schemes.ts';
import {
  Gender,
  SocialCategory,
  EducationLevel,
  OccupationType,
} from '../../types/index.ts';
import {
  AutofillSuggestionsMap,
  clearStoredSuggestions,
  getAutofillConsent,
  getStoredSuggestions,
  hasAnyStoredSuggestions,
  recordEligibilitySuggestions,
  setAutofillConsent,
} from '../../utils/autofillSuggestions.ts';
import { SuggestionInput } from './SuggestionInput.tsx';

const EDUCATION_LEVELS: EducationLevel[] = [
  'Pre-Matric (Class 1-10)',
  'Higher Secondary (Class 11-12)',
  'Diploma / ITI',
  'Undergraduate (UG)',
  'Postgraduate (PG)',
  'Doctorate (Ph.D.) / Postdoc',
  'Non-Formal / Vocational',
  'None',
];

const OCCUPATION_TYPES: OccupationType[] = [
  'Student',
  'Farmer',
  'Agricultural Labourer',
  'Unemployed Youth',
  'Self-Employed / Artisan',
  'Daily Wage Worker',
  'Salaried (Private)',
  'Salaried (Govt)',
  'Business Owner',
  'Homemaker',
  'Retired / Senior Citizen',
  'Other',
];

const STATE_DISTRICTS: Record<string, string[]> = {
  'Andhra Pradesh': ['Anantapur', 'Chittoor', 'East Godavari', 'Guntur', 'Krishna', 'Kurnool', 'Nellore', 'Prakasam', 'Srikakulam', 'Tirupati', 'Visakhapatnam', 'Vizianagaram', 'West Godavari'],
  'Arunachal Pradesh': ['Changlang', 'Itanagar Capital Complex', 'Lohit', 'Papum Pare', 'Tawang', 'West Kameng'],
  'Assam': ['Cachar', 'Dibrugarh', 'Guwahati (Kamrup Metro)', 'Jorhat', 'Kamrup', 'Nagaon', 'Sonitpur', 'Tinsukia'],
  'Bihar': ['Bhagalpur', 'Darbhanga', 'Gaya', 'Muzaffarpur', 'Nalanda', 'Patna', 'Purnia', 'Vaishali'],
  'Chhattisgarh': ['Bastar', 'Bilaspur', 'Durg', 'Korba', 'Raigarh', 'Raipur', 'Rajnandgaon'],
  'Goa': ['North Goa', 'South Goa'],
  'Gujarat': ['Ahmedabad', 'Anand', 'Bhavnagar', 'Gandhinagar', 'Jamnagar', 'Kutch', 'Rajkot', 'Surat', 'Vadodara'],
  'Haryana': ['Ambala', 'Faridabad', 'Gurugram', 'Hisar', 'Karnal', 'Kurukshetra', 'Panipat', 'Rohtak', 'Sonipat'],
  'Himachal Pradesh': ['Hamirpur', 'Kangra', 'Kullu', 'Mandi', 'Shimla', 'Solan', 'Una'],
  'Jharkhand': ['Bokaro', 'Deoghar', 'Dhanbad', 'East Singhbhum (Jamshedpur)', 'Hazaribagh', 'Ranchi'],
  'Karnataka': KARNATAKA_DISTRICTS,
  'Kerala': ['Alappuzha', 'Ernakulam', 'Idukki', 'Kannur', 'Kasaragod', 'Kollam', 'Kottayam', 'Kozhikode', 'Malappuram', 'Palakkad', 'Pathanamthitta', 'Thiruvananthapuram', 'Thrissur', 'Wayanad'],
  'Madhya Pradesh': ['Bhopal', 'Gwalior', 'Indore', 'Jabalpur', 'Rewa', 'Sagar', 'Satna', 'Ujjain'],
  'Maharashtra': ['Ahmednagar', 'Aurangabad (Chhatrapati Sambhajinagar)', 'Kolhapur', 'Mumbai City', 'Mumbai Suburban', 'Nagpur', 'Nashik', 'Pune', 'Satara', 'Solapur', 'Thane'],
  'Manipur': ['Bishnupur', 'Churachandpur', 'Imphal East', 'Imphal West', 'Thoubal'],
  'Meghalaya': ['East Khasi Hills', 'Ri Bhoi', 'West Garo Hills', 'West Jaintia Hills'],
  'Mizoram': ['Aizawl', 'Champhai', 'Kolasib', 'Lunglei'],
  'Nagaland': ['Dimapur', 'Kohima', 'Mokokchung', 'Mon'],
  'Odisha': ['Balasore', 'Cuttack', 'Ganjam', 'Khordha (Bhubaneswar)', 'Mayurbhanj', 'Puri', 'Sambalpur', 'Sundargarh'],
  'Punjab': ['Amritsar', 'Bathinda', 'Hoshiarpur', 'Jalandhar', 'Ludhiana', 'Mohali (SAS Nagar)', 'Patiala'],
  'Rajasthan': ['Ajmer', 'Alwar', 'Bikaner', 'Jaipur', 'Jodhpur', 'Kota', 'Sikar', 'Udaipur'],
  'Sikkim': ['Gangtok', 'Gyalshing', 'Mangan', 'Namchi'],
  'Tamil Nadu': ['Chennai', 'Coimbatore', 'Erode', 'Kanchipuram', 'Madurai', 'Salem', 'Thanjavur', 'Tiruchirappalli', 'Tirunelveli', 'Vellore'],
  'Telangana': ['Adilabad', 'Hyderabad', 'Karimnagar', 'Khammam', 'Medchal-Malkajgiri', 'Nalgonda', 'Nizamabad', 'Rangareddy', 'Warangal'],
  'Tripura': ['Dhalai', 'Gomati', 'North Tripura', 'South Tripura', 'West Tripura'],
  'Uttar Pradesh': ['Agra', 'Aligarh', 'Ayodhya', 'Bareilly', 'Ghaziabad', 'Gorakhpur', 'Kanpur Nagar', 'Lucknow', 'Meerut', 'Noida (Gautam Buddha Nagar)', 'Prayagraj', 'Varanasi'],
  'Uttarakhand': ['Almora', 'Dehradun', 'Haridwar', 'Nainital', 'Pauri Garhwal', 'Udham Singh Nagar'],
  'West Bengal': ['Bankura', 'Darjeeling', 'Hooghly', 'Howrah', 'Kolkata', 'Murshidabad', 'Nadia', 'North 24 Parganas', 'Paschim Bardhaman', 'Siliguri'],
  'Delhi (NCT)': ['Central Delhi', 'East Delhi', 'New Delhi', 'North Delhi', 'North East Delhi', 'North West Delhi', 'South Delhi', 'South East Delhi', 'South West Delhi', 'West Delhi'],
  'Jammu and Kashmir': ['Anantnag', 'Baramulla', 'Jammu', 'Kathua', 'Srinagar', 'Udhampur'],
  'Ladakh': ['Kargil', 'Leh'],
  'Puducherry': ['Karaikal', 'Mahe', 'Puducherry', 'Yanam'],
  'Chandigarh': ['Chandigarh'],
};

export const EligibilityWizard: React.FC = () => {
  const navigate = useNavigate();
  const {
    formData,
    currentStep,
    totalSteps,
    updateFormField,
    updateFormFields,
    nextStep,
    prevStep,
    goToStep,
    runAssessment,
    resetForm,
  } = useEligibility();

  const [validationError, setValidationError] = useState<string | null>(null);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [isIncomeTaxPayer, setIsIncomeTaxPayer] = useState<boolean | null>(null);
  const submitTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (submitTimeoutRef.current !== null) {
        window.clearTimeout(submitTimeoutRef.current);
      }
    };
  }, []);

  // Consent-gated browser auto-suggestion memory (never auto-fills form or auto-submits)
  const [autofillConsent, setAutofillConsentState] = useState<boolean>(() => getAutofillConsent());
  const [suggestions, setSuggestions] = useState<AutofillSuggestionsMap>(() => getStoredSuggestions());

  const handleResetForm = () => {
    resetForm();
    setIsIncomeTaxPayer(null);
    setValidationError(null);
  };

  // Start every Eligibility Checker visit with a completely fresh, blank form
  useEffect(() => {
    resetForm();
    setIsIncomeTaxPayer(null);
    setValidationError(null);
    setSuggestions(getStoredSuggestions());
  }, [resetForm]);

  const handleToggleAutofillConsent = (granted: boolean) => {
    setAutofillConsent(granted);
    setAutofillConsentState(granted);
    if (granted) {
      const updated = recordEligibilitySuggestions(formData, true);
      setSuggestions(updated);
    } else {
      setSuggestions({});
    }
  };

  const handleClearSuggestions = () => {
    clearStoredSuggestions();
    setSuggestions({});
  };

  const availableDistricts = formData.state ? STATE_DISTRICTS[formData.state] || [] : [];
  const matchingDistrictSuggestions = (suggestions.district || []).filter(
    (dist) =>
      dist !== formData.district &&
      (!formData.state || availableDistricts.includes(dist) || dist === 'Other')
  );

  // Renders subtle, optional clickable suggestion pills for select/choice fields (never auto-fills)
  const renderFieldSuggestions = (
    items: string[] | undefined,
    currentValue: string | undefined,
    onPick: (val: string) => void
  ) => {
    const filtered = (items || []).filter((item) => item && item !== currentValue).slice(0, 3);
    if (filtered.length === 0) return null;

    return (
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="inline-flex items-center gap-1 text-slate-400 font-medium">
          <History className="w-3 h-3" />
          <span>Suggested:</span>
        </span>
        {filtered.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => onPick(item)}
            className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-900 border border-slate-200 hover:border-blue-300 font-semibold transition-colors"
          >
            {item}
          </button>
        ))}
      </div>
    );
  };

  const validateStep = (step: number): string | null => {
    if (step === 1) {
      if (!formData.fullName || formData.fullName.trim().length === 0) {
        return 'Please enter your full name.';
      }
      if (
        formData.age === undefined ||
        Number.isNaN(formData.age) ||
        formData.age < 1 ||
        formData.age > 115
      ) {
        return 'Please enter a valid age between 1 and 115 years.';
      }
      if (!formData.gender) {
        return 'Please select your gender.';
      }
      if (!formData.state) {
        return 'Please select your home state / domicile.';
      }
    }

    if (step === 2) {
      if (!formData.category) {
        return 'Please select your social category / caste group.';
      }
      if (
        formData.annualFamilyIncome === undefined ||
        Number.isNaN(formData.annualFamilyIncome) ||
        formData.annualFamilyIncome < 0
      ) {
        return 'Please enter your approximate annual family income.';
      }
    }

    return null;
  };

  // Validate current step before advancing
  const handleNext = () => {
    const error = validateStep(currentStep);
    if (error) {
      setValidationError(error);
      return;
    }

    setValidationError(null);

    // Remember non-sensitive entries for future typing suggestions only when user consented
    if (autofillConsent) {
      setSuggestions(recordEligibilitySuggestions(formData, true));
    }

    if (currentStep < totalSteps) {
      nextStep();
      window.scrollTo({ top: 120, behavior: 'smooth' });
    }
  };

  // Submit and evaluate
  const handleSubmitAssessment = () => {
    const step1Error = validateStep(1);
    if (step1Error) {
      setValidationError(step1Error);
      goToStep(1);
      window.scrollTo({ top: 120, behavior: 'smooth' });
      return;
    }

    const step2Error = validateStep(2);
    if (step2Error) {
      setValidationError(step2Error);
      goToStep(2);
      window.scrollTo({ top: 120, behavior: 'smooth' });
      return;
    }

    if (!formData.consentGiven) {
      setValidationError('Please provide consent for preliminary eligibility evaluation.');
      return;
    }

    setIsEvaluating(true);
    setValidationError(null);

    const submittedProfile = { ...formData };

    // Remember entered field values for future typing suggestions ONLY if the user consented
    if (autofillConsent) {
      setSuggestions(recordEligibilitySuggestions(submittedProfile, true));
    }

    if (submitTimeoutRef.current !== null) {
      window.clearTimeout(submitTimeoutRef.current);
    }

    submitTimeoutRef.current = window.setTimeout(() => {
      submitTimeoutRef.current = null;
      // Execute deterministic engine on submitted inputs without restoring old eligibility results
      const summary = runAssessment(submittedProfile);

      // Trigger celebratory confetti if likely eligible schemes found
      if (summary.likelyEligibleCount > 0) {
        try {
          Promise.resolve(
            confetti({
              particleCount: 80,
              spread: 70,
              origin: { y: 0.6 },
            })
          ).catch(() => {});
        } catch {}
      }

      // Reset form immediately after completing the eligibility check
      handleResetForm();
      setIsEvaluating(false);
      navigate('/results');
    }, 600);
  };

  // Quick Preset Handlers
  const applyPreset = (preset: 'student' | 'farmer' | 'woman' | 'senior') => {
    setValidationError(null);
    if (preset === 'student') {
      updateFormFields({
        fullName: 'Rahul Sharma',
        age: 21,
        gender: 'Male',
        maritalStatus: 'Single',
        state: 'Karnataka',
        district: 'Bengaluru Urban',
        residenceArea: 'Urban',
        category: 'SC',
        annualFamilyIncome: 180000,
        bplCardHolder: true,
        educationLevel: 'Undergraduate (UG)',
        currentCourse: 'B.Tech / B.E. Computer Science',
        institutionType: 'Government',
        previousExamPercentage: 84.5,
        yearOfStudy: '3rd Year',
        occupation: 'Student',
        isFarmer: false,
        hasBankAccount: true,
      });
    } else if (preset === 'farmer') {
      updateFormFields({
        fullName: 'Rameshwar Patil',
        age: 44,
        gender: 'Male',
        maritalStatus: 'Married',
        state: 'Karnataka',
        district: 'Belagavi',
        residenceArea: 'Rural',
        category: 'OBC',
        annualFamilyIncome: 140000,
        bplCardHolder: true,
        educationLevel: 'Higher Secondary (Class 11-12)',
        occupation: 'Farmer',
        isFarmer: true,
        landholdingAcres: 3.5,
        hasKisanCreditCard: true,
        hasBankAccount: true,
      });
    } else if (preset === 'woman') {
      updateFormFields({
        fullName: 'Anita Devi',
        age: 27,
        gender: 'Female',
        maritalStatus: 'Married',
        state: 'Uttar Pradesh',
        district: 'Varanasi',
        residenceArea: 'Rural',
        category: 'OBC',
        annualFamilyIncome: 120000,
        bplCardHolder: true,
        educationLevel: 'Pre-Matric (Class 1-10)',
        occupation: 'Homemaker',
        isFarmer: false,
        hasBankAccount: true,
      });
    } else if (preset === 'senior') {
      updateFormFields({
        fullName: 'Ramchandra Kulkarni',
        age: 68,
        gender: 'Male',
        maritalStatus: 'Married',
        state: 'Maharashtra',
        district: 'Pune',
        residenceArea: 'Rural',
        category: 'General',
        annualFamilyIncome: 90000,
        bplCardHolder: true,
        educationLevel: 'Pre-Matric (Class 1-10)',
        occupation: 'Retired / Senior Citizen',
        isFarmer: false,
        hasBankAccount: true,
      });
    }
  };

  return (
    <div className="max-w-4xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
      {/* Questionnaire Header */}
      <div className="bg-linear-to-r from-blue-900 via-indigo-900 to-blue-950 p-6 sm:p-8 text-white relative">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-amber-300 text-xs font-bold uppercase tracking-wider backdrop-blur-xs mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              Smart Match Engine 2.0
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Citizen Eligibility Assessment</h1>
            <p className="text-xs sm:text-sm text-blue-100 mt-1 max-w-xl">
              Answer 5 simple categories of questions. Our rule engine compares your answers against active Central &
              State welfare criteria.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetForm}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
              title="Clear form and start fresh"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
        </div>

        {/* Quick Test Presets Bar */}
        <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-blue-200 font-medium">Quick Demo Profiles:</span>
          <button
            type="button"
            onClick={() => applyPreset('student')}
            className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white font-semibold transition-colors"
          >
            🎓 Student (SC / UG)
          </button>
          <button
            type="button"
            onClick={() => applyPreset('farmer')}
            className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white font-semibold transition-colors"
          >
            🌾 Farmer (OBC / 3.5 ac)
          </button>
          <button
            type="button"
            onClick={() => applyPreset('woman')}
            className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white font-semibold transition-colors"
          >
            👩 Rural Woman (Maternity)
          </button>
          <button
            type="button"
            onClick={() => applyPreset('senior')}
            className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white font-semibold transition-colors"
          >
            👴 Senior Citizen (Pension)
          </button>
        </div>
      </div>

      {/* Stepper Progress Bar */}
      <div className="bg-slate-50 border-b border-slate-200 px-4 sm:px-8 py-3.5">
        <div className="flex items-center justify-between text-xs font-bold text-slate-500 mb-2">
          <span>
            Step {currentStep} of {totalSteps}:{' '}
            <strong className="text-blue-900">
              {currentStep === 1 && 'Personal Information'}
              {currentStep === 2 && 'Socio-Economic Background'}
              {currentStep === 3 && 'Educational Qualifications'}
              {currentStep === 4 && 'Occupation & Landholding'}
              {currentStep === 5 && 'Additional Scheme Specifics'}
              {currentStep === 6 && 'Review & Run Match'}
            </strong>
          </span>
          <span className="text-slate-400">{Math.round((currentStep / totalSteps) * 100)}% Completed</span>
        </div>

        {/* Progress Bar Track */}
        <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-linear-to-r from-blue-700 to-indigo-600 transition-all duration-300 rounded-full"
            style={{ width: `${(currentStep / totalSteps) * 100}%` }}
          />
        </div>

        {/* Step Icons Pill Bar */}
        <div className="grid grid-cols-6 gap-1 mt-3">
          {[
            { step: 1, label: 'Personal', icon: User },
            { step: 2, label: 'Economic', icon: Shield },
            { step: 3, label: 'Education', icon: GraduationCap },
            { step: 4, label: 'Occupation', icon: Briefcase },
            { step: 5, label: 'Details', icon: Building },
            { step: 6, label: 'Evaluate', icon: CheckCircle2 },
          ].map((item) => {
            const Icon = item.icon;
            const isDone = currentStep > item.step;
            const isCurrent = currentStep === item.step;
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => {
                  setValidationError(null);
                  goToStep(item.step);
                }}
                className={`flex flex-col items-center py-1 rounded-lg text-center transition-all ${
                  isCurrent
                    ? 'text-blue-900 font-bold bg-blue-100/70'
                    : isDone
                    ? 'text-emerald-700 font-medium hover:bg-slate-100'
                    : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] mb-0.5 ${
                    isCurrent
                      ? 'bg-blue-900 text-white'
                      : isDone
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {isDone ? <Check className="w-3.5 h-3.5" /> : item.step}
                </div>
                <span className="text-[10px] hidden sm:block truncate w-full">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Typing Auto-Suggestion Consent Bar (Opt-In Only, Never Auto-Fills Form) */}
      <div className="bg-white border-b border-slate-100 px-6 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
        <label className="inline-flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={autofillConsent}
            onChange={(e) => handleToggleAutofillConsent(e.target.checked)}
            className="w-3.5 h-3.5 rounded text-blue-900 border-slate-300 focus:ring-blue-900"
          />
          <span>
            Remember my entries on this browser to show <strong>typing suggestions</strong> next time (never auto-fills
            the whole form)
          </span>
        </label>

        {hasAnyStoredSuggestions(suggestions) && (
          <button
            type="button"
            onClick={handleClearSuggestions}
            className="text-slate-400 hover:text-red-600 font-semibold transition-colors"
          >
            Clear suggestions
          </button>
        )}
      </div>

      {/* Validation Alert */}
      {validationError && (
        <div className="mx-6 sm:mx-8 mt-6 p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2.5 font-medium animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}

      {/* Form Steps Body */}
      <div className="p-6 sm:p-8">
        {/* STEP 1: Personal Information */}
        {currentStep === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Step 1: Personal Information</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Age, gender, and state of domicile are critical to filter state-specific and age-restricted schemes.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <SuggestionInput
                  type="text"
                  name="fullName"
                  autoComplete="name"
                  value={formData.fullName ?? ''}
                  onChange={(val) => {
                    updateFormField('fullName', val);
                    setValidationError(null);
                  }}
                  suggestions={suggestions.fullName}
                  placeholder="Enter your full name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-900/30 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Age (in completed years) <span className="text-red-500">*</span>
                </label>
                <SuggestionInput
                  type="number"
                  name="age"
                  autoComplete="off"
                  min="1"
                  max="115"
                  value={formData.age ?? ''}
                  onChange={(val) => {
                    const parsed = val === '' ? undefined : parseInt(val, 10);
                    updateFormField('age', parsed !== undefined && !Number.isNaN(parsed) ? parsed : undefined);
                    setValidationError(null);
                  }}
                  suggestions={suggestions.age}
                  formatSuggestion={(val) => `${val} years`}
                  placeholder="Enter age"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-900/30 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Gender <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Male', 'Female', 'Transgender'] as Gender[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => {
                        updateFormField('gender', g);
                        setValidationError(null);
                      }}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-colors ${
                        formData.gender === g
                          ? 'bg-blue-900 text-white border-blue-900'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Marital Status</label>
                <select
                  name="maritalStatus"
                  value={formData.maritalStatus || ''}
                  onChange={(e) => updateFormField('maritalStatus', (e.target.value || undefined) as any)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-900/30 text-sm bg-white"
                >
                  <option value="">Select Marital Status</option>
                  <option value="Single">Single / Unmarried</option>
                  <option value="Married">Married</option>
                  <option value="Widowed">Widowed</option>
                  <option value="Divorced">Divorced / Separated</option>
                </select>
                {renderFieldSuggestions(suggestions.maritalStatus, formData.maritalStatus, (val) =>
                  updateFormField('maritalStatus', val as any)
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Home State / Domicile <span className="text-red-500">*</span>
                </label>
                <select
                  name="state"
                  autoComplete="address-level1"
                  value={formData.state || ''}
                  onChange={(e) => {
                    updateFormFields({ state: e.target.value, district: '' });
                    setValidationError(null);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-900/30 text-sm bg-white"
                >
                  <option value="">Select State</option>
                  {INDIAN_STATES.filter((s) => s !== 'All India').map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                {renderFieldSuggestions(suggestions.state, formData.state, (val) => {
                  updateFormFields({ state: val, district: '' });
                  setValidationError(null);
                })}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">District of Residence</label>
                <select
                  name="district"
                  autoComplete="address-level2"
                  value={formData.district || ''}
                  onChange={(e) => updateFormField('district', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-900/30 text-sm bg-white"
                >
                  <option value="">Select District</option>
                  {availableDistricts.map((dist) => (
                    <option key={dist} value={dist}>
                      {dist}
                    </option>
                  ))}
                  {formData.district && !availableDistricts.includes(formData.district) && (
                    <option value={formData.district}>{formData.district}</option>
                  )}
                  {formData.state && <option value="Other">Other District</option>}
                </select>
                {renderFieldSuggestions(matchingDistrictSuggestions, formData.district, (val) =>
                  updateFormField('district', val)
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Area of Residence</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => updateFormField('residenceArea', 'Rural')}
                    className={`p-3 rounded-xl text-xs font-bold border transition-colors text-left flex items-center justify-between ${
                      formData.residenceArea === 'Rural'
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-950 ring-1 ring-emerald-500'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <span className="block font-bold">🌾 Rural (Village / Gram Panchayat)</span>
                      <span className="text-[11px] font-normal text-slate-500">
                        Eligible for PMAY-G, PM-KISAN, NRLM
                      </span>
                    </div>
                    {formData.residenceArea === 'Rural' && <Check className="w-4 h-4 text-emerald-600" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => updateFormField('residenceArea', 'Urban')}
                    className={`p-3 rounded-xl text-xs font-bold border transition-colors text-left flex items-center justify-between ${
                      formData.residenceArea === 'Urban'
                        ? 'bg-blue-50 border-blue-500 text-blue-950 ring-1 ring-blue-500'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <span className="block font-bold">🏙️ Urban (City / Municipality / Ward)</span>
                      <span className="text-[11px] font-normal text-slate-500">
                        Eligible for PMAY-U, National Scholarships
                      </span>
                    </div>
                    {formData.residenceArea === 'Urban' && <Check className="w-4 h-4 text-blue-600" />}
                  </button>
                </div>
                {renderFieldSuggestions(suggestions.residenceArea, formData.residenceArea, (val) =>
                  updateFormField('residenceArea', val as 'Rural' | 'Urban')
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: Socio-Economic Information */}
        {currentStep === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Step 2: Social and Economic Information</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Welfare schemes have specific economic thresholds (Income certificate / BPL) and social reservation
                categories.
              </p>
            </div>

            {/* Social Category Buttons */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Social Category / Caste Group <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {(['General', 'OBC', 'SC', 'ST', 'EWS'] as SocialCategory[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      updateFormField('category', cat);
                      setValidationError(null);
                    }}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all ${
                      formData.category === cat
                        ? 'bg-blue-900 text-white border-blue-900 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              {renderFieldSuggestions(suggestions.category, formData.category, (val) => {
                updateFormField('category', val as SocialCategory);
                setValidationError(null);
              })}
            </div>

            {/* Family Income */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-900">
                  Total Annual Family Income (INR) <span className="text-red-500">*</span>
                </label>
                <span className="text-sm font-extrabold text-blue-900 bg-blue-100/80 px-3 py-1 rounded-lg">
                  {formData.annualFamilyIncome !== undefined
                    ? `₹${Number(formData.annualFamilyIncome).toLocaleString('en-IN')}`
                    : 'Not entered'}
                </span>
              </div>
              <SuggestionInput
                type="number"
                name="annualFamilyIncome"
                autoComplete="off"
                min="0"
                max="10000000"
                step="1000"
                value={formData.annualFamilyIncome ?? ''}
                onChange={(val) => {
                  const parsed = val === '' ? undefined : parseInt(val, 10);
                  updateFormField(
                    'annualFamilyIncome',
                    (parsed !== undefined && !Number.isNaN(parsed) ? parsed : undefined) as any
                  );
                  setValidationError(null);
                }}
                suggestions={suggestions.annualFamilyIncome}
                formatSuggestion={(val) => `₹${Number(val).toLocaleString('en-IN')}`}
                placeholder="Enter annual family income in INR"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-900/30 text-sm"
              />
              <input
                type="range"
                min="0"
                max="1500000"
                step="25000"
                value={formData.annualFamilyIncome ?? 0}
                onChange={(e) => {
                  updateFormField('annualFamilyIncome', parseInt(e.target.value, 10) || 0);
                  setValidationError(null);
                }}
                className="w-full accent-blue-900 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                <span>₹0 (BPL/Antyodaya)</span>
                <span>₹2.5 Lakh (Post-Matric limit)</span>
                <span>₹8 Lakh (EWS limit)</span>
                <span>₹15 Lakh+</span>
              </div>
            </div>

            {/* BPL, Minority, Disability Checkboxes */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer transition-colors">
                <input
                  type="checkbox"
                  checked={!!formData.bplCardHolder}
                  onChange={(e) => updateFormField('bplCardHolder', e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded text-blue-900 border-slate-300 focus:ring-blue-900"
                />
                <div>
                  <span className="text-xs font-bold text-slate-900 block">BPL / Priority Ration</span>
                  <span className="text-[11px] text-slate-500">Holds Antyodaya or BPL card</span>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer transition-colors">
                <input
                  type="checkbox"
                  checked={!!formData.isMinority}
                  onChange={(e) => updateFormField('isMinority', e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded text-blue-900 border-slate-300 focus:ring-blue-900"
                />
                <div>
                  <span className="text-xs font-bold text-slate-900 block">Minority Community</span>
                  <span className="text-[11px] text-slate-500">Muslim, Christian, Sikh, Jain, etc.</span>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer transition-colors">
                <input
                  type="checkbox"
                  checked={!!formData.isPersonWithDisability}
                  onChange={(e) =>
                    updateFormFields({
                      isPersonWithDisability: e.target.checked,
                      disabilityPercentage: e.target.checked ? formData.disabilityPercentage : undefined,
                    })
                  }
                  className="w-4 h-4 mt-0.5 rounded text-blue-900 border-slate-300 focus:ring-blue-900"
                />
                <div>
                  <span className="text-xs font-bold text-slate-900 block">Person with Disability</span>
                  <span className="text-[11px] text-slate-500">Benchmark disability (40%+)</span>
                </div>
              </label>
            </div>

            {/* Conditional Disability Percentage Input */}
            {formData.isPersonWithDisability && (
              <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 text-xs">
                <label className="block font-bold text-indigo-900 mb-1">Certified Disability Percentage (%)</label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="40"
                    max="100"
                    value={formData.disabilityPercentage ?? ''}
                    onChange={(e) => {
                      const parsed = e.target.value === '' ? undefined : parseInt(e.target.value, 10);
                      updateFormField(
                        'disabilityPercentage',
                        parsed !== undefined && !Number.isNaN(parsed) ? parsed : undefined
                      );
                    }}
                    placeholder="e.g. 40"
                    className="w-32 px-3 py-2 rounded-lg border border-indigo-300 bg-white text-sm"
                  />
                  <span className="text-indigo-700">Requires certified UDID card or government disability certificate</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 3: Educational Information */}
        {currentStep === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Step 3: Educational Qualifications</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Scholarships on NSP, AICTE, and state portals verify education stage and minimum marks.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Current Education Stage</label>
                <select
                  name="educationLevel"
                  value={formData.educationLevel || ''}
                  onChange={(e) => updateFormField('educationLevel', (e.target.value || undefined) as any)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-900/30 text-sm bg-white"
                >
                  <option value="">Select Education Level</option>
                  {EDUCATION_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
                {renderFieldSuggestions(suggestions.educationLevel, formData.educationLevel, (val) =>
                  updateFormField('educationLevel', val as EducationLevel)
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Current Course / Stream</label>
                <SuggestionInput
                  type="text"
                  name="currentCourse"
                  autoComplete="on"
                  value={formData.currentCourse ?? ''}
                  onChange={(val) => updateFormField('currentCourse', val)}
                  suggestions={suggestions.currentCourse}
                  placeholder="e.g. B.Tech, B.Sc Nursing, Class 12 Science, ITI Electrician"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-900/30 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Institution Type</label>
                <select
                  name="institutionType"
                  value={formData.institutionType || ''}
                  onChange={(e) => updateFormField('institutionType', (e.target.value || undefined) as any)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-900/30 text-sm bg-white"
                >
                  <option value="">Select Institution Type</option>
                  <option value="Government">Government Institution / University</option>
                  <option value="Private Aided">Government-Aided Private College</option>
                  <option value="Private Unaided">Private Unaided Institution</option>
                  <option value="Autonomous">Autonomous / Institute of National Importance</option>
                </select>
                {renderFieldSuggestions(suggestions.institutionType, formData.institutionType, (val) =>
                  updateFormField('institutionType', val as any)
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Previous Exam Marks / Percentage (%)
                </label>
                <SuggestionInput
                  type="number"
                  name="previousExamPercentage"
                  autoComplete="off"
                  min="0"
                  max="100"
                  step="0.1"
                  value={formData.previousExamPercentage ?? ''}
                  onChange={(val) => {
                    const parsed = val === '' ? undefined : parseFloat(val);
                    updateFormField(
                      'previousExamPercentage',
                      parsed !== undefined && !Number.isNaN(parsed) ? parsed : undefined
                    );
                  }}
                  suggestions={suggestions.previousExamPercentage}
                  formatSuggestion={(val) => `${val}%`}
                  placeholder="e.g. 84.5"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-900/30 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Year of Study (Helps prioritize 1st-year & renewal scholarships)
                </label>
                <select
                  name="yearOfStudy"
                  value={formData.yearOfStudy || ''}
                  onChange={(e) => updateFormField('yearOfStudy', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-900/30 text-sm bg-white"
                >
                  <option value="">Select Year of Study</option>
                  <option value="1st Year">1st Year (Fresh Entrant)</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="4th Year / Final Year">4th Year / Final Year</option>
                  <option value="Class 11 / 1st PUC">Class 11 / 1st PUC</option>
                  <option value="Class 12 / 2nd PUC">Class 12 / 2nd PUC</option>
                  <option value="Postgraduate Year 1">Postgraduate Year 1</option>
                  <option value="Postgraduate Year 2">Postgraduate Year 2</option>
                </select>
                {renderFieldSuggestions(suggestions.yearOfStudy, formData.yearOfStudy, (val) =>
                  updateFormField('yearOfStudy', val)
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: Occupation & Landholding */}
        {currentStep === 4 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Step 4: Occupation & Livelihood</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Farmers, artisans, and self-employed entrepreneurs qualify for specific central loans, subsidies, and grants.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">Primary Occupation</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {OCCUPATION_TYPES.map((occ) => (
                  <button
                    key={occ}
                    type="button"
                    onClick={() => {
                      const farmerOcc = occ === 'Farmer' || occ === 'Agricultural Labourer';
                      updateFormFields({
                        occupation: occ,
                        isFarmer: farmerOcc,
                      });
                    }}
                    className={`p-2.5 rounded-xl text-xs font-semibold border transition-all text-left flex items-center justify-between ${
                      formData.occupation === occ
                        ? 'bg-blue-900 text-white border-blue-900 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span>{occ}</span>
                    {formData.occupation === occ && <Check className="w-3.5 h-3.5 text-amber-300" />}
                  </button>
                ))}
              </div>
              {renderFieldSuggestions(suggestions.occupation, formData.occupation, (val) => {
                const occ = val as OccupationType;
                updateFormFields({
                  occupation: occ,
                  isFarmer: occ === 'Farmer' || occ === 'Agricultural Labourer',
                });
              })}
            </div>

            {/* Farmer Specific Conditional Section */}
            {(formData.occupation === 'Farmer' || formData.isFarmer) && (
              <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-950 uppercase tracking-wide">
                  <span>🌾 Agricultural Landholding Details (for PM-KISAN & Subsidies)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Total Cultivable Landholding (in Acres)
                    </label>
                    <SuggestionInput
                      type="number"
                      name="landholdingAcres"
                      autoComplete="off"
                      step="0.1"
                      min="0"
                      value={formData.landholdingAcres ?? ''}
                      onChange={(val) => {
                        const parsed = val === '' ? undefined : parseFloat(val);
                        updateFormField(
                          'landholdingAcres',
                          parsed !== undefined && !Number.isNaN(parsed) ? parsed : undefined
                        );
                      }}
                      suggestions={suggestions.landholdingAcres}
                      formatSuggestion={(val) => `${val} acres`}
                      placeholder="e.g. 3.5"
                      className="w-full px-3 py-2 rounded-xl border border-emerald-300 bg-white text-sm"
                    />
                    <span className="text-[11px] text-slate-500 mt-0.5 block">
                      Small/Marginal farmer criteria is up to 5 acres (2 hectares).
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Kisan Credit Card (KCC)</label>
                    <select
                      value={
                        formData.hasKisanCreditCard === undefined
                          ? ''
                          : formData.hasKisanCreditCard
                          ? 'yes'
                          : 'no'
                      }
                      onChange={(e) =>
                        updateFormField(
                          'hasKisanCreditCard',
                          e.target.value === '' ? undefined : e.target.value === 'yes'
                        )
                      }
                      className="w-full px-3 py-2 rounded-xl border border-emerald-300 bg-white text-sm"
                    >
                      <option value="">Select Option</option>
                      <option value="yes">Yes, have active KCC card</option>
                      <option value="no">No KCC card yet</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Bank Account Check */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-900">Direct Benefit Transfer (DBT) Bank Account</p>
                <p className="text-[11px] text-slate-500">
                  Do you possess an active bank account seeded with Aadhaar for receiving DBT funds?
                </p>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!!formData.hasBankAccount}
                  onChange={(e) => updateFormField('hasBankAccount', e.target.checked)}
                  className="w-4 h-4 rounded text-blue-900 border-slate-300 focus:ring-blue-900"
                />
                <span className="text-xs font-bold text-slate-700">Yes, Available</span>
              </label>
            </div>
          </div>
        )}

        {/* STEP 5: Additional Specifics */}
        {currentStep === 5 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Step 5: Additional Scheme Specifics</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Some flagship schemes have specific family or income-tax exclusion regulations.
              </p>
            </div>

            <div className="space-y-3">
              <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
                <p className="text-xs font-bold text-slate-800">Is any family member paying Income Tax or holding Govt Gazetted post?</p>
                <p className="text-[11px] text-slate-500">
                  Income tax payees are excluded from PM-KISAN and BPL schemes by official regulation.
                </p>
                <div className="flex gap-4 pt-1">
                  <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="radio"
                      name="taxpayer"
                      checked={isIncomeTaxPayer === false}
                      onChange={() => setIsIncomeTaxPayer(false)}
                      className="text-blue-900"
                    />
                    <span>No (Non-taxpaying agricultural / middle family)</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="radio"
                      name="taxpayer"
                      checked={isIncomeTaxPayer === true}
                      onChange={() => setIsIncomeTaxPayer(true)}
                      className="text-blue-900"
                    />
                    <span>Yes (Paying Income Tax)</span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 6: Review & Informed Consent */}
        {currentStep === 6 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Step 6: Review Profile & Run Match</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Review your entered information. Our engine will match your parameters against all active schemes.
              </p>
            </div>

            {/* Profile Snapshot Summary */}
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="font-bold text-slate-900 uppercase tracking-wider text-[11px]">
                  Entered Profile Summary
                </span>
                <button
                  type="button"
                  onClick={() => goToStep(1)}
                  className="text-blue-800 font-bold hover:underline"
                >
                  Edit Information
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <span className="text-slate-400 block text-[10px]">Name</span>
                  <strong className="text-slate-800">{formData.fullName?.trim() || 'Not provided'}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Age / Gender</span>
                  <strong className="text-slate-800">
                    {formData.age ? `${formData.age} yrs` : 'Not provided'} • {formData.gender || 'Not provided'}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">State Domicile</span>
                  <strong className="text-slate-800">{formData.state || 'Not provided'}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Residence</span>
                  <strong className="text-slate-800">{formData.residenceArea || 'Not provided'}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Social Category</span>
                  <strong className="text-slate-800">{formData.category || 'Not provided'}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Family Income</span>
                  <strong className="text-slate-800">
                    {formData.annualFamilyIncome !== undefined
                      ? `₹${Number(formData.annualFamilyIncome).toLocaleString('en-IN')}/yr`
                      : 'Not provided'}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Education</span>
                  <strong className="text-slate-800 truncate block">
                    {formData.educationLevel || 'Not provided'}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Occupation</span>
                  <strong className="text-slate-800">{formData.occupation || 'Not provided'}</strong>
                </div>
              </div>
            </div>

            {/* Privacy Declaration Guarantee */}
            <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-blue-900 flex items-start gap-3">
              <Shield className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Zero Credentials Collected Guarantee</p>
                <p className="text-blue-800 text-[11px] mt-0.5 leading-relaxed">
                  We do not ask for or store your Aadhaar number, bank account number, or confidential credentials.
                  All submissions are processed as local demographic rules to discover relevant government benefits.
                </p>
              </div>
            </div>

            {/* Consent Checkbox */}
            <label className="flex items-start gap-3 p-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer">
              <input
                type="checkbox"
                checked={!!formData.consentGiven}
                onChange={(e) => {
                  updateFormField('consentGiven', e.target.checked);
                  setValidationError(null);
                }}
                className="w-4 h-4 mt-0.5 rounded text-blue-900 border-slate-300 focus:ring-blue-900"
              />
              <span className="text-xs text-slate-700 leading-relaxed">
                I hereby declare that the personal, educational, and economic information provided above is true to the
                best of my knowledge, and I consent to SchemeConnect India evaluating my preliminary eligibility against
                official Central & State schemes.
              </span>
            </label>
          </div>
        )}
      </div>

      {/* Stepper Navigation Footer */}
      <div className="bg-slate-50 px-6 sm:px-8 py-4 border-t border-slate-200 flex items-center justify-between">
        {currentStep > 1 ? (
          <button
            type="button"
            onClick={prevStep}
            className="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-200/60 text-slate-700 text-xs font-bold transition-colors flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            Previous
          </button>
        ) : (
          <div />
        )}

        {currentStep < totalSteps ? (
          <button
            type="button"
            onClick={handleNext}
            className="px-6 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-bold transition-colors shadow-md flex items-center gap-1.5"
          >
            <span>Continue</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubmitAssessment}
            disabled={isEvaluating}
            className="px-7 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-extrabold transition-all shadow-lg flex items-center gap-2 disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4 text-amber-300 animate-spin" />
            <span>{isEvaluating ? 'Evaluating Rules...' : 'Run Eligibility Check Now'}</span>
          </button>
        )}
      </div>
    </div>
  );
};
