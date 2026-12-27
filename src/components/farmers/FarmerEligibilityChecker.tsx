/**
 * SchemeConnect India - Farmer Eligibility Checker
 * Collects farmer demographics, landholding, farmer category, crop type, and optional caste
 * to run transparent preliminary matching across active Central & State farmer schemes.
 */

import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Sprout,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';
import { FarmerCategory, FarmerEligibilityInput, SocialCategory } from '../../types/index.ts';
import { INDIAN_STATES, KARNATAKA_DISTRICTS, FARMER_CROP_TYPES } from '../../data/schemes.ts';

interface FarmerEligibilityCheckerProps {
  lang: 'en' | 'kn';
  onSubmit: (input: FarmerEligibilityInput) => void;
  onReset: () => void;
  hasResults: boolean;
  eligibleCount: number;
  potentialCount: number;
  notEligibleCount: number;
  initialValues?: Partial<FarmerEligibilityInput>;
}

const LABELS = {
  en: {
    title: 'Smart Farmer Eligibility Checker',
    subtitle:
      'Enter your farm, landholding, and crop details below to discover Central and State agricultural schemes you may qualify for.',
    farmerName: 'Farmer Name',
    farmerNamePlaceholder: 'e.g., Basavaraj Gowda',
    age: 'Age (Years)',
    state: 'State',
    district: 'District',
    districtPlaceholder: 'Select or enter district',
    income: 'Annual Family Income (₹)',
    landholding: 'Landholding Size (Acres)',
    landholdingHint: 'Marginal ≤ 2.5 ac · Small 2.5–5 ac · Other > 5 ac',
    farmerCategory: 'Farmer Category',
    cropType: 'Primary Crop Type',
    casteCategory: 'Caste Category (Optional — used for enhanced SC/ST subsidy tiers)',
    casteOptional: 'Prefer not to specify / Open',
    submitBtn: 'Find Eligible Farmer Schemes',
    resetBtn: 'Reset Form',
    advisoryTitle: 'Preliminary Eligibility Notice',
    advisoryBody:
      'Results are preliminary estimates based on published government guidelines. SchemeConnect India never guarantees approval — final sanction depends on official verification of RTC/Pahani, FRUITS ID, and Aadhaar e-KYC on the designated .gov.in portal.',
    summaryLikely: 'Likely Eligible',
    summaryCheck: 'Needs Verification',
    summaryNot: 'Not Eligible',
  },
  kn: {
    title: 'ಸ್ಮಾರ್ಟ್ ರೈತ ಅರ್ಹತಾ ಪರಿಶೀಲನೆ',
    subtitle:
      'ನಿಮ್ಮ ಜಮೀನು, ಆದಾಯ ಮತ್ತು ಬೆಳೆಯ ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ ನಿಮಗೆ ಅರ್ಹವಾಗಬಹುದಾದ ಕೇಂದ್ರ ಮತ್ತು ರಾಜ್ಯ ಕೃಷಿ ಯೋಜನೆಗಳನ್ನು ತಿಳಿಯಿರಿ.',
    farmerName: 'ರೈತರ ಹೆಸರು',
    farmerNamePlaceholder: 'ಉದಾ: ಬಸವರಾಜ್ ಗೌಡ',
    age: 'ವಯಸ್ಸು (ವರ್ಷ)',
    state: 'ರಾಜ್ಯ',
    district: 'ಜಿಲ್ಲೆ',
    districtPlaceholder: 'ಜಿಲ್ಲೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ ನಮೂದಿಸಿ',
    income: 'ವಾರ್ಷಿಕ ಕುಟುಂಬ ಆದಾಯ (₹)',
    landholding: 'ಜಮೀನಿನ ವಿಸ್ತೀರ್ಣ (ಎಕರೆಗಳಲ್ಲಿ)',
    landholdingHint: 'ಅತಿ ಸಣ್ಣ ≤ 2.5 ಎಕರೆ · ಸಣ್ಣ 2.5–5 ಎಕರೆ · ಇತರೆ > 5 ಎಕರೆ',
    farmerCategory: 'ರೈತರ ವರ್ಗ',
    cropType: 'ಪ್ರಮುಖ ಬೆಳೆ',
    casteCategory: 'ಜಾತಿ ವರ್ಗ (ಐಚ್ಛಿಕ — SC/ST ಹೆಚ್ಚುವರಿ ಸಬ್ಸಿಡಿ ಮಾಹಿತಿಗಾಗಿ)',
    casteOptional: 'ಸಾಮಾನ್ಯ / ನಮೂದಿಸಿಲ್ಲ',
    submitBtn: 'ಅರ್ಹ ರೈತ ಯೋಜನೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ',
    resetBtn: 'ಮರುಹೊಂದಿಸಿ',
    advisoryTitle: 'ಪ್ರಾಥಮಿಕ ಅರ್ಹತಾ ಸೂಚನೆ',
    advisoryBody:
      'ಈ ಫಲಿತಾಂಶಗಳು ಕೇವಲ ಪ್ರಾಥಮಿಕ ಮಾರ್ಗದರ್ಶನವಾಗಿದೆ. ಅಧಿಕೃತ ಸರ್ಕಾರಿ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ RTC/ಪಹಣಿ, FRUITS ID ಮತ್ತು ಆಧಾರ್ e-KYC ಪರಿಶೀಲನೆಯ ನಂತರವೇ ಅಂತಿಮ ಅರ್ಹತೆ ನಿರ್ಧಾರವಾಗುತ್ತದೆ.',
    summaryLikely: 'ಸಂಭಾವ್ಯ ಅರ್ಹ',
    summaryCheck: 'ಪರಿಶೀಲನೆ ಅಗತ್ಯ',
    summaryNot: 'ಅರ್ಹರಲ್ಲ',
  },
};

export const FarmerEligibilityChecker: React.FC<FarmerEligibilityCheckerProps> = ({
  lang,
  onSubmit,
  onReset,
  hasResults,
  eligibleCount,
  potentialCount,
  notEligibleCount,
  initialValues,
}) => {
  const t = LABELS[lang];

  const [farmerName, setFarmerName] = useState(initialValues?.farmerName || '');
  const [age, setAge] = useState<string>(initialValues?.age ? String(initialValues.age) : '38');
  const [state, setState] = useState(initialValues?.state || 'Karnataka');
  const [district, setDistrict] = useState(initialValues?.district || 'Mandya');
  const [annualFamilyIncome, setAnnualFamilyIncome] = useState<string>(
    initialValues?.annualFamilyIncome !== undefined ? String(initialValues.annualFamilyIncome) : '180000'
  );
  const [landholdingAcres, setLandholdingAcres] = useState<string>(
    initialValues?.landholdingAcres !== undefined ? String(initialValues.landholdingAcres) : '2.5'
  );
  const [farmerCategory, setFarmerCategory] = useState<FarmerCategory>(
    initialValues?.farmerCategory || 'Small'
  );
  const [cropType, setCropType] = useState(initialValues?.cropType || 'Ragi / Millets (Siridhanya)');
  const [casteCategory, setCasteCategory] = useState<SocialCategory | ''>(
    initialValues?.casteCategory || ''
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLandholdingChange = (val: string) => {
    setLandholdingAcres(val);
    const num = Number(val);
    if (!Number.isNaN(num) && num >= 0) {
      if (num <= 2.5) setFarmerCategory('Marginal');
      else if (num <= 5) setFarmerCategory('Small');
      else setFarmerCategory('Other');
    }
  };

  const handleStateChange = (nextState: string) => {
    setState(nextState);
    if (nextState === 'Karnataka' && !KARNATAKA_DISTRICTS.includes(district)) {
      setDistrict('Mandya');
    } else if (nextState !== 'Karnataka' && KARNATAKA_DISTRICTS.includes(district)) {
      setDistrict('');
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const parsedAge = Number(age);
    const parsedIncome = Number(annualFamilyIncome);
    const parsedLand = Number(landholdingAcres);

    if (!farmerName.trim()) {
      setErrorMsg(lang === 'kn' ? 'ದಯವಿಟ್ಟು ರೈತರ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.' : 'Please enter the farmer name.');
      return;
    }
    if (Number.isNaN(parsedAge) || parsedAge < 18 || parsedAge > 100) {
      setErrorMsg(
        lang === 'kn'
          ? 'ವಯಸ್ಸು 18 ರಿಂದ 100 ವರ್ಷಗಳ ಒಳಗಿರಬೇಕು.'
          : 'Please enter a valid age between 18 and 100 years.'
      );
      return;
    }
    if (Number.isNaN(parsedIncome) || parsedIncome < 0) {
      setErrorMsg(
        lang === 'kn'
          ? 'ದಯವಿಟ್ಟು ಮಾನ್ಯವಾದ ವಾರ್ಷಿಕ ಆದಾಯವನ್ನು ನಮೂದಿಸಿ.'
          : 'Please enter a valid non-negative annual family income.'
      );
      return;
    }
    if (Number.isNaN(parsedLand) || parsedLand < 0 || parsedLand > 500) {
      setErrorMsg(
        lang === 'kn'
          ? 'ದಯವಿಟ್ಟು ಮಾನ್ಯವಾದ ಜಮೀನಿನ ವಿಸ್ತೀರ್ಣವನ್ನು (0 ರಿಂದ 500 ಎಕರೆ) ನಮೂದಿಸಿ.'
          : 'Please enter a valid landholding size between 0 and 500 acres.'
      );
      return;
    }

    onSubmit({
      farmerName: farmerName.trim(),
      age: parsedAge,
      state,
      district: district.trim() || (state === 'Karnataka' ? 'Bengaluru Rural' : 'District'),
      annualFamilyIncome: parsedIncome,
      landholdingAcres: parsedLand,
      farmerCategory,
      cropType,
      casteCategory,
    });
  };

  const handleResetClick = () => {
    setFarmerName('');
    setAge('38');
    setState('Karnataka');
    setDistrict('Mandya');
    setAnnualFamilyIncome('180000');
    setLandholdingAcres('2.5');
    setFarmerCategory('Small');
    setCropType('Ragi / Millets (Siridhanya)');
    setCasteCategory('');
    setErrorMsg(null);
    onReset();
  };

  return (
    <section
      id="farmer-eligibility-checker"
      className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden"
    >
      {/* Header */}
      <div className="px-6 py-5 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/70">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
            <Sprout className="w-4 h-4 text-emerald-700" />
            <span>{lang === 'kn' ? 'ಕೃಷಿ ಅರ್ಹತಾ ಎಂಜಿನ್' : 'Rule-Based Agricultural Screening'}</span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
            {t.title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">{t.subtitle}</p>
        </div>

        {hasResults && (
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold shrink-0 bg-white border border-slate-200 rounded-xl px-4 py-2.5">
            <div className="flex items-center gap-1.5 text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span className="font-mono tabular-nums font-bold">{eligibleCount}</span>
              <span>{t.summaryLikely}</span>
            </div>
            <span className="text-slate-300" aria-hidden="true">|</span>
            <div className="flex items-center gap-1.5 text-amber-800">
              <AlertCircle className="w-4 h-4 text-amber-600" />
              <span className="font-mono tabular-nums font-bold">{potentialCount}</span>
              <span>{t.summaryCheck}</span>
            </div>
            <span className="text-slate-300" aria-hidden="true">|</span>
            <div className="flex items-center gap-1.5 text-slate-600">
              <span className="font-mono tabular-nums font-bold">{notEligibleCount}</span>
              <span>{t.summaryNot}</span>
            </div>
          </div>
        )}
      </div>

      {/* Form Body */}
      <form onSubmit={handleFormSubmit} className="p-6 space-y-5">
        {errorMsg && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-800 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* 1. Farmer Name */}
          <div className="space-y-1.5">
            <label htmlFor="farmer-name" className="block text-xs font-bold text-slate-700">
              {t.farmerName} <span className="text-red-600">*</span>
            </label>
            <input
              id="farmer-name"
              type="text"
              value={farmerName}
              onChange={(e) => setFarmerName(e.target.value)}
              placeholder={t.farmerNamePlaceholder}
              maxLength={80}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/25 focus:border-emerald-700"
            />
          </div>

          {/* 2. Age */}
          <div className="space-y-1.5">
            <label htmlFor="farmer-age" className="block text-xs font-bold text-slate-700">
              {t.age} <span className="text-red-600">*</span>
            </label>
            <input
              id="farmer-age"
              type="number"
              min={18}
              max={100}
              value={age}
              onChange={(e) => setAge(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/25 focus:border-emerald-700"
            />
          </div>

          {/* 3. State */}
          <div className="space-y-1.5">
            <label htmlFor="farmer-state" className="block text-xs font-bold text-slate-700">
              {t.state} <span className="text-red-600">*</span>
            </label>
            <select
              id="farmer-state"
              value={state}
              onChange={(e) => handleStateChange(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/25 focus:border-emerald-700"
            >
              {INDIAN_STATES.filter((s) => s !== 'All India').map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* 4. District */}
          <div className="space-y-1.5">
            <label htmlFor="farmer-district" className="block text-xs font-bold text-slate-700">
              {t.district} <span className="text-red-600">*</span>
            </label>
            {state === 'Karnataka' ? (
              <select
                id="farmer-district"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/25 focus:border-emerald-700"
              >
                {KARNATAKA_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id="farmer-district"
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder={t.districtPlaceholder}
                maxLength={60}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/25 focus:border-emerald-700"
              />
            )}
          </div>

          {/* 5. Annual Family Income */}
          <div className="space-y-1.5">
            <label htmlFor="farmer-income" className="block text-xs font-bold text-slate-700">
              {t.income} <span className="text-red-600">*</span>
            </label>
            <input
              id="farmer-income"
              type="number"
              min={0}
              step={5000}
              value={annualFamilyIncome}
              onChange={(e) => setAnnualFamilyIncome(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/25 focus:border-emerald-700"
            />
          </div>

          {/* 6. Landholding Size */}
          <div className="space-y-1.5">
            <label htmlFor="farmer-land" className="block text-xs font-bold text-slate-700">
              {t.landholding} <span className="text-red-600">*</span>
            </label>
            <input
              id="farmer-land"
              type="number"
              min={0}
              max={500}
              step={0.1}
              value={landholdingAcres}
              onChange={(e) => handleLandholdingChange(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/25 focus:border-emerald-700"
            />
            <p className="text-[11px] text-slate-500">{t.landholdingHint}</p>
          </div>

          {/* 7. Farmer Category */}
          <div className="space-y-1.5">
            <label htmlFor="farmer-category" className="block text-xs font-bold text-slate-700">
              {t.farmerCategory} <span className="text-red-600">*</span>
            </label>
            <select
              id="farmer-category"
              value={farmerCategory}
              onChange={(e) => setFarmerCategory(e.target.value as FarmerCategory)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/25 focus:border-emerald-700"
            >
              <option value="Marginal">
                {lang === 'kn' ? 'ಅತಿ ಸಣ್ಣ ರೈತ (Marginal — ≤ 2.5 ಎಕರೆ)' : 'Marginal Farmer (≤ 2.5 Acres / 1 Ha)'}
              </option>
              <option value="Small">
                {lang === 'kn' ? 'ಸಣ್ಣ ರೈತ (Small — 2.5 ರಿಂದ 5 ಎಕರೆ)' : 'Small Farmer (2.5 – 5 Acres / 1–2 Ha)'}
              </option>
              <option value="Other">
                {lang === 'kn' ? 'ಇತರೆ / ದೊಡ್ಡ ರೈತ (Other — > 5 ಎಕರೆ)' : 'Other Farmer (> 5 Acres / > 2 Ha)'}
              </option>
            </select>
          </div>

          {/* 8. Crop Type */}
          <div className="space-y-1.5">
            <label htmlFor="farmer-crop" className="block text-xs font-bold text-slate-700">
              {t.cropType} <span className="text-red-600">*</span>
            </label>
            <select
              id="farmer-crop"
              value={cropType}
              onChange={(e) => setCropType(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/25 focus:border-emerald-700"
            >
              {FARMER_CROP_TYPES.map((crop) => (
                <option key={crop} value={crop}>
                  {crop}
                </option>
              ))}
            </select>
          </div>

          {/* 9. Caste Category (Optional) */}
          <div className="space-y-1.5">
            <label htmlFor="farmer-caste" className="block text-xs font-bold text-slate-700">
              {t.casteCategory}
            </label>
            <select
              id="farmer-caste"
              value={casteCategory}
              onChange={(e) => setCasteCategory(e.target.value as SocialCategory | '')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/25 focus:border-emerald-700"
            >
              <option value="">{t.casteOptional}</option>
              <option value="General">General</option>
              <option value="OBC">OBC</option>
              <option value="SC">SC (Scheduled Caste)</option>
              <option value="ST">ST (Scheduled Tribe)</option>
              <option value="EWS">EWS</option>
              <option value="Minority">Minority</option>
            </select>
          </div>
        </div>

        {/* Actions & Official Disclaimer */}
        <div className="pt-2 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-t border-slate-100">
          <div className="flex items-start gap-2 text-xs text-slate-600 max-w-2xl">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong className="text-slate-800">{t.advisoryTitle}:</strong> {t.advisoryBody}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {hasResults && (
              <button
                type="button"
                onClick={handleResetClick}
                className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t.resetBtn}</span>
              </button>
            )}
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs sm:text-sm shadow-sm transition-colors flex items-center gap-2 whitespace-nowrap active:scale-95"
            >
              <span>{t.submitBtn}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </form>
    </section>
  );
};
