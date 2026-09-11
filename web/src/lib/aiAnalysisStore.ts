'use client';

import { useState, useEffect } from 'react';
import type { Quotation } from './serviceRequestStore';

export interface QuotationScore {
  price: number;
  rating: number;
  distance: number;
  skillsMatch: number;
  completionRate: number;
  total: number;
}

export interface QuotationAnalysis {
  quotationId: string;
  technicianId: string;
  technicianName: string;
  amount: number;
  scores: QuotationScore;
  scoreBreakdown: {
    priceScore: number;
    ratingScore: number;
    distanceScore: number;
    skillsMatchScore: number;
    completionRateScore: number;
  };
  reasoning: string;
  pros: string[];
  cons: string[];
  valueRank: number;
  isBestValue: boolean;
  isCheapest: boolean;
  isHighestRated: boolean;
}

export interface AIRecommendation {
  requestId: string;
  analyses: QuotationAnalysis[];
  bestValue: QuotationAnalysis | null;
  cheapest: QuotationAnalysis | null;
  highestRated: QuotationAnalysis | null;
  recommendation: string;
  summary: string;
  generatedAt: string;
  totalQuotations: number;
}

const WEIGHTS = {
  price: 0.30,
  rating: 0.25,
  distance: 0.20,
  skillsMatch: 0.15,
  completionRate: 0.10,
} as const;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function normalize(value: number, min: number, max: number): number {
  if (max === min) return 0.5;
  return clamp((value - min) / (max - min), 0, 1);
}

function normalizeInverse(value: number, min: number, max: number): number {
  if (max === min) return 0.5;
  return clamp(1 - (value - min) / (max - min), 0, 1);
}

function calculatePriceScore(amount: number, allAmounts: number[]): number {
  if (allAmounts.length === 1) return 1.0;
  const min = Math.min(...allAmounts);
  const max = Math.max(...allAmounts);
  return normalizeInverse(amount, min, max);
}

function calculateRatingScore(rating: number): number {
  return normalize(clamp(rating, 0, 5), 0, 5);
}

function calculateDistanceScore(distanceKm: number | undefined): number {
  const dist = distanceKm ?? 50;
  return normalizeInverse(dist, 0, 100);
}

function calculateSkillsMatchScore(
  requestIssueType: string,
  technicianSkills: string[]
): number {
  const issueLower = requestIssueType.toLowerCase();
  if (technicianSkills.length === 0) return 0.5;

  const matchedSkills = technicianSkills.filter((skill) => {
    const skillLower = skill.toLowerCase();
    return (
      issueLower.includes(skillLower) ||
      skillLower.includes(issueLower) ||
      skillLower.includes('general') ||
      skillLower.includes('repair') ||
      skillLower.includes('maintenance')
    );
  });

  if (matchedSkills.length === 0) return 0.3;
  if (matchedSkills.length >= technicianSkills.length) return 1.0;
  return clamp(matchedSkills.length / Math.max(technicianSkills.length, 1), 0.3, 1.0);
}

function calculateCompletionRateScore(completionRate?: number): number {
  if (completionRate == null) return 0.5;
  return normalize(clamp(completionRate, 0, 100), 0, 100);
}

function generateReasoning(
  analysis: QuotationAnalysis,
  allAnalyses: QuotationAnalysis[],
  requestIssueType: string
): string {
  const parts: string[] = [];
  const s = analysis.scores;

  if (analysis.isCheapest) {
    parts.push(`${analysis.technicianName} offers the lowest price at KES ${analysis.amount.toFixed(2)}.`);
  } else if (analysis.isBestValue) {
    parts.push(`${analysis.technicianName} offers the best overall value considering all factors.`);
  } else {
    parts.push(`${analysis.technicianName} quoted KES ${analysis.amount.toFixed(2)}.`);
  }

  if (s.rating >= 0.8) {
    parts.push('Excellent customer rating indicates strong service quality.');
  } else if (s.rating >= 0.6) {
    parts.push('Good customer rating suggests reliable service.');
  } else if (s.rating < 0.4) {
    parts.push('Lower customer rating may indicate inconsistent service quality.');
  }

  if (s.distance >= 0.7) {
    parts.push('Close proximity to your location means faster response times.');
  } else if (s.distance >= 0.4) {
    parts.push('Moderate distance — reasonable travel time expected.');
  } else {
    parts.push('Greater distance from your location may affect response time.');
  }

  if (s.skillsMatch >= 0.8) {
    parts.push('Strong skills match for this issue type.');
  } else if (s.skillsMatch >= 0.5) {
    parts.push('Partial skills match — may require additional expertise.');
  } else {
    parts.push('Limited direct skills match for this specific issue.');
  }

  if (s.completionRate >= 0.7) {
    parts.push('High job completion rate demonstrates reliability.');
  } else if (s.completionRate < 0.4) {
    parts.push('Lower completion rate — consider this when choosing.');
  }

  const cheapest = allAnalyses.reduce((a, b) => (a.amount < b.amount ? a : b));
  if (analysis.technicianId !== cheapest.technicianId) {
    const diff = analysis.amount - cheapest.amount;
    const pct = ((diff / cheapest.amount) * 100).toFixed(0);
    parts.push(`This quote is ${pct}% higher than the cheapest option.`);
  }

  return parts.join(' ');
}

function generatePros(analysis: QuotationAnalysis): string[] {
  const pros: string[] = [];
  const s = analysis.scores;

  if (analysis.isCheapest) pros.push('Lowest price');
  if (analysis.scores.total > 0.7) pros.push('Strong overall score');
  if (s.rating >= 0.8) pros.push('Highly rated');
  if (s.distance >= 0.7) pros.push('Close to your location');
  if (s.skillsMatch >= 0.8) pros.push('Excellent skills match');
  if (s.completionRate >= 0.7) pros.push('High completion rate');

  return pros;
}

function generateCons(analysis: QuotationAnalysis, allAnalyses: QuotationAnalysis[]): string[] {
  const cons: string[] = [];
  const s = analysis.scores;

  if (analysis.isCheapest && analysis.scores.total < 0.5) {
    cons.push('Low price may reflect limited experience');
  }
  if (s.rating < 0.4) cons.push('Lower customer rating');
  if (s.distance < 0.3) cons.push('Far from your location');
  if (s.skillsMatch < 0.4) cons.push('Limited skills match');
  if (s.completionRate < 0.4) cons.push('Lower completion rate');

  const cheapest = allAnalyses.reduce((a, b) => (a.amount < b.amount ? a : b));
  if (analysis.technicianId !== cheapest.technicianId) {
    const diff = analysis.amount - cheapest.amount;
    const pct = ((diff / cheapest.amount) * 100).toFixed(0);
    if (Number(pct) > 30) cons.push(`Significantly more expensive (+${pct}%)`);
  }

  return cons;
}

function generateRecommendation(recommendation: QuotationAnalysis | null): string {
  if (!recommendation) return 'No valid quotations found for this request.';

  const parts: string[] = [
    `We recommend ${recommendation.technicianName} for this job.`,
    `With a composite score of ${(recommendation.scores.total * 100).toFixed(0)}/100, they offer the best balance of`,
  ];

  const factors: string[] = [];
  if (recommendation.scores.price >= 0.6) factors.push('competitive pricing');
  if (recommendation.scores.rating >= 0.6) factors.push('strong ratings');
  if (recommendation.scores.distance >= 0.6) factors.push('convenient location');
  if (recommendation.scores.skillsMatch >= 0.6) factors.push('relevant skills');
  if (recommendation.scores.completionRate >= 0.6) factors.push('reliable completion');

  if (factors.length > 0) {
    parts.push(factors.join(', ') + '.');
  } else {
    parts.push('their overall profile for this type of work.');
  }

  parts.push(`Estimated cost: KES ${recommendation.amount.toFixed(2)}.`);

  return parts.join(' ');
}

function generateSummary(analyses: QuotationAnalysis[]): string {
  if (analyses.length === 0) return 'No quotations submitted yet.';

  const cheapest = analyses.reduce((a, b) => (a.amount < b.amount ? a : b));
  const mostExpensive = analyses.reduce((a, b) => (a.amount > b.amount ? a : b));
  const avgAmount = analyses.reduce((s, a) => s + a.amount, 0) / analyses.length;

  const parts = [
    `${analyses.length} quotation${analyses.length > 1 ? 's' : ''} received.`,
    `Price range: KES ${cheapest.amount.toFixed(2)} — KES ${mostExpensive.amount.toFixed(2)}.`,
    `Average quote: KES ${avgAmount.toFixed(2)}.`,
  ];

  const avgScore = analyses.reduce((s, a) => s + a.scores.total, 0) / analyses.length;
  parts.push(`Average quality score: ${(avgScore * 100).toFixed(0)}/100.`);

  return parts.join(' ');
}

export const aiAnalysisStore = {
  analyzeQuotations(
    quotations: Quotation[],
    requestIssueType: string,
    technicianProfiles?: Map<string, { rating: number; completionRate: number; distanceKm: number }>
  ): AIRecommendation {
    const allAmounts = quotations.map((q) => q.amount);
    const analyses: QuotationAnalysis[] = quotations.map((quot) => {
      const profile = technicianProfiles?.get(quot.technician_id);

      const priceScore = calculatePriceScore(quot.amount, allAmounts);
      const ratingScore = calculateRatingScore(profile?.rating ?? quot.rating ?? 0);
      const distanceScore = calculateDistanceScore(quot.distance_km ?? profile?.distanceKm);
      const skillsMatchScore = calculateSkillsMatchScore(requestIssueType, quot.skills_used);
      const completionRateScore = calculateCompletionRateScore(
        profile?.completionRate ?? quot.completion_rate
      );

      const scoreBreakdown = {
        priceScore,
        ratingScore,
        distanceScore,
        skillsMatchScore,
        completionRateScore,
      };

      const scores: QuotationScore = {
        price: Math.round(priceScore * 100) / 100,
        rating: Math.round(ratingScore * 100) / 100,
        distance: Math.round(distanceScore * 100) / 100,
        skillsMatch: Math.round(skillsMatchScore * 100) / 100,
        completionRate: Math.round(completionRateScore * 100) / 100,
        total: Math.round(
          (priceScore * WEIGHTS.price +
            ratingScore * WEIGHTS.rating +
            distanceScore * WEIGHTS.distance +
            skillsMatchScore * WEIGHTS.skillsMatch +
            completionRateScore * WEIGHTS.completionRate) *
            100
        ) / 100,
      };

      return {
        quotationId: quot.id,
        technicianId: quot.technician_id,
        technicianName: quot.technician_name,
        amount: quot.amount,
        scores,
        scoreBreakdown,
        reasoning: '',
        pros: [],
        cons: [],
        valueRank: 0,
        isBestValue: false,
        isCheapest: false,
        isHighestRated: false,
      };
    });

    const sorted = [...analyses].sort((a, b) => b.scores.total - a.scores.total);
    sorted.forEach((a, i) => {
      a.valueRank = i + 1;
    });

    const cheapest = analyses.reduce((a, b) => (a.amount < b.amount ? a : b));
    cheapest.isCheapest = true;

    const highestRated = analyses.reduce((a, b) =>
      (a.scores.rating > b.scores.rating ? a : b.scores.rating === a.scores.rating ? (a.amount < b.amount ? a : b) : b)
    );
    highestRated.isHighestRated = true;

    sorted[0].isBestValue = true;

    for (const analysis of analyses) {
      analysis.reasoning = generateReasoning(analysis, analyses, requestIssueType);
      analysis.pros = generatePros(analysis);
      analysis.cons = generateCons(analysis, analyses);
    }

    const recommendation = sorted[0] || null;

    return {
      requestId: '',
      analyses: sorted,
      bestValue: sorted[0] || null,
      cheapest,
      highestRated,
      recommendation: generateRecommendation(recommendation),
      summary: generateSummary(analyses),
      generatedAt: new Date().toISOString(),
      totalQuotations: analyses.length,
    };
  },

  getScoreWeight(category: keyof typeof WEIGHTS): number {
    return WEIGHTS[category];
  },

  getWeights(): typeof WEIGHTS {
    return { ...WEIGHTS };
  },

  compareQuotations(a: Quotation, b: Quotation, issueType: string): number {
    const analysisA = this.analyzeQuotations([a], issueType);
    const analysisB = this.analyzeQuotations([b], issueType);
    return analysisB.analyses[0].scores.total - analysisA.analyses[0].scores.total;
  },

  getDetailedBreakdown(analysis: QuotationAnalysis): {
    category: string;
    score: number;
    weight: number;
    weightedScore: number;
    label: string;
  }[] {
    return [
      {
        category: 'price',
        score: analysis.scoreBreakdown.priceScore,
        weight: WEIGHTS.price,
        weightedScore: analysis.scoreBreakdown.priceScore * WEIGHTS.price,
        label: 'Price Competitiveness',
      },
      {
        category: 'rating',
        score: analysis.scoreBreakdown.ratingScore,
        weight: WEIGHTS.rating,
        weightedScore: analysis.scoreBreakdown.ratingScore * WEIGHTS.rating,
        label: 'Customer Rating',
      },
      {
        category: 'distance',
        score: analysis.scoreBreakdown.distanceScore,
        weight: WEIGHTS.distance,
        weightedScore: analysis.scoreBreakdown.distanceScore * WEIGHTS.distance,
        label: 'Proximity',
      },
      {
        category: 'skillsMatch',
        score: analysis.scoreBreakdown.skillsMatchScore,
        weight: WEIGHTS.skillsMatch,
        weightedScore: analysis.scoreBreakdown.skillsMatchScore * WEIGHTS.skillsMatch,
        label: 'Skills Match',
      },
      {
        category: 'completionRate',
        score: analysis.scoreBreakdown.completionRateScore,
        weight: WEIGHTS.completionRate,
        weightedScore: analysis.scoreBreakdown.completionRateScore * WEIGHTS.completionRate,
        label: 'Completion Rate',
      },
    ];
  },

  generateInsights(analyses: QuotationAnalysis[]): string[] {
    if (analyses.length === 0) return ['No quotations to analyze.'];

    const insights: string[] = [];
    const sorted = [...analyses].sort((a, b) => b.scores.total - a.scores.total);

    if (sorted.length >= 2) {
      const scoreDiff = sorted[0].scores.total - sorted[1].scores.total;
      if (scoreDiff > 0.2) {
        insights.push(
          `${sorted[0].technicianName} stands out significantly with a ${(scoreDiff * 100).toFixed(0)}-point lead.`
        );
      } else if (scoreDiff < 0.05) {
        insights.push('Top quotations are very close in quality — consider personal preference.');
      }
    }

    const cheapest = analyses.reduce((a, b) => (a.amount < b.amount ? a : b));
    const mostExpensive = analyses.reduce((a, b) => (a.amount > b.amount ? a : b));
    const priceRange = mostExpensive.amount - cheapest.amount;
    const avgAmount = analyses.reduce((s, a) => s + a.amount, 0) / analyses.length;

    if (priceRange > avgAmount * 0.5) {
      insights.push(
        `Wide price variation (KES ${priceRange.toFixed(2)} spread) — compare breakdowns carefully.`
      );
    }

    const highRated = analyses.filter((a) => a.scores.rating >= 0.8);
    const lowRated = analyses.filter((a) => a.scores.rating < 0.4);
    if (highRated.length > 0 && lowRated.length > 0) {
      insights.push(
        `${highRated.length} highly rated and ${lowRated.length} lower rated technician${lowRated.length > 1 ? 's' : ''} submitted quotes.`
      );
    }

    const farTechnicians = analyses.filter((a) => a.scores.distance < 0.3);
    if (farTechnicians.length > 0) {
      insights.push(
        `${farTechnicians.length} technician${farTechnicians.length > 1 ? 's are' : ' is'} located far from your location, which may affect response time.`
      );
    }

    if (sorted[0] && sorted[0].scores.total > 0.7) {
      insights.push(
        `Top recommendation ${sorted[0].technicianName} scores above 70% — strong choice for this job.`
      );
    } else if (sorted[0] && sorted[0].scores.total < 0.5) {
      insights.push(
        'No quotation scored above 50% — consider waiting for more quotes or broadening the search.'
      );
    }

    const bestValueVsCheapest = sorted[0]?.technicianId !== cheapest?.technicianId;
    if (bestValueVsCheapest) {
      insights.push(
        `Best value (${sorted[0]?.technicianName}) differs from cheapest (${cheapest?.technicianName}) — quality factors outweigh price.`
      );
    }

    return insights;
  },
};

export function useAIAnalysis(
  quotations: Quotation[],
  requestIssueType: string,
  technicianProfiles?: Map<string, { rating: number; completionRate: number; distanceKm: number }>
) {
  const [analysis, setAnalysis] = useState<AIRecommendation | null>(null);

  useEffect(() => {
    if (quotations.length === 0 || !requestIssueType) {
      setAnalysis(null);
      return;
    }

    const result = aiAnalysisStore.analyzeQuotations(quotations, requestIssueType, technicianProfiles);
    result.requestId = quotations[0]?.service_request_id || '';
    setAnalysis(result);
  }, [quotations, requestIssueType, technicianProfiles]);

  return analysis;
}
