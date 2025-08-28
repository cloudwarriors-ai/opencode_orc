import { Log } from "../util/log"
import { OrchestratorTypes } from "./types"

export namespace QualitySystem {
  const log = Log.create({ service: "orchestrator.quality" })

  /**
   * Parse quality rating from reviewer agent output
   */
  export function parseQualityRating(reviewerOutput: string): OrchestratorTypes.QualityRating {
    try {
      // Extract JSON from the output (reviewer should output JSON format)
      const jsonMatch = reviewerOutput.match(/\{[\s\S]*\}/)
      if (!jsonMatch) {
        log.error("No JSON found in reviewer output")
        return createFailureRating("Unable to parse reviewer output - no JSON found")
      }

      const parsedRating = JSON.parse(jsonMatch[0])
      
      // Validate the parsed rating
      const validatedRating = validateAndNormalizeRating(parsedRating)
      
      log.info("Quality rating parsed successfully", {
        score: validatedRating.overallScore,
        percentage: validatedRating.percentage,
        passesGate: validatedRating.passesGate
      })
      
      return validatedRating
      
    } catch (error) {
      log.error("Failed to parse quality rating", { error, output: reviewerOutput.substring(0, 200) })
      return createFailureRating(`Parse error: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Validate and normalize a quality rating object
   */
  function validateAndNormalizeRating(rating: any): OrchestratorTypes.QualityRating {
    try {
      // Calculate overall score from criteria if not provided
      if (!rating.overallScore && rating.criteria) {
        rating.overallScore = calculateOverallScore(rating.criteria)
      }

      // Calculate percentage from overall score
      if (!rating.percentage) {
        rating.percentage = Math.round((rating.overallScore / 5) * 100)
      }

      // Determine if passes gate (4.5 stars / 90%)
      rating.passesGate = rating.overallScore >= 4.5 && rating.percentage >= 90

      // Ensure all required fields exist
      rating.criteria = rating.criteria || {
        codeQuality: 0,
        architecture: 0,
        testing: 0,
        bestPractices: 0,
        maintainability: 0
      }

      rating.issues = rating.issues || []
      rating.recommendations = rating.recommendations || []

      // Validate using Zod schema
      return OrchestratorTypes.QualityRating.parse(rating)
      
    } catch (error) {
      log.error("Rating validation failed", { error, rating })
      return createFailureRating(`Validation error: ${error instanceof Error ? error.message : 'Invalid format'}`)
    }
  }

  /**
   * Calculate overall score from individual criteria
   */
  function calculateOverallScore(criteria: any): number {
    const scores = [
      criteria.codeQuality || 0,
      criteria.architecture || 0,  
      criteria.testing || 0,
      criteria.bestPractices || 0,
      criteria.maintainability || 0
    ]
    
    const total = scores.reduce((sum, score) => sum + score, 0)
    return Math.round(total * 100) / 100 // Round to 2 decimal places
  }

  /**
   * Create a failure rating when parsing fails
   */
  function createFailureRating(reason: string): OrchestratorTypes.QualityRating {
    return {
      overallScore: 0,
      percentage: 0,
      criteria: {
        codeQuality: 0,
        architecture: 0,
        testing: 0,
        bestPractices: 0,
        maintainability: 0
      },
      issues: [{
        category: "bestPractices",
        severity: "critical",
        description: `Quality review failed: ${reason}`,
        recommendation: "Fix review process and retry"
      }],
      recommendations: ["Fix quality review process", "Ensure reviewer outputs valid JSON"],
      passesGate: false,
      reviewNotes: `Quality review process failed: ${reason}`
    }
  }

  /**
   * Generate improvement feedback for next iteration
   */
  export function generateImprovementFeedback(rating: OrchestratorTypes.QualityRating): string {
    if (rating.passesGate) {
      return "Quality gate passed! No improvements needed."
    }

    const feedback = [`Current Score: ${rating.overallScore}⭐ (${rating.percentage}%)`]
    feedback.push(`Target: 4.5⭐ (90%) to pass quality gate\n`)

    // Identify lowest scoring criteria
    const criteria = rating.criteria
    const sortedCriteria = Object.entries(criteria)
      .sort(([,a], [,b]) => a - b)
    
    feedback.push("PRIORITY IMPROVEMENT AREAS:")
    sortedCriteria.slice(0, 3).forEach(([criterion, score]) => {
      const percentage = Math.round(score * 100)
      feedback.push(`- ${criterion}: ${score}/1.0 (${percentage}%) - NEEDS ATTENTION`)
    })

    if (rating.issues.length > 0) {
      feedback.push("\nSPECIFIC ISSUES TO ADDRESS:")
      rating.issues.forEach((issue, index) => {
        feedback.push(`${index + 1}. [${issue.severity.toUpperCase()}] ${issue.description}`)
        if (issue.file) {
          feedback.push(`   File: ${issue.file}${issue.line ? ` (line ${issue.line})` : ''}`)
        }
        if (issue.recommendation) {
          feedback.push(`   Fix: ${issue.recommendation}`)
        }
      })
    }

    if (rating.recommendations.length > 0) {
      feedback.push("\nRECOMMENDED ACTIONS:")
      rating.recommendations.forEach((rec, index) => {
        feedback.push(`${index + 1}. ${rec}`)
      })
    }

    return feedback.join('\n')
  }

  /**
   * Get lowest scoring criteria for targeted improvement
   */
  export function getLowestScoreCriteria(criteria: OrchestratorTypes.QualityRating['criteria']): string[] {
    return Object.entries(criteria)
      .sort(([,a], [,b]) => a - b)
      .slice(0, 2) // Get 2 lowest
      .map(([criterion]) => criterion)
  }

  /**
   * Generate quality analytics from multiple ratings
   */
  export function generateQualityAnalytics(ratings: OrchestratorTypes.QualityRating[]): OrchestratorTypes.QualityAnalytics {
    if (ratings.length === 0) {
      return {
        tasksCompleted: 0,
        averageIterations: 0,
        averageQualityScore: 0,
        qualityDistribution: {
          fiveStars: 0,
          fourStars: 0,
          threeStars: 0,
          twoStars: 0,
          oneStar: 0
        },
        commonIssues: [],
        improvementTrends: []
      }
    }

    const totalScore = ratings.reduce((sum, rating) => sum + rating.overallScore, 0)
    const averageScore = totalScore / ratings.length

    // Calculate distribution
    const distribution = {
      fiveStars: 0,
      fourStars: 0, 
      threeStars: 0,
      twoStars: 0,
      oneStar: 0
    }

    ratings.forEach(rating => {
      const score = rating.overallScore
      if (score >= 4.5) distribution.fiveStars++
      else if (score >= 3.5) distribution.fourStars++
      else if (score >= 2.5) distribution.threeStars++
      else if (score >= 1.5) distribution.twoStars++
      else distribution.oneStar++
    })

    // Extract common issues
    const allIssues = ratings.flatMap(rating => rating.issues.map(issue => issue.description))
    const issueFreq = new Map<string, number>()
    
    allIssues.forEach(issue => {
      issueFreq.set(issue, (issueFreq.get(issue) || 0) + 1)
    })

    const commonIssues = Array.from(issueFreq.entries())
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([issue]) => issue)

    return {
      tasksCompleted: ratings.length,
      averageIterations: 1, // This will be calculated differently in the pipeline
      averageQualityScore: Math.round(averageScore * 100) / 100,
      qualityDistribution: distribution,
      commonIssues,
      improvementTrends: ratings.map(r => r.overallScore) // Last 10 scores for trend analysis
    }
  }

  /**
   * Format quality rating for display
   */
  export function formatQualityRating(rating: OrchestratorTypes.QualityRating): string {
    const stars = "⭐".repeat(Math.floor(rating.overallScore)) + 
                 (rating.overallScore % 1 >= 0.5 ? "✨" : "")
    
    const status = rating.passesGate ? "✅ PASSES" : "❌ FAILS"
    
    return `${stars} ${rating.overallScore}/5.0 (${rating.percentage}%) - ${status} Quality Gate`
  }
}