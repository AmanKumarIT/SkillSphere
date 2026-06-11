const { HfInference } = require('@huggingface/inference');
const MatchScore = require('../models/MatchScore');
const FreelancerProfile = require('../models/FreelancerProfile');
const Review = require('../models/Review');
const logger = require('../utils/logger');

const hf = new HfInference(process.env.HUGGINGFACE_API_TOKEN);

/**
 * Compute cosine similarity between two vectors
 */
const cosineSimilarity = (a, b) => {
  if (!a || !b || a.length !== b.length) return 0;
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return normA && normB ? dot / (Math.sqrt(normA) * Math.sqrt(normB)) : 0;
};

/**
 * Get embedding from Hugging Face
 */
const getEmbedding = async (text) => {
  try {
    const result = await hf.featureExtraction({
      model: 'sentence-transformers/all-MiniLM-L6-v2',
      inputs: text,
    });
    return Array.isArray(result[0]) ? result[0] : result;
  } catch (error) {
    logger.error('HuggingFace embedding error:', error.message);
    return null;
  }
};

/**
 * Simple keyword-based TF-IDF fallback
 */
const keywordOverlapScore = (gigSkills, freelancerSkills) => {
  if (!gigSkills.length || !freelancerSkills.length) return 0;
  const gigSet = new Set(gigSkills.map((s) => s.toLowerCase().trim()));
  const freelancerSet = new Set(freelancerSkills.map((s) => s.toLowerCase().trim()));
  let overlap = 0;
  for (const skill of gigSet) {
    if (freelancerSet.has(skill)) overlap++;
  }
  return overlap / gigSet.size;
};

/**
 * Compute match scores for a gig against all freelancers
 * @param {object} gig - The gig document
 */
const computeMatchScores = async (gig) => {
  try {
    const freelancers = await FreelancerProfile.find().populate('userId', 'name email');
    if (!freelancers.length) return;

    const gigSkillsText = gig.requiredSkills.join(', ');
    let gigEmbedding = await getEmbedding(gigSkillsText);
    const useAI = !!gigEmbedding;

    const scores = [];

    for (const fp of freelancers) {
      // Skip if freelancer has no skills
      if (!fp.skills || !fp.skills.length) continue;

      const freelancerSkillsText = fp.skills.map((s) => s.name).join(', ');

      // --- Skill Score (60%) ---
      let skillScore = 0;
      if (useAI) {
        const freelancerEmbedding = await getEmbedding(freelancerSkillsText);
        if (freelancerEmbedding) {
          skillScore = cosineSimilarity(gigEmbedding, freelancerEmbedding);
        } else {
          skillScore = keywordOverlapScore(
            gig.requiredSkills,
            fp.skills.map((s) => s.name)
          );
        }
      } else {
        // Fallback to keyword overlap
        skillScore = keywordOverlapScore(
          gig.requiredSkills,
          fp.skills.map((s) => s.name)
        );
      }

      // --- Rating Score (30%) ---
      const reviews = await Review.find({ revieweeId: fp.userId._id || fp.userId });
      let ratingScore = 0;
      if (reviews.length >= 3) {
        const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
        ratingScore = avgRating / 5; // Normalize to 0-1
      } else if (reviews.length > 0) {
        const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
        ratingScore = (avgRating / 5) * 0.5; // Penalize low review count
      }

      // --- Location Score (10%) ---
      let locationScore = 0;
      if (gig.location && gig.location.city && fp.location && fp.location.city) {
        if (
          gig.location.city.toLowerCase() === fp.location.city.toLowerCase()
        ) {
          locationScore = 1;
        } else if (
          gig.location.pincode &&
          fp.location.pincode &&
          gig.location.pincode === fp.location.pincode
        ) {
          locationScore = 0.8;
        }
      }

      // --- Total Score ---
      const totalScore = skillScore * 0.6 + ratingScore * 0.3 + locationScore * 0.1;

      scores.push({
        gigId: gig._id,
        freelancerId: fp.userId._id || fp.userId,
        skillScore: Math.round(skillScore * 1000) / 1000,
        ratingScore: Math.round(ratingScore * 1000) / 1000,
        locationScore: Math.round(locationScore * 1000) / 1000,
        totalScore: Math.round(totalScore * 1000) / 1000,
        computedAt: new Date(),
      });
    }

    // Upsert scores
    for (const score of scores) {
      await MatchScore.findOneAndUpdate(
        { gigId: score.gigId, freelancerId: score.freelancerId },
        score,
        { upsert: true, new: true }
      );
    }

    logger.info(`Match scores computed for gig ${gig._id}: ${scores.length} freelancers scored`);
  } catch (error) {
    logger.error('Match score computation failed:', error.message);
  }
};

module.exports = { computeMatchScores, getEmbedding, keywordOverlapScore };
