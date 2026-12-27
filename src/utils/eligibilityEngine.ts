/**
 * SchemeConnect India - Smart Rule-Based Eligibility Matching Engine
 * Evaluates citizen profile data against Central and State scheme eligibility criteria.
 */

import {
  Scheme,
  UserProfile,
  SchemeMatchResult,
  RuleEvaluationResult,
  MatchStatus,
  EligibilityAssessmentSummary,
  FarmerEligibilityInput,
  SocialCategory,
} from '../types/index.ts';

/**
 * Return the category-matched implementing department for multi-department schemes
 * (e.g., Backward Classes Welfare Department for OBC students on Karnataka SSP).
 */
export function getRelevantDepartmentLabel(scheme: Scheme, category?: SocialCategory | string): string {
  if (scheme.id === 'sch-karnataka-ssp') {
    if (category === 'OBC') return 'Backward Classes Welfare Department, Govt. of Karnataka';
    if (category === 'SC') return 'Social Welfare Department (SC), Govt. of Karnataka';
    if (category === 'ST') return 'Tribal Welfare Department (ST), Govt. of Karnataka';
    if (category === 'Minority') return 'Minority Welfare Department, Govt. of Karnataka';
    if (category === 'EWS') return 'Collegiate / Technical Education Department, Govt. of Karnataka';
  }
  return scheme.implementingMinistry;
}

/**
 * Return a single concise, beginner-friendly missing-info or status hint for collapsed cards.
 */
export function getPrimaryMissingHint(matchResult?: SchemeMatchResult): string | null {
  if (!matchResult) return null;
  if (matchResult.matchStatus === 'likely_eligible') {
    return 'Matches your profile criteria';
  }
  const firstGap = matchResult.gapDetails?.[0];
  if (firstGap) {
    if (firstGap.ruleName === 'Age Limit') return 'Add Date of Birth to check eligibility';
    if (firstGap.ruleName === 'Income Ceiling' && firstGap.severity === 'missing_info') {
      return 'Add family income to check eligibility';
    }
    if (firstGap.ruleName === 'Education Qualification' && firstGap.severity === 'missing_info') {
      return 'Add education level to check eligibility';
    }
    if (firstGap.ruleName === 'Social Category' && firstGap.severity === 'missing_info') {
      return 'Add social category to check eligibility';
    }
    if (firstGap.ruleName === 'State Domicile' && firstGap.severity === 'missing_info') {
      return 'Select your home state to check eligibility';
    }
    if (firstGap.ruleName === 'Gender Requirement' && firstGap.severity === 'missing_info') {
      return 'Select gender to check eligibility';
    }
    if (firstGap.ruleName === 'Study Year') {
      return firstGap.explanation;
    }
    if (firstGap.severity === 'missing_info') {
      const lower = firstGap.explanation.toLowerCase();
      if (lower.includes('age') || lower.includes('birth')) return 'Add Date of Birth to check eligibility';
      if (lower.includes('income')) return 'Add family income to check eligibility';
      if (lower.includes('percentage') || lower.includes('mark')) return 'Add exam percentage to check eligibility';
      if (lower.includes('bpl')) return 'Confirm BPL card status in Profile';
      if (lower.includes('disability')) return 'Confirm disability status in Profile';
      if (lower.includes('residence') || lower.includes('rural') || lower.includes('urban')) {
        return 'Select Rural/Urban residence in Profile';
      }
      if (lower.includes('minority')) return 'Confirm minority status in Profile';
      return `Needs ${firstGap.ruleName.toLowerCase()} check`;
    }
    return firstGap.explanation;
  }
  if (matchResult.missingOrUnverifiedInfo.length > 0) {
    return matchResult.missingOrUnverifiedInfo[0];
  }
  return null;
}

/**
 * Calculate age from date of birth string (YYYY-MM-DD)
 */
export function calculateAge(dobString?: string): number | undefined {
  if (!dobString) return undefined;
  const dob = new Date(dobString);
  if (isNaN(dob.getTime())) return undefined;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age >= 0 ? age : undefined;
}

/**
 * Evaluate single scheme against a user profile
 */
export function evaluateSchemeEligibility(
  scheme: Scheme,
  profile: Partial<UserProfile>
): SchemeMatchResult {
  const rules = scheme.eligibilityRules;
  const evaluations: RuleEvaluationResult[] = [];
  const positiveReasons: string[] = [];
  const missingOrUnverifiedInfo: string[] = [];
  const unmetCriteria: string[] = [];

  // Computed age
  const userAge = profile.age ?? calculateAge(profile.dateOfBirth);

  // 1. Age Evaluation
  if (rules.minAge !== undefined || rules.maxAge !== undefined) {
    if (userAge === undefined) {
      missingOrUnverifiedInfo.push('Age not specified (required for age criteria)');
      evaluations.push({
        ruleName: 'Age Limit',
        description: `Age must be ${rules.minAge !== undefined ? `at least ${rules.minAge}` : ''} ${
          rules.maxAge !== undefined ? `and at most ${rules.maxAge}` : ''
        } years`,
        userValue: 'Not provided',
        requiredValue: `${rules.minAge ?? 0} - ${rules.maxAge ?? 'No limit'} yrs`,
        isMandatory: true,
        status: 'needs_verification',
        reason: 'Date of birth or age is required to verify age eligibility.',
      });
    } else {
      const minPass = rules.minAge === undefined || userAge >= rules.minAge;
      const maxPass = rules.maxAge === undefined || userAge <= rules.maxAge;
      if (minPass && maxPass) {
        positiveReasons.push(`Age (${userAge} yrs) satisfies criteria (${rules.minAge ?? 0} - ${rules.maxAge ?? 'no max'} yrs)`);
        evaluations.push({
          ruleName: 'Age Limit',
          description: `Age range: ${rules.minAge ?? 0} to ${rules.maxAge ?? 'open'} years`,
          userValue: `${userAge} years`,
          requiredValue: `${rules.minAge ?? 0} - ${rules.maxAge ?? 'open'} yrs`,
          isMandatory: true,
          status: 'passed',
          reason: `Applicant is ${userAge} years old, which falls within the eligible range.`,
        });
      } else {
        const failureReason = !minPass
          ? `Current age (${userAge} yrs) is below minimum required (${rules.minAge} yrs)`
          : `Current age (${userAge} yrs) exceeds maximum limit (${rules.maxAge} yrs)`;
        unmetCriteria.push(failureReason);
        evaluations.push({
          ruleName: 'Age Limit',
          description: `Age range: ${rules.minAge ?? 0} to ${rules.maxAge ?? 'open'} years`,
          userValue: `${userAge} years`,
          requiredValue: `${rules.minAge ?? 0} - ${rules.maxAge ?? 'open'} yrs`,
          isMandatory: true,
          status: 'failed',
          reason: failureReason,
        });
      }
    }
  }

  // 2. Gender Evaluation
  if (rules.gender && rules.gender.length > 0 && !rules.gender.includes('All')) {
    if (!profile.gender) {
      missingOrUnverifiedInfo.push('Gender not selected');
      evaluations.push({
        ruleName: 'Gender Requirement',
        description: `Scheme restricted to: ${rules.gender.join(', ')}`,
        userValue: 'Not provided',
        requiredValue: rules.gender.join(', '),
        isMandatory: true,
        status: 'needs_verification',
        reason: 'Please declare gender to confirm eligibility.',
      });
    } else if (rules.gender.includes(profile.gender)) {
      positiveReasons.push(`Gender (${profile.gender}) matches scheme target beneficiaries`);
      evaluations.push({
        ruleName: 'Gender Requirement',
        description: `Applicable for: ${rules.gender.join(', ')}`,
        userValue: profile.gender,
        requiredValue: rules.gender.join(', '),
        isMandatory: true,
        status: 'passed',
        reason: `Applicant gender (${profile.gender}) is eligible.`,
      });
    } else {
      const reason = `Scheme is open only to ${rules.gender.join(', ')} applicants (Applicant: ${profile.gender})`;
      unmetCriteria.push(reason);
      evaluations.push({
        ruleName: 'Gender Requirement',
        description: `Applicable for: ${rules.gender.join(', ')}`,
        userValue: profile.gender,
        requiredValue: rules.gender.join(', '),
        isMandatory: true,
        status: 'failed',
        reason,
      });
    }
  }

  // 3. State / Regional Jurisdiction
  if (rules.states && rules.states.length > 0 && !rules.states.includes('All India')) {
    if (!profile.state) {
      missingOrUnverifiedInfo.push('State of domicile not selected');
      evaluations.push({
        ruleName: 'State Domicile',
        description: `Applicable in: ${rules.states.join(', ')}`,
        userValue: 'Not provided',
        requiredValue: rules.states.join(', '),
        isMandatory: true,
        status: 'needs_verification',
        reason: 'State domicile is required for this State-level scheme.',
      });
    } else if (rules.states.includes(profile.state)) {
      positiveReasons.push(`Resident of eligible State (${profile.state})`);
      evaluations.push({
        ruleName: 'State Domicile',
        description: `Applicable in: ${rules.states.join(', ')}`,
        userValue: profile.state,
        requiredValue: rules.states.join(', '),
        isMandatory: true,
        status: 'passed',
        reason: `User is a resident of ${profile.state}, which is within the scheme coverage area.`,
      });
    } else {
      const reason = `Scheme is active in ${rules.states.join(', ')} (Applicant is from ${profile.state})`;
      unmetCriteria.push(reason);
      evaluations.push({
        ruleName: 'State Domicile',
        description: `Applicable in: ${rules.states.join(', ')}`,
        userValue: profile.state,
        requiredValue: rules.states.join(', '),
        isMandatory: true,
        status: 'failed',
        reason,
      });
    }
  } else {
    positiveReasons.push('National Scheme: Open to residents of all States & Union Territories');
  }

  // 4. Social Category / Caste
  if (rules.allowedCategories && rules.allowedCategories.length > 0) {
    if (!profile.category) {
      missingOrUnverifiedInfo.push('Social category/caste not specified');
      evaluations.push({
        ruleName: 'Social Category',
        description: `Applicable categories: ${rules.allowedCategories.join(', ')}`,
        userValue: 'Not provided',
        requiredValue: rules.allowedCategories.join(', '),
        isMandatory: true,
        status: 'needs_verification',
        reason: 'Caste/Social category is mandatory for targeted community welfare.',
      });
    } else if (rules.allowedCategories.includes(profile.category)) {
      positiveReasons.push(`Category (${profile.category}) matches target beneficiaries (${rules.allowedCategories.join(', ')})`);
      evaluations.push({
        ruleName: 'Social Category',
        description: `Eligible: ${rules.allowedCategories.join(', ')}`,
        userValue: profile.category,
        requiredValue: rules.allowedCategories.join(', '),
        isMandatory: true,
        status: 'passed',
        reason: `Applicant belongs to ${profile.category}, which is explicitly covered.`,
      });
    } else {
      const reason = `Category requirement not met (Scheme covers: ${rules.allowedCategories.join(', ')}; Applicant: ${profile.category})`;
      unmetCriteria.push(reason);
      evaluations.push({
        ruleName: 'Social Category',
        description: `Eligible: ${rules.allowedCategories.join(', ')}`,
        userValue: profile.category,
        requiredValue: rules.allowedCategories.join(', '),
        isMandatory: true,
        status: 'failed',
        reason,
      });
    }
  }

  // 5. Annual Family Income Ceiling
  if (rules.maxFamilyIncome !== undefined) {
    if (profile.annualFamilyIncome === undefined || profile.annualFamilyIncome === null) {
      missingOrUnverifiedInfo.push(`Annual family income not specified (Limit: ₹${rules.maxFamilyIncome.toLocaleString('en-IN')}/year)`);
      evaluations.push({
        ruleName: 'Income Ceiling',
        description: `Annual family income must not exceed ₹${rules.maxFamilyIncome.toLocaleString('en-IN')}`,
        userValue: 'Not provided',
        requiredValue: `Up to ₹${rules.maxFamilyIncome.toLocaleString('en-IN')}`,
        isMandatory: true,
        status: 'needs_verification',
        reason: 'Income details required to evaluate economic means test.',
      });
    } else if (profile.annualFamilyIncome <= rules.maxFamilyIncome) {
      positiveReasons.push(
        `Annual income of ₹${profile.annualFamilyIncome.toLocaleString('en-IN')} is within maximum ceiling of ₹${rules.maxFamilyIncome.toLocaleString('en-IN')}`
      );
      evaluations.push({
        ruleName: 'Income Ceiling',
        description: `Max family income: ₹${rules.maxFamilyIncome.toLocaleString('en-IN')}`,
        userValue: `₹${profile.annualFamilyIncome.toLocaleString('en-IN')}`,
        requiredValue: `≤ ₹${rules.maxFamilyIncome.toLocaleString('en-IN')}`,
        isMandatory: true,
        status: 'passed',
        reason: 'Family income satisfies the economic threshold.',
      });
    } else {
      const reason = `Annual family income (₹${profile.annualFamilyIncome.toLocaleString('en-IN')}) exceeds scheme limit (₹${rules.maxFamilyIncome.toLocaleString('en-IN')})`;
      unmetCriteria.push(reason);
      evaluations.push({
        ruleName: 'Income Ceiling',
        description: `Max family income: ₹${rules.maxFamilyIncome.toLocaleString('en-IN')}`,
        userValue: `₹${profile.annualFamilyIncome.toLocaleString('en-IN')}`,
        requiredValue: `≤ ₹${rules.maxFamilyIncome.toLocaleString('en-IN')}`,
        isMandatory: true,
        status: 'failed',
        reason,
      });
    }
  }

  // 6. BPL (Below Poverty Line) Requirement
  if (rules.bplOnly) {
    if (profile.bplCardHolder === undefined) {
      missingOrUnverifiedInfo.push('BPL / Priority Ration card status not specified');
    } else if (profile.bplCardHolder) {
      positiveReasons.push('Holds valid BPL / Antyodaya status required for scheme');
      evaluations.push({
        ruleName: 'BPL Status',
        description: 'Below Poverty Line ration card required',
        userValue: 'BPL Holder',
        requiredValue: 'BPL / AAY Required',
        isMandatory: true,
        status: 'passed',
        reason: 'Applicant is an authorized BPL beneficiary.',
      });
    } else {
      const reason = 'Scheme is exclusively reserved for Below Poverty Line (BPL) or Antyodaya families';
      unmetCriteria.push(reason);
      evaluations.push({
        ruleName: 'BPL Status',
        description: 'Below Poverty Line ration card required',
        userValue: 'Non-BPL',
        requiredValue: 'BPL / AAY Required',
        isMandatory: true,
        status: 'failed',
        reason,
      });
    }
  }

  // 7. Person with Disability (PwD) Requirement
  if (rules.disabilityRequired) {
    if (profile.isPersonWithDisability === undefined) {
      missingOrUnverifiedInfo.push('Disability status not declared');
    } else if (profile.isPersonWithDisability) {
      const minDisability = rules.minDisabilityPercentage ?? 40;
      const userDisabilityPercent = profile.disabilityPercentage ?? 0;
      if (userDisabilityPercent >= minDisability || profile.disabilityPercentage === undefined) {
        positiveReasons.push(`Person with Disability criteria fulfilled (${minDisability}% benchmark)`);
        evaluations.push({
          ruleName: 'Disability Benchmark',
          description: `Disability certificate with minimum ${minDisability}% required`,
          userValue: `${userDisabilityPercent}%`,
          requiredValue: `≥ ${minDisability}%`,
          isMandatory: true,
          status: 'passed',
          reason: 'Meets minimum certified benchmark disability criteria.',
        });
      } else {
        const reason = `Disability percentage (${userDisabilityPercent}%) is below minimum required benchmark (${minDisability}%)`;
        unmetCriteria.push(reason);
        evaluations.push({
          ruleName: 'Disability Benchmark',
          description: `Minimum ${minDisability}% benchmark disability required`,
          userValue: `${userDisabilityPercent}%`,
          requiredValue: `≥ ${minDisability}%`,
          isMandatory: true,
          status: 'failed',
          reason,
        });
      }
    } else {
      const reason = 'Scheme is dedicated exclusively to Persons with Benchmark Disabilities (PwD)';
      unmetCriteria.push(reason);
      evaluations.push({
        ruleName: 'Disability Status',
        description: 'Disability certificate required',
        userValue: 'No disability declared',
        requiredValue: 'PwD required',
        isMandatory: true,
        status: 'failed',
        reason,
      });
    }
  }

  // 8. Education Level
  if (rules.educationLevels && rules.educationLevels.length > 0) {
    if (!profile.educationLevel) {
      missingOrUnverifiedInfo.push(`Education level not provided (Eligible: ${rules.educationLevels.join(', ')})`);
      evaluations.push({
        ruleName: 'Education Qualification',
        description: `Required level: ${rules.educationLevels.join(', ')}`,
        userValue: 'Not provided',
        requiredValue: rules.educationLevels.join(', '),
        isMandatory: true,
        status: 'needs_verification',
        reason: 'Current level of education required to verify eligibility.',
      });
    } else if (rules.educationLevels.includes(profile.educationLevel)) {
      positiveReasons.push(`Education level (${profile.educationLevel}) matches qualifying courses`);
      evaluations.push({
        ruleName: 'Education Qualification',
        description: `Eligible: ${rules.educationLevels.join(', ')}`,
        userValue: profile.educationLevel,
        requiredValue: rules.educationLevels.join(', '),
        isMandatory: true,
        status: 'passed',
        reason: `Enrolled in eligible education level (${profile.educationLevel}).`,
      });
    } else {
      const reason = `Current education level (${profile.educationLevel}) is not covered (Scheme targets: ${rules.educationLevels.join(', ')})`;
      unmetCriteria.push(reason);
      evaluations.push({
        ruleName: 'Education Qualification',
        description: `Eligible: ${rules.educationLevels.join(', ')}`,
        userValue: profile.educationLevel,
        requiredValue: rules.educationLevels.join(', '),
        isMandatory: true,
        status: 'failed',
        reason,
      });
    }
  }

  // 9. Minimum Academic Marks / Percentage
  if (rules.minAcademicPercentage !== undefined) {
    if (profile.previousExamPercentage === undefined) {
      missingOrUnverifiedInfo.push(`Previous exam percentage not provided (Minimum: ${rules.minAcademicPercentage}%)`);
    } else if (profile.previousExamPercentage >= rules.minAcademicPercentage) {
      positiveReasons.push(`Academic score (${profile.previousExamPercentage}%) satisfies minimum cutoff (${rules.minAcademicPercentage}%)`);
      evaluations.push({
        ruleName: 'Merit / Percentage Cutoff',
        description: `Minimum ${rules.minAcademicPercentage}% in qualifying exam`,
        userValue: `${profile.previousExamPercentage}%`,
        requiredValue: `≥ ${rules.minAcademicPercentage}%`,
        isMandatory: true,
        status: 'passed',
        reason: 'Merit score meets or exceeds the required cutoff threshold.',
      });
    } else {
      const reason = `Academic percentage (${profile.previousExamPercentage}%) is lower than scheme cutoff (${rules.minAcademicPercentage}%)`;
      unmetCriteria.push(reason);
      evaluations.push({
        ruleName: 'Merit / Percentage Cutoff',
        description: `Minimum ${rules.minAcademicPercentage}% in qualifying exam`,
        userValue: `${profile.previousExamPercentage}%`,
        requiredValue: `≥ ${rules.minAcademicPercentage}%`,
        isMandatory: true,
        status: 'failed',
        reason,
      });
    }
  }

  // 10. Occupation Match
  if (rules.occupations && rules.occupations.length > 0) {
    if (!profile.occupation) {
      missingOrUnverifiedInfo.push(`Occupation not selected (Targeted: ${rules.occupations.join(', ')})`);
      evaluations.push({
        ruleName: 'Occupation Profile',
        description: `Targeted occupations: ${rules.occupations.join(', ')}`,
        userValue: 'Not provided',
        requiredValue: rules.occupations.join(', '),
        isMandatory: true,
        status: 'needs_verification',
        reason: 'Applicant occupation is required for occupational welfare.',
      });
    } else if (rules.occupations.includes(profile.occupation)) {
      positiveReasons.push(`Occupation (${profile.occupation}) directly matches target beneficiaries`);
      evaluations.push({
        ruleName: 'Occupation Profile',
        description: `Eligible: ${rules.occupations.join(', ')}`,
        userValue: profile.occupation,
        requiredValue: rules.occupations.join(', '),
        isMandatory: true,
        status: 'passed',
        reason: `Occupation (${profile.occupation}) matches eligibility requirement.`,
      });
    } else {
      const reason = `Occupation (${profile.occupation}) does not match scheme target (${rules.occupations.join(', ')})`;
      unmetCriteria.push(reason);
      evaluations.push({
        ruleName: 'Occupation Profile',
        description: `Targeted: ${rules.occupations.join(', ')}`,
        userValue: profile.occupation,
        requiredValue: rules.occupations.join(', '),
        isMandatory: true,
        status: 'failed',
        reason,
      });
    }
  }

  // 11. Landholding Limit (for Farmers / Rural schemes)
  if (rules.landholdingMaxAcres !== undefined) {
    if (profile.isFarmer && profile.landholdingAcres !== undefined) {
      if (profile.landholdingAcres <= rules.landholdingMaxAcres) {
        positiveReasons.push(`Landholding (${profile.landholdingAcres} acres) satisfies small/marginal limit (${rules.landholdingMaxAcres} acres)`);
        evaluations.push({
          ruleName: 'Landholding Ceiling',
          description: `Max ${rules.landholdingMaxAcres} cultivable acres`,
          userValue: `${profile.landholdingAcres} acres`,
          requiredValue: `≤ ${rules.landholdingMaxAcres} acres`,
          isMandatory: true,
          status: 'passed',
          reason: 'Landholding is within the ceiling for small/marginal farmers.',
        });
      } else {
        const reason = `Landholding (${profile.landholdingAcres} acres) exceeds small/marginal farmer limit of ${rules.landholdingMaxAcres} acres`;
        unmetCriteria.push(reason);
        evaluations.push({
          ruleName: 'Landholding Ceiling',
          description: `Max ${rules.landholdingMaxAcres} acres`,
          userValue: `${profile.landholdingAcres} acres`,
          requiredValue: `≤ ${rules.landholdingMaxAcres} acres`,
          isMandatory: true,
          status: 'failed',
          reason,
        });
      }
    } else if (rules.landholdingMaxAcres > 0 && !profile.isFarmer) {
      // Scheme might be open to non-farmers or landless agricultural workers
    }
  }

  // 12. Residence Area (Rural / Urban)
  if (rules.residenceArea && rules.residenceArea !== 'All') {
    if (!profile.residenceArea) {
      missingOrUnverifiedInfo.push(`Residence area not specified (Scheme is ${rules.residenceArea}-specific)`);
    } else if (profile.residenceArea === rules.residenceArea) {
      positiveReasons.push(`Domicile in ${rules.residenceArea} area matches geographical scope`);
    } else {
      const reason = `Scheme is exclusively for ${rules.residenceArea} residents (Applicant resides in ${profile.residenceArea})`;
      unmetCriteria.push(reason);
    }
  }

  // 13. Marital Status Check
  if (rules.maritalStatus && rules.maritalStatus.length > 0) {
    if (profile.maritalStatus && !rules.maritalStatus.includes(profile.maritalStatus)) {
      const reason = `Scheme is intended for ${rules.maritalStatus.join('/')} individuals (Applicant is ${profile.maritalStatus})`;
      unmetCriteria.push(reason);
    } else if (profile.maritalStatus && rules.maritalStatus.includes(profile.maritalStatus)) {
      positiveReasons.push(`Marital status (${profile.maritalStatus}) matches target group`);
    }
  }

  // 14. Minority Status Check
  if (rules.minorityOnly) {
    if (profile.isMinority === undefined) {
      missingOrUnverifiedInfo.push('Minority community declaration needed');
    } else if (!profile.isMinority) {
      const reason = 'Scheme is exclusively for recognized Religious or Linguistic Minority communities';
      unmetCriteria.push(reason);
    } else {
      positiveReasons.push('Belongs to notified minority community');
    }
  }

  // 15. Course & Year of Study Relevance Bonus (for Personalized Recommendations)
  let relevanceBonus = 0;
  if (profile.state && rules.states && rules.states.includes(profile.state)) {
    relevanceBonus += 15; // High priority for student's own State schemes
  }
  if (profile.category && rules.allowedCategories && rules.allowedCategories.includes(profile.category)) {
    relevanceBonus += 10; // Targeted category match
  }
  if (profile.currentCourse && scheme.category === 'Education & Scholarships') {
    const courseLower = profile.currentCourse.toLowerCase();
    const schemeText = `${scheme.name} ${scheme.description} ${scheme.targetBeneficiaries.join(' ')}`.toLowerCase();
    const stemTokens = ['b.tech', 'b.e', 'engineering', 'computer', 'science', 'stem', 'b.sc', 'bca', 'mca'];
    const medicalTokens = ['mbbs', 'bds', 'nursing', 'medical', 'health', 'pharma'];
    const diplomaTokens = ['diploma', 'iti', 'vocational'];

    const isStemCourse = stemTokens.some((t) => courseLower.includes(t));
    const isMedicalCourse = medicalTokens.some((t) => courseLower.includes(t));
    const isDiplomaCourse = diplomaTokens.some((t) => courseLower.includes(t));

    if (isStemCourse && (schemeText.includes('stem') || schemeText.includes('engineering') || schemeText.includes('technical'))) {
      relevanceBonus += 14;
      positiveReasons.push(`Course stream (${profile.currentCourse}) aligns strongly with scheme focus`);
    } else if (isMedicalCourse && (schemeText.includes('medical') || schemeText.includes('mbbs') || schemeText.includes('nursing'))) {
      relevanceBonus += 16;
      positiveReasons.push(`Medical/Healthcare course (${profile.currentCourse}) directly aligns with this grant`);
    } else if (isDiplomaCourse && (schemeText.includes('diploma') || schemeText.includes('iti'))) {
      relevanceBonus += 12;
      positiveReasons.push(`Vocational / Diploma stream (${profile.currentCourse}) directly covered`);
    } else if (schemeText.includes('all streams') || schemeText.includes('post-matric') || schemeText.includes('undergraduate')) {
      relevanceBonus += 6;
    }
  }
  if (profile.yearOfStudy && scheme.category === 'Education & Scholarships') {
    const yearLower = profile.yearOfStudy.toLowerCase();
    const schemeText = `${scheme.description} ${scheme.targetBeneficiaries.join(' ')}`.toLowerCase();
    const isFirstYearOnly = schemeText.includes('first year') || schemeText.includes('1st year');
    const isUserFirstYear = yearLower.includes('1st') || yearLower.includes('first');

    if (isUserFirstYear && isFirstYearOnly) {
      relevanceBonus += 10;
      positiveReasons.push(`Year of study (${profile.yearOfStudy}) matches first-year student priority`);
    } else if (isFirstYearOnly && !isUserFirstYear) {
      const reason = `Open to 1st Year students only (Your profile: ${profile.yearOfStudy})`;
      unmetCriteria.push(reason);
      evaluations.push({
        ruleName: 'Study Year',
        description: 'Eligible for 1st Year entrants',
        userValue: profile.yearOfStudy,
        requiredValue: '1st Year',
        isMandatory: true,
        status: 'failed',
        reason,
      });
    } else {
      relevanceBonus += 4;
    }
  }
  if (
    profile.annualFamilyIncome !== undefined &&
    rules.maxFamilyIncome !== undefined &&
    profile.annualFamilyIncome <= rules.maxFamilyIncome
  ) {
    // Tighter income fit gets slight personalization relevance boost
    const headroomRatio = 1 - profile.annualFamilyIncome / Math.max(1, rules.maxFamilyIncome);
    relevanceBonus += Math.round(headroomRatio * 8);
  }

  // Build structured Eligibility Gap Details for every failed or missing criterion
  const gapDetails = evaluations
    .filter((ev) => ev.status === 'failed' || ev.status === 'needs_verification')
    .map((ev) => {
      let howToResolve = 'Verify your profile details and supporting certificates before applying.';
      if (ev.status === 'needs_verification') {
        howToResolve = `Complete "${ev.ruleName}" in your student profile to confirm eligibility.`;
      } else if (ev.ruleName === 'Income Ceiling') {
        const excess =
          profile.annualFamilyIncome !== undefined && rules.maxFamilyIncome !== undefined
            ? profile.annualFamilyIncome - rules.maxFamilyIncome
            : 0;
        howToResolve =
          excess > 0
            ? `Your family income is ₹${excess.toLocaleString('en-IN')} above this limit. Explore higher-ceiling or merit-based alternatives below.`
            : 'Check whether your official Tahsildar Income Certificate reflects a lower net income, or view alternative schemes.';
      } else if (ev.ruleName === 'Merit / Percentage Cutoff') {
        const diff =
          rules.minAcademicPercentage !== undefined && profile.previousExamPercentage !== undefined
            ? Number((rules.minAcademicPercentage - profile.previousExamPercentage).toFixed(1))
            : 0;
        howToResolve =
          diff > 0
            ? `You are ${diff}% below the cutoff. Consider need-based or category scholarships without a ${rules.minAcademicPercentage}% requirement.`
            : 'Explore need-based scholarships with lower merit cutoffs.';
      } else if (ev.ruleName === 'State Domicile') {
        howToResolve = `This is a ${rules.states?.join(', ')} state scheme. Check All-India Central schemes or ${profile.state || 'your state'} portals instead.`;
      } else if (ev.ruleName === 'Social Category') {
        howToResolve = `Reserved for ${rules.allowedCategories?.join(', ')}. Review open-category or merit-based alternatives below.`;
      } else if (ev.ruleName === 'Gender Requirement') {
        howToResolve = `Targeted specifically for ${rules.gender?.join(', ')} beneficiaries. See general-eligibility alternatives below.`;
      } else if (ev.ruleName === 'Education Qualification') {
        howToResolve = `Applicable for ${rules.educationLevels?.join(', ')}. Look for schemes tailored to ${profile.educationLevel || 'your current stage'}.`;
      } else if (ev.ruleName === 'Occupation Profile') {
        howToResolve = `Designed for ${rules.occupations?.join(', ')}. Check schemes matching your occupation (${profile.occupation || 'Student'}).`;
      } else if (ev.ruleName === 'Age Limit') {
        howToResolve = `Applicant age falls outside ${rules.minAge ?? 0}–${rules.maxAge ?? 'open'} years. Check schemes with broader age criteria.`;
      } else if (ev.ruleName === 'BPL Status') {
        howToResolve = 'Requires an active BPL/Antyodaya card. Check APL/income-ceiling schemes instead.';
      } else if (ev.ruleName === 'Disability Benchmark' || ev.ruleName === 'Disability Status') {
        howToResolve = 'Dedicated exclusively to certified Persons with Disabilities (40%+ UDID). Explore general schemes below.';
      }

      return {
        ruleName: ev.ruleName,
        severity: (ev.status === 'failed' ? 'blocker' : 'missing_info') as 'blocker' | 'missing_info',
        userValue: String(ev.userValue ?? 'Not provided'),
        requiredValue: Array.isArray(ev.requiredValue)
          ? ev.requiredValue.join(', ')
          : String(ev.requiredValue ?? 'Required'),
        explanation: ev.reason,
        howToResolve,
      };
    });

  // Also capture any missingOrUnverifiedInfo items that didn't push an evaluation object
  // Use strict topic keyword matching so warnings like missing Age NEVER appear twice
  const coveredTopics = new Set<string>();
  for (const g of gapDetails) {
    const rule = g.ruleName.toLowerCase();
    if (rule.includes('age')) coveredTopics.add('age');
    if (rule.includes('gender')) coveredTopics.add('gender');
    if (rule.includes('state') || rule.includes('domicile')) coveredTopics.add('state');
    if (rule.includes('category') || rule.includes('caste')) coveredTopics.add('category');
    if (rule.includes('income')) coveredTopics.add('income');
    if (rule.includes('bpl')) coveredTopics.add('bpl');
    if (rule.includes('disability')) coveredTopics.add('disability');
    if (rule.includes('education')) coveredTopics.add('education');
    if (rule.includes('merit') || rule.includes('percentage')) coveredTopics.add('marks');
    if (rule.includes('occupation')) coveredTopics.add('occupation');
    if (rule.includes('residence')) coveredTopics.add('residence');
    if (rule.includes('minority')) coveredTopics.add('minority');
    if (rule.includes('year')) coveredTopics.add('year');
  }

  const seenMissingTexts = new Set<string>(gapDetails.map((g) => g.explanation.toLowerCase()));
  for (const missingText of missingOrUnverifiedInfo) {
    const lower = missingText.toLowerCase();
    if (seenMissingTexts.has(lower)) continue;

    const topicMatch =
      (lower.includes('age') && coveredTopics.has('age')) ||
      (lower.includes('gender') && coveredTopics.has('gender')) ||
      (lower.includes('state') && coveredTopics.has('state')) ||
      ((lower.includes('category') || lower.includes('caste')) && coveredTopics.has('category')) ||
      (lower.includes('income') && coveredTopics.has('income')) ||
      (lower.includes('bpl') && coveredTopics.has('bpl')) ||
      (lower.includes('disability') && coveredTopics.has('disability')) ||
      (lower.includes('education') && coveredTopics.has('education')) ||
      ((lower.includes('percentage') || lower.includes('marks')) && coveredTopics.has('marks')) ||
      (lower.includes('occupation') && coveredTopics.has('occupation')) ||
      (lower.includes('residence') && coveredTopics.has('residence')) ||
      (lower.includes('minority') && coveredTopics.has('minority')) ||
      (lower.includes('1st year') && coveredTopics.has('year'));

    if (topicMatch) continue;

    const friendlyRuleName = lower.includes('percentage')
      ? 'Academic Percentage'
      : lower.includes('bpl')
      ? 'BPL Status'
      : lower.includes('disability')
      ? 'Disability Status'
      : lower.includes('residence')
      ? 'Residence Area'
      : lower.includes('minority')
      ? 'Minority Status'
      : 'Additional Check';

    seenMissingTexts.add(lower);
    gapDetails.push({
      ruleName: friendlyRuleName,
      severity: 'missing_info',
      userValue: 'Not provided',
      requiredValue: 'Check required',
      explanation: missingText,
      howToResolve: 'Update your profile or confirm this detail before applying.',
    });
  }

  // Occupation-to-Category alignment bonus (ensures Students see Scholarships first)
  if (profile.occupation === 'Student' && scheme.category === 'Education & Scholarships') {
    relevanceBonus += 18;
  } else if (profile.occupation === 'Farmer' && scheme.category === 'Farmer Welfare & Agriculture') {
    relevanceBonus += 18;
  }

  // Determine overall match status
  let matchStatus: MatchStatus;
  let matchScore: number;

  const totalMandatoryRulesChecked = evaluations.filter((e) => e.isMandatory).length;
  const passedCount = evaluations.filter((e) => e.status === 'passed').length;

  if (unmetCriteria.length > 0) {
    // If ANY mandatory condition is definitively unmet
    matchStatus = 'not_eligible';
    matchScore = Math.max(10, Math.round((passedCount / Math.max(1, totalMandatoryRulesChecked)) * 60));
  } else if (missingOrUnverifiedInfo.length > 0) {
    // No failed criteria, but some info is missing or requires verification
    matchStatus = 'potentially_eligible';
    matchScore = Math.min(85, Math.max(65, Math.round((passedCount / Math.max(1, totalMandatoryRulesChecked)) * 90)));
  } else {
    // All evaluated criteria pass cleanly
    matchStatus = 'likely_eligible';
    matchScore = Math.min(100, Math.max(90, Math.round((passedCount / Math.max(1, totalMandatoryRulesChecked || 1)) * 100)));
  }

  // Personalized relevance score (combines eligibility fit + state/course/year/category/income bonus)
  const rawRelevance = matchStatus !== 'not_eligible'
    ? Math.round(matchScore * 0.72 + Math.min(28, relevanceBonus * 0.55))
    : Math.max(5, Math.round(matchScore * 0.6));
  const relevanceScore = Math.min(100, rawRelevance);

  // Required verification documents list based on matching criteria
  const requiredDocs = [...scheme.requiredDocuments];

  return {
    scheme,
    matchStatus,
    matchScore,
    relevanceScore,
    positiveReasons,
    missingOrUnverifiedInfo,
    unmetCriteria,
    gapDetails,
    suggestedAlternatives: [],
    ruleEvaluations: evaluations,
    requiredVerificationDocuments: requiredDocs,
  };
}

/**
 * Run complete eligibility assessment across an entire catalog of schemes
 * Populates Smart Gap Analysis alternative scholarship suggestions for Not Eligible results
 * and sorts by personalized relevance (state, course, year, category, income).
 */
export function runEligibilityAssessment(
  schemes: Scheme[],
  profile: Partial<UserProfile>
): EligibilityAssessmentSummary {
  const activeSchemes = schemes.filter((s) => s.status === 'published');
  const results = activeSchemes.map((scheme) => evaluateSchemeEligibility(scheme, profile));

  // Sort: likely_eligible first (by relevanceScore & matchScore desc), then potentially_eligible, then not_eligible
  const order: Record<MatchStatus, number> = {
    likely_eligible: 1,
    potentially_eligible: 2,
    not_eligible: 3,
  };

  results.sort((a, b) => {
    if (order[a.matchStatus] !== order[b.matchStatus]) {
      return order[a.matchStatus] - order[b.matchStatus];
    }
    const relDiff = (b.relevanceScore ?? b.matchScore) - (a.relevanceScore ?? a.matchScore);
    if (relDiff !== 0) return relDiff;
    return b.matchScore - a.matchScore;
  });

  // Populate intelligent alternative scholarship suggestions for every Not Eligible scheme
  const eligiblePool = results.filter(
    (r) => r.matchStatus === 'likely_eligible' || r.matchStatus === 'potentially_eligible'
  );

  for (const res of results) {
    if (res.matchStatus === 'not_eligible') {
      // Prefer same category first, then scholarships/other eligible schemes
      const sameCategoryAlts = eligiblePool.filter(
        (alt) => alt.scheme.id !== res.scheme.id && alt.scheme.category === res.scheme.category
      );
      const otherAlts = eligiblePool.filter(
        (alt) => alt.scheme.id !== res.scheme.id && alt.scheme.category !== res.scheme.category
      );
      const picks = [...sameCategoryAlts, ...otherAlts].slice(0, 3);

      res.suggestedAlternatives = picks.map((alt) => {
        const incomeNote = alt.scheme.eligibilityRules.maxFamilyIncome
          ? `income limit ₹${alt.scheme.eligibilityRules.maxFamilyIncome.toLocaleString('en-IN')}`
          : 'no income cap';
        const stateNote = alt.scheme.level === 'State' ? `${alt.scheme.state} residents` : 'All India';
        return {
          schemeId: alt.scheme.id,
          schemeName: alt.scheme.name,
          shortName: alt.scheme.shortName,
          level: alt.scheme.level,
          financialAssistanceAmount: alt.scheme.financialAssistanceAmount,
          matchStatus: alt.matchStatus,
          matchScore: alt.matchScore,
          reason: `Matches your profile (${alt.matchScore}% fit) · Open to ${stateNote}, ${incomeNote}.`,
        };
      });
    }
  }

  return {
    id: `eval_${Date.now()}`,
    date: new Date().toISOString(),
    totalEvaluated: results.length,
    likelyEligibleCount: results.filter((r) => r.matchStatus === 'likely_eligible').length,
    potentiallyEligibleCount: results.filter((r) => r.matchStatus === 'potentially_eligible').length,
    notEligibleCount: results.filter((r) => r.matchStatus === 'not_eligible').length,
    results,
    profileSnapshot: profile,
  };
}

/**
 * Compute standardized deadline status for Deadline Tracker & Scheme Cards
 */
export function parseDateAsLocalCalendar(dateStr: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dateStr || '').trim());
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return parsed;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
}

export function formatDisplayDate(dateStr?: string): string {
  if (!dateStr) return 'Check Portal';
  const parsed = parseDateAsLocalCalendar(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getDeadlineInfo(startDateStr: string, closingDateStr: string): {
  status: 'expired' | 'closing_soon' | 'open' | 'upcoming';
  daysRemaining: number;
  label: string;
} {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const start = parseDateAsLocalCalendar(startDateStr);
  const close = parseDateAsLocalCalendar(closingDateStr);

  const msPerDay = 1000 * 60 * 60 * 24;
  const daysToClose = Math.round((close.getTime() - today.getTime()) / msPerDay);
  const daysToStart = Math.round((start.getTime() - today.getTime()) / msPerDay);

  if (isNaN(daysToClose)) {
    return { status: 'open', daysRemaining: 30, label: 'Open' };
  }
  if (daysToClose < 0) {
    return {
      status: 'expired',
      daysRemaining: daysToClose,
      label: 'Closed / Verify Extension',
    };
  }
  if (!isNaN(daysToStart) && daysToStart > 0) {
    return {
      status: 'upcoming',
      daysRemaining: daysToStart,
      label: `Opens in ${daysToStart}d`,
    };
  }
  if (daysToClose <= 7) {
    return {
      status: 'closing_soon',
      daysRemaining: daysToClose,
      label: daysToClose === 0 ? 'Closing Soon · Today' : `Closing Soon · ${daysToClose}d left`,
    };
  }
  return {
    status: 'open',
    daysRemaining: daysToClose,
    label: `Open · ${daysToClose}d left`,
  };
}

/**
 * Build a Google Search URL restricted to official .gov.in portals for the latest 2026-27 deadline
 */
export function getGoogleDeadlineSearchUrl(schemeName: string): string {
  const query = `${schemeName.trim()} 2026 2027 last date site:gov.in`;
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

/**
 * Build a Google Search URL for latest government updates on a free-text query
 */
export function getGoogleUpdatesSearchUrl(query: string): string {
  const clean = query.trim();
  const full = clean ? `${clean} 2026 2027 official update site:gov.in` : 'scholarships schemes 2026 2027 site:gov.in';
  return `https://www.google.com/search?q=${encodeURIComponent(full)}`;
}

export const OFFICIAL_GOV_PORTALS = [
  {
    name: 'NSP Portal',
    fullName: 'National Scholarship Portal',
    url: 'https://scholarships.gov.in/',
    badge: 'Central',
  },
  {
    name: 'SSP Karnataka',
    fullName: 'State Scholarship Portal Karnataka',
    url: 'https://ssp.postmatric.karnataka.gov.in/',
    badge: 'Karnataka',
  },
  {
    name: 'myScheme',
    fullName: 'myScheme Government Directory',
    url: 'https://www.myscheme.gov.in/',
    badge: 'All India',
  },
] as const;

/**
 * Validate external portal URLs to only permit http: and https: protocols
 */
export function safeExternalUrl(url?: string): string {
  if (!url) return '#';
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '#';
  } catch {
    return '#';
  }
}

/**
 * Evaluate active, non-expired Farmer Government Schemes against a FarmerEligibilityInput.
 * Applies transparent, non-guaranteed rule checks across state, age, income, landholding,
 * farmer category (Marginal/Small/Other), crop type, and optional caste subsidy tiers.
 */
export function evaluateFarmerSchemes(
  schemes: Scheme[],
  input: FarmerEligibilityInput
): SchemeMatchResult[] {
  const activeFarmerSchemes = schemes.filter((s) => {
    if (s.category !== 'Farmer Welfare & Agriculture') return false;
    if (s.status !== 'published') return false;
    const deadline = getDeadlineInfo(s.applicationStartDate, s.applicationClosingDate);
    return deadline.status !== 'expired';
  });

  const farmerProfile: Partial<UserProfile> = {
    fullName: input.farmerName,
    age: input.age,
    state: input.state,
    district: input.district,
    annualFamilyIncome: input.annualFamilyIncome,
    occupation: 'Farmer',
    isFarmer: true,
    landholdingAcres: input.landholdingAcres,
    category: input.casteCategory ? input.casteCategory : undefined,
    gender: 'All',
  };

  const results: SchemeMatchResult[] = activeFarmerSchemes.map((scheme) => {
    const base = evaluateSchemeEligibility(scheme, farmerProfile);
    const positiveReasons = [...base.positiveReasons];
    const missingOrUnverifiedInfo = [...base.missingOrUnverifiedInfo];
    const unmetCriteria = [...base.unmetCriteria];
    let bonus = 0;

    // 1. Zero-landholding check for land-ownership schemes
    if (input.landholdingAcres <= 0) {
      if (
        scheme.id === 'sch-pm-kisan' ||
        scheme.id === 'sch-karnataka-krishi-bhagya' ||
        scheme.id === 'sch-karnataka-raitha-siri'
      ) {
        unmetCriteria.push(
          'Requires cultivable agricultural land ownership (RTC / Pahani in farmer family name).'
        );
      } else if (scheme.id === 'sch-pmfby' || scheme.id === 'sch-kcc') {
        missingOrUnverifiedInfo.push(
          'Landless sharecroppers/tenant farmers must provide a valid tenancy/lease agreement for official verification.'
        );
      }
    } else {
      // Minimum 1 acre dryland note for Krishi Bhagya
      if (scheme.id === 'sch-karnataka-krishi-bhagya' && input.landholdingAcres < 1) {
        missingOrUnverifiedInfo.push(
          `Karnataka Krishi Bhagya typically requires at least 1 acre of rainfed land (Entered: ${input.landholdingAcres} acres). Confirm taluk guidelines at RSK.`
        );
      } else {
        positiveReasons.unshift(
          `Landholding (${input.landholdingAcres} ac · ${input.farmerCategory} Farmer) aligns with official scheme criteria.`
        );
      }
    }

    // 2. Farmer Category subsidy tier clarity (Marginal / Small / Other)
    if (input.farmerCategory === 'Marginal' || input.farmerCategory === 'Small') {
      bonus += 8;
      if (scheme.id === 'sch-pmksy') {
        positiveReasons.unshift(
          `Eligible for higher ${input.farmerCategory} Farmer micro-irrigation subsidy tier (55% Central + State top-up up to 90%).`
        );
      } else if (scheme.id === 'sch-smam-equipment') {
        positiveReasons.unshift(
          `Qualifies for enhanced 50% equipment subsidy tier for ${input.farmerCategory} farmers.`
        );
      }
    }

    // 3. Crop type relevance
    if (scheme.applicableCrops && !scheme.applicableCrops.includes('All Crops')) {
      if (scheme.applicableCrops.includes(input.cropType)) {
        bonus += 12;
        positiveReasons.unshift(`Selected crop (${input.cropType}) directly matches this scheme.`);
      } else if (scheme.id === 'sch-karnataka-raitha-siri') {
        unmetCriteria.push(
          `Raitha Siri applies specifically to Minor Millets / Siridhanya growers (Selected crop: ${input.cropType}).`
        );
      } else {
        missingOrUnverifiedInfo.push(
          `Check whether ${input.cropType} is notified for your district/taluk under ${scheme.shortName || scheme.name}.`
        );
      }
    }

    // 4. Optional Caste category subsidy enhancement note (never excludes open schemes)
    if (input.casteCategory === 'SC' || input.casteCategory === 'ST') {
      if (
        scheme.id === 'sch-karnataka-krishi-bhagya' ||
        scheme.id === 'sch-karnataka-seed-subsidy' ||
        scheme.id === 'sch-pmksy' ||
        scheme.id === 'sch-smam-equipment'
      ) {
        bonus += 6;
        positiveReasons.unshift(
          `${input.casteCategory} category qualifies for enhanced subsidy tier (subject to valid RD Caste Certificate verification).`
        );
      }
    }

    // 5. High-income institutional taxpayer caution for PM-KISAN
    if (scheme.id === 'sch-pm-kisan' && input.annualFamilyIncome > 700000) {
      missingOrUnverifiedInfo.push(
        'Note: Income tax payers in the previous assessment year are excluded under PM-KISAN guidelines. Verify tax-exclusion criteria on pmkisan.gov.in.'
      );
    }

    // Recompute final status & score transparently
    let matchStatus: MatchStatus = base.matchStatus;
    let matchScore = base.matchScore;

    if (unmetCriteria.length > 0) {
      matchStatus = 'not_eligible';
      matchScore = Math.min(matchScore, 45);
    } else if (missingOrUnverifiedInfo.length > 0) {
      matchStatus = 'potentially_eligible';
      matchScore = Math.min(88, Math.max(70, matchScore));
    } else {
      matchStatus = 'likely_eligible';
      matchScore = Math.min(100, Math.max(92, matchScore));
    }

    const stateBoost = scheme.level === 'State' && scheme.state === input.state ? 12 : 0;
    const relevanceScore = Math.min(
      100,
      matchStatus !== 'not_eligible' ? Math.round(matchScore * 0.78 + Math.min(22, (bonus + stateBoost) * 0.8)) : matchScore
    );

    return {
      ...base,
      matchStatus,
      matchScore,
      relevanceScore,
      positiveReasons,
      missingOrUnverifiedInfo,
      unmetCriteria,
    };
  });

  const order: Record<MatchStatus, number> = {
    likely_eligible: 1,
    potentially_eligible: 2,
    not_eligible: 3,
  };

  results.sort((a, b) => {
    if (order[a.matchStatus] !== order[b.matchStatus]) {
      return order[a.matchStatus] - order[b.matchStatus];
    }
    return (b.relevanceScore ?? b.matchScore) - (a.relevanceScore ?? a.matchScore);
  });

  return results;
}

